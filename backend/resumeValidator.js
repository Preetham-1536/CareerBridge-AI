// ============================================================
// RESUME UPLOAD VALIDATION (file content + resume structure)
// Pure helpers with no dependencies, used by /api/analyze-resume.
// ============================================================

const NOT_A_RESUME_MESSAGE =
    "This document does not appear to be a resume. Please upload a valid PDF or DOCX resume.";

const UNSUPPORTED_FORMAT_MESSAGE =
    "Unsupported resume format. Upload a PDF or DOCX resume.";

// ------------------------------------------------------------
// FILE CONTENT CHECKS (do not trust the extension alone)
// ------------------------------------------------------------

// A real PDF starts with "%PDF-" (readers tolerate a little junk before it).
function hasPdfSignature(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 8) return false;
    return buffer.subarray(0, 1024).includes("%PDF-");
}

// Lists the file names inside a ZIP container by reading its central directory.
// Returns null when the buffer is not a readable ZIP archive.
function listZipEntries(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 22) return null;
    if (buffer.readUInt32LE(0) !== 0x04034b50) return null; // must start with a local file header

    const searchFrom = Math.max(0, buffer.length - 22 - 65535);
    let eocd = -1;

    for (let i = buffer.length - 22; i >= searchFrom; i--) {
        if (buffer.readUInt32LE(i) === 0x06054b50) {
            eocd = i;
            break;
        }
    }

    if (eocd < 0) return null;

    const total = buffer.readUInt16LE(eocd + 10);
    let offset = buffer.readUInt32LE(eocd + 16);
    const names = [];

    for (let n = 0; n < total; n++) {
        if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) return null;

        const nameLength = buffer.readUInt16LE(offset + 28);
        const extraLength = buffer.readUInt16LE(offset + 30);
        const commentLength = buffer.readUInt16LE(offset + 32);

        if (offset + 46 + nameLength > buffer.length) return null;

        names.push(buffer.toString("utf8", offset + 46, offset + 46 + nameLength));
        offset += 46 + nameLength + extraLength + commentLength;
    }

    return names;
}

// A real DOCX is a ZIP that contains [Content_Types].xml and word/document.xml.
function hasDocxStructure(buffer) {
    const names = listZipEntries(buffer);
    if (!names) return false;
    return names.includes("[Content_Types].xml") && names.includes("word/document.xml");
}

// Checks that the real content matches the extension.
// Returns { ok: true } or { ok: false, status, message }.
function validateFileContent(extension, buffer) {
    const ext = String(extension || "").toLowerCase();

    if (ext === ".pdf") {
        if (!hasPdfSignature(buffer)) {
            return {
                ok: false,
                status: 415,
                message: "This file is not a valid PDF document. Please upload a valid PDF or DOCX resume."
            };
        }
        return { ok: true };
    }

    if (ext === ".docx") {
        if (!hasDocxStructure(buffer)) {
            return {
                ok: false,
                status: 415,
                message: "This file is not a valid DOCX document. Please upload a valid PDF or DOCX resume."
            };
        }
        return { ok: true };
    }

    if (!Buffer.isBuffer(buffer) || !buffer.length) return { ok: false, status: 415, message: "Empty or invalid file." };
    const hex = buffer.subarray(0, 16).toString("hex");
    const checks = {
".jpg": hex.startsWith("ffd8ff"),
".jpeg": hex.startsWith("ffd8ff"),
".png": hex.startsWith("89504e470d0a1a0a"),
".webp": hex.startsWith("52494646") && hex.slice(16,24) === "57454250",
".bmp": hex.startsWith("424d"),
".tiff": /^(49492a00|4d4d002a)/.test(hex),
".tif": /^(49492a00|4d4d002a)/.test(hex),
".txt": !buffer.includes(0) && !buffer.toString("utf8").includes(String.fromCharCode(65533))
    };
    if (Object.hasOwn(checks, ext)) return checks[ext] ? { ok: true } : { ok: false, status: 415, message: "File content does not match its extension." };
    return { ok: false, status: 415, message: UNSUPPORTED_FORMAT_MESSAGE };
}

// ------------------------------------------------------------
// RESUME STRUCTURE CHECK (on the extracted text)
// ------------------------------------------------------------

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{2,4})?/g;

// Resume section headings (the whole line is the heading, e.g. "TECHNICAL SKILLS:").
const SECTION_HEADINGS = {
    education: /^(education(al)?( qualifications?| background| details)?|academic( qualifications?| background| details| profile)?|qualifications?)$/,
    skills: /^((technical|key|core|professional|it) )?skills?( (summary|set))?( (and|&) (tools|technologies|abilities))?|technical (proficiency|expertise)|technologies|competencies|areas of expertise$/,
    projects: /^((academic|personal|key|major|mini) )?projects?( (details|work|experience))?$/,
    experience: /^((work|professional|relevant|industry|employment) )?(experience|history)( (summary|details))?|employment( history)?|work history$/,
    internship: /^internships?( experience| details)?|training( (and|&) internships?)?|industrial training$/,
    certifications: /^certifications?( (and|&) (courses|achievements|licenses?))?|licenses?( (and|&) certifications?)?|courses( (and|&) certifications?)?|training( (and|&) certifications?)?$/,
    objective: /^((career|professional) )?objectives?|career (goal|summary)$/,
    summary: /^(professional |career |executive |profile )?(summary|profile|overview)|about me|personal profile$/,
    achievements: /^(achievements?|awards?( (and|&) (achievements?|honou?rs|recognitions?))?|accomplishments?|honou?rs( (and|&) awards?)?|extra[- ]?curricular( activities)?|co[- ]?curricular( activities)?|positions? of responsibility|leadership( (and|&) activities)?|publications?)$/
};

// Anchor every alternative so a heading must match as a whole line.
for (const key of Object.keys(SECTION_HEADINGS)) {
    const body = SECTION_HEADINGS[key].source.replace(/^\^/, "").replace(/\$$/, "");
    SECTION_HEADINGS[key] = new RegExp("^(?:" + body + ")$");
}

const PROFILE_SECTIONS = ["objective", "summary"];

// Words that are not part of a person's name.
const NOT_NAME_WORDS = /\b(resume|curriculum|vitae|cv|contact|email|phone|mobile|address|education|skills|projects|experience|objective|summary|profile|declaration|page|university|college|institute|school|question|paper|certificate|chapter|contents|index|notes|exam|examination)\b/i;

// Typical wording of documents that are definitely not resumes.
const NON_RESUME_PATTERNS = [
    /\bmax(?:imum)?\.? marks\b/i,
    /\btime allowed\b/i,
    /\bquestion paper\b/i,
    /\banswer (?:any|all|the following)\b/i,
    /\bthis is to certify\b/i,
    /\bcertificate of (?:completion|participation|achievement|appreciation|merit)\b/i,
    /\btable of contents\b/i,
    /\ball rights reserved\b/i,
    /\bisbn\b/i,
    /\bchapter \d+\b/i
];

function wordCount(text) {
    return (String(text).match(/\S+/g) || []).length;
}

function hasContactInfo(text) {
    if (EMAIL_RE.test(text)) return true;

    const matches = String(text).match(PHONE_RE) || [];
    return matches.some((m) => m.replace(/\D/g, "").length >= 10 && m.replace(/\D/g, "").length <= 13);
}

function normaliseHeading(line) {
    return line
        .toLowerCase()
        .replace(/[:\-–—_|•·*#.]+$/g, "")
        .replace(/^[\s•·*#\-–—_|]+/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

// Distinct resume sections found as heading lines.
function findSections(text) {
    const found = new Set();
    const lines = String(text).split("\n");

    for (const raw of lines) {
        const line = raw.trim();
        if (!line || line.length > 45) continue;

        const heading = normaliseHeading(line);
        if (!heading) continue;

        for (const [name, re] of Object.entries(SECTION_HEADINGS)) {
            if (re.test(heading)) found.add(name);
        }
    }

    return found;
}

// Some PDF/DOCX files lose their line breaks. Then look for "Education", "Skills" ... as stand-alone
// capitalised words instead, but only when the text has almost no line breaks at all.
function findSectionsInFlatText(text) {
    const found = new Set();
    const words = {
        education: /\bEDUCATION\b|\bEducation\b/,
        skills: /\bSKILLS\b|\bSkills\b/,
        projects: /\bPROJECTS\b|\bProjects\b/,
        experience: /\bEXPERIENCE\b|\bExperience\b/,
        internship: /\bINTERNSHIPS?\b|\bInternships?\b/,
        certifications: /\bCERTIFICATIONS?\b|\bCertifications?\b/,
        objective: /\bOBJECTIVE\b|\bObjective\b/,
        summary: /\bSUMMARY\b|\bSummary\b/,
        achievements: /\bACHIEVEMENTS\b|\bAchievements\b/
    };

    for (const [name, re] of Object.entries(words)) {
        if (re.test(text)) found.add(name);
    }

    return found;
}

// A person's name: one of the first lines that has 2 to 4 name-like words once contact details are removed.
function hasPersonName(text) {
    if (/\bname\s*[:\-]\s*[A-Za-z]{2,}/i.test(text.slice(0, 600))) return true;

    const lines = String(text).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8);

    for (const raw of lines) {
        const line = raw
            .replace(EMAIL_RE, " ")
            .replace(/https?:\/\/\S+|www\.\S+|linkedin\.com\S*|github\.com\S*/gi, " ")
            .replace(/[+()\d][\d\s().+-]{6,}/g, " ")
            .replace(/[|,•·]/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        if (!line || line.length > 50 || NOT_NAME_WORDS.test(line)) continue;

        const parts = line.split(" ");
        if (parts.length < 1 || parts.length > 4) continue;

        const nameLike = parts.every((p) => /^[A-Za-z][A-Za-z.'-]*$/.test(p) && (/^[A-Z]/.test(p)));
        const enoughLetters = parts.join("").replace(/[^A-Za-z]/g, "").length >= 3;

        if (nameLike && enoughLetters) return true;
    }

    return false;
}

// Decides whether extracted text looks like a resume.
// Returns { ok, reason, details }. Sections are not all required (freshers may have no experience).
function validateResumeText(text) {
    const clean = String(text || "").replace(/\r/g, "\n").trim();
    const words = wordCount(clean);

    const nonResumeHits = NON_RESUME_PATTERNS.filter((re) => re.test(clean)).length;
    const lineCount = clean.split("\n").filter((l) => l.trim()).length;

    let sections = findSections(clean);
    if (sections.size < 2 && lineCount < 6) {
        findSectionsInFlatText(clean).forEach((s) => sections.add(s));
    }

    const details = {
        words,
        hasContact: hasContactInfo(clean),
        sections: [...sections],
        hasName: hasPersonName(clean),
        hasProfileSection: PROFILE_SECTIONS.some((s) => sections.has(s)),
        nonResumeHits
    };

    const fail = (reason) => ({ ok: false, reason, details });

    if (words < 40) return fail("too little text");
    if (words > 4500) return fail("too long for a resume (book, report or notes)");
    if (nonResumeHits >= 2) return fail("looks like an exam paper, certificate or book");
    if (!details.hasContact) return fail("no email address or phone number");
    if (sections.size < 2) return fail("fewer than two resume sections");
    if (!details.hasName && !details.hasProfileSection) return fail("no person name or professional profile");

    return { ok: true, reason: "", details };
}

module.exports = {
    NOT_A_RESUME_MESSAGE,
    UNSUPPORTED_FORMAT_MESSAGE,
    hasPdfSignature,
    listZipEntries,
    hasDocxStructure,
    validateFileContent,
    validateResumeText
};
