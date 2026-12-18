// ============================================================
// Career Bridge — RESUME INTELLIGENCE ENGINE
// 1. ATS Resume Friendliness Analyzer & Job Description Matcher
// 2. Resume Truth Checker (Credibility & Interview Defense)
// Powered by local deterministic analysis + GEMINI_API_KEY from .env
// ============================================================

const { askGemini, parseAIJson } = require("./ai");
const { normalizeSkillToken, resolveTargetCareer, calculateDetailedSkillGap } = require("../skillGapEngine");

const ATS_DISCLAIMER =
    "Guidance indicator only: ATS compatibility scores estimate structural and keyword alignment and do not guarantee shortlisting or replicate any proprietary employer ATS.";

const TRUTH_DISCLAIMER =
    "Preparation and credibility review only: this tool highlights unsupported, unclear, inconsistent, or potentially exaggerated statements in your resume text. It does not accuse dishonesty or perform external background verification.";

const ACTION_VERBS = [
    "built", "developed", "designed", "implemented", "architected", "created", "engineered",
    "optimized", "reduced", "increased", "improved", "automated", "deployed", "tested",
    "led", "managed", "collaborated", "analyzed", "trained", "evaluated", "migrated",
    "integrated", "resolved", "refactored", "launched", "delivered", "mentored"
];

const VAGUE_PHRASES = [
    /\bworked\s+on\b/i,
    /\bhelped\s+with\b/i,
    /\bresponsible\s+for\b/i,
    /\bvarious\s+(technologies|tools|tasks|projects)\b/i,
    /\betc\.?\b/i,
    /\bgood\s+knowledge\s+of\b/i,
    /\bfamiliar\s+with\b/i,
    /\bhardworking\b/i,
    /\bteam\s+player\b/i,
    /\bself[- ]?motivated\b/i
];

const SECTION_CHECKS = [
    { key: "contact", label: "Contact Details", pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
    { key: "summary", label: "Summary / Objective", pattern: /\b(summary|objective|profile|about me)\b/i },
    { key: "education", label: "Education", pattern: /\b(education|academic|b\.?tech|b\.?e|m\.?tech|mca|bca|b\.?sc|university|college)\b/i },
    { key: "skills", label: "Technical Skills", pattern: /\b(skills|technologies|competencies|tech stack)\b/i },
    { key: "projects", label: "Projects", pattern: /\b(projects?|capstone)\b/i },
    { key: "experience", label: "Experience / Internships", pattern: /\b(experience|internship|employment|work history)\b/i },
    { key: "certifications", label: "Certifications", pattern: /\b(certifications?|licenses?|courses?)\b/i }
];

function extractKeywordsFromText(text) {
    const clean = String(text || "").toLowerCase();
    const stop = new Set([
        "and", "the", "for", "with", "that", "this", "from", "will", "have", "your", "are", "you",
        "our", "not", "all", "can", "who", "role", "team", "work", "using", "experience", "skills",
        "ability", "strong", "knowledge", "good", "looking", "candidate", "requirements", "responsibilities",
        "years", "year", "degree", "bachelor", "master", "preferred", "required", "must", "plus"
    ]);
    const tokens = clean.match(/[a-z][a-z0-9+#./-]{1,28}/g) || [];
    const counts = new Map();
    for (const tok of tokens) {
        const t = tok.replace(/^[./-]+|[./-]+$/g, "");
        if (t.length < 2 || stop.has(t)) continue;
        counts.set(t, (counts.get(t) || 0) + 1);
    }
    return [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([word]) => word);
}

function analyzeResumeATS({ resumeText = "", fileFormat = "pdf", jobDescription = "", targetCareer = "", profile = {} }) {
    const text = String(resumeText || "").trim();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const words = text ? text.split(/\s+/).length : 0;

    const hasEmail = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text);
    const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}/.test(text);
    const hasLinkedIn = /linkedin\.com/i.test(text);
    const hasGitHub = /github\.com/i.test(text);

    const sections = SECTION_CHECKS.map((s) => ({
        key: s.key,
        label: s.label,
        present: s.pattern.test(text)
    }));

    const lower = text.toLowerCase();
    const actionVerbHits = ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, "i").test(lower));
    const metricMatches = text.match(/\b\d+(?:\.\d+)?\s*(?:%|x|\+|ms|s|sec|users?|customers?|requests?|hours?|days?|months?|k|m)\b/gi) || [];
    const vagueHits = VAGUE_PHRASES.filter((re) => re.test(text)).length;

    // Formatting checks
    const formattingIssues = [];
    if (words < 200) {
        formattingIssues.push({ severity: "high", issue: "Resume text is very brief (" + words + " words).", fix: "Expand project descriptions and responsibilities to 300–750 words for stronger ATS context." });
    } else if (words > 1100) {
        formattingIssues.push({ severity: "medium", issue: "Resume is lengthy (" + words + " words).", fix: "Trim redundant wording to keep fresher/early-career resumes focused within 1–2 pages." });
    }
    if (!hasEmail || !hasPhone) {
        formattingIssues.push({ severity: "high", issue: "Incomplete contact details detected.", fix: "Include a professional email address and phone number at the top in plain text (not inside an image header)." });
    }
    if (!hasLinkedIn && !hasGitHub) {
        formattingIssues.push({ severity: "medium", issue: "No LinkedIn or GitHub profile URL detected.", fix: "Add clickable plain-text LinkedIn and GitHub URLs so recruiters can verify projects." });
    }
    if (metricMatches.length < 2) {
        formattingIssues.push({ severity: "medium", issue: "Few measurable achievements (" + metricMatches.length + " metrics detected).", fix: "Quantify impact where true (e.g., latency reduced by 30%, 500+ test records, 92% accuracy)." });
    }
    if (actionVerbHits.length < 4) {
        formattingIssues.push({ severity: "medium", issue: "Limited strong action verbs detected.", fix: "Start bullet points with verbs like Built, Designed, Implemented, Optimized, Analyzed." });
    }
    if (vagueHits >= 3) {
        formattingIssues.push({ severity: "low", issue: "Several generic or vague phrases found.", fix: "Replace phrases like 'worked on' or 'various technologies' with exact tools and outcomes." });
    }
    if (/[^\x00-\x7F\u2013\u2014\u2022\u00B7\u2018\u2019\u201C\u201D]/.test(text)) {
        formattingIssues.push({ severity: "low", issue: "Special decorative symbols/glyphs detected.", fix: "Stick to standard bullets and plain text headings so older ATS parsers do not garble characters." });
    }

    const sectionScore = Math.round((sections.filter((s) => s.present).length / sections.length) * 35);
    const contactScore = (hasEmail ? 8 : 0) + (hasPhone ? 5 : 0) + (hasLinkedIn ? 4 : 0) + (hasGitHub ? 3 : 0); // max 20
    const lengthScore = words >= 250 && words <= 900 ? 15 : words >= 150 ? 9 : 4;
    const impactScore = Math.min(15, metricMatches.length * 4 + Math.min(5, actionVerbHits.length));
    const cleanlinessScore = Math.max(0, 15 - formattingIssues.filter((i) => i.severity === "high").length * 5 - formattingIssues.filter((i) => i.severity === "medium").length * 2);

    const atsScore = Math.min(100, Math.max(10, sectionScore + contactScore + lengthScore + impactScore + cleanlinessScore));

    // JD Matching if provided
    let jdMatch = null;
    const jdClean = String(jobDescription || "").trim();
    if (jdClean.length >= 20) {
        const techVocabulary = new Set([
            "python", "java", "c", "c++", "javascript", "typescript", "react", "node", "express",
            "html", "css", "sql", "mysql", "postgresql", "mongodb", "redis", "docker", "kubernetes",
            "aws", "azure", "gcp", "git", "linux", "rest", "api", "graphql", "django", "flask",
            "spring", "spring boot", "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch",
            "machine learning", "deep learning", "data structures", "algorithms", "excel",
            "power bi", "tableau", "statistics", "testing", "selenium", "ci/cd", "jenkins",
            "agile", "scrum", "cybersecurity", "networking", "oop", "oops", "microservices"
        ]);

        const jdLower = jdClean.toLowerCase();
        const extractedJdTerms = new Set();
        for (const term of techVocabulary) {
            const esc = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            if (new RegExp(`(?:^|[^a-z0-9+#])${esc}(?:$|[^a-z0-9+#])`, "i").test(jdLower)) {
                extractedJdTerms.add(term);
            }
        }
        // Fallback general keywords if technical list is small
        if (extractedJdTerms.size < 4) {
            extractKeywordsFromText(jdClean).slice(0, 12).forEach((k) => extractedJdTerms.add(k));
        }

        const profileSkillSet = new Set(
            (Array.isArray(profile.currentSkills) ? profile.currentSkills : []).map((s) =>
                normalizeSkillToken(typeof s === "string" ? s : s?.name || s?.skill || "")
            )
        );

        const matchedKeywords = [];
        const missingKeywords = [];
        for (const kw of extractedJdTerms) {
            const normKw = normalizeSkillToken(kw);
            const inText = lower.includes(kw) || (normKw && lower.includes(normKw));
            const inProfile = profileSkillSet.has(normKw || kw);
            if (inText || inProfile) {
                matchedKeywords.push(kw);
            } else {
                missingKeywords.push(kw);
            }
        }

        const keywordMatchPct = extractedJdTerms.size
            ? Math.round((matchedKeywords.length / extractedJdTerms.size) * 100)
            : 0;

        const projectsCount = Array.isArray(profile.projects) ? profile.projects.length : 0;
        const expCount = Array.isArray(profile.experience) ? profile.experience.length : 0;
        const projectRelevance = Math.min(100, projectsCount * 25 + (matchedKeywords.length > 0 ? 25 : 0));
        const experienceAlignment = expCount > 0 ? Math.min(100, 50 + expCount * 20) : 25;
        const overallMatch = Math.round(keywordMatchPct * 0.55 + projectRelevance * 0.25 + experienceAlignment * 0.2);

        jdMatch = {
            overallMatch,
            keywordMatchPercentage: keywordMatchPct,
            projectRelevanceScore: projectRelevance,
            experienceAlignmentScore: experienceAlignment,
            matchedKeywords,
            missingKeywords,
            totalJdKeywords: extractedJdTerms.size,
            breakdown: [
                { factor: "Keyword & Skill Coverage", score: keywordMatchPct, detail: `${matchedKeywords.length} of ${extractedJdTerms.size} JD keywords found.` },
                { factor: "Project Relevance", score: projectRelevance, detail: `${projectsCount} projects detected in resume.` },
                { factor: "Experience Alignment", score: experienceAlignment, detail: `${expCount} experience/internship entries detected.` }
            ]
        };
    } else if (targetCareer && targetCareer !== "Auto Recommend") {
        const resolved = resolveTargetCareer(targetCareer, profile);
        if (resolved.matched) {
            const gap = calculateDetailedSkillGap(profile, resolved.career);
            jdMatch = {
                overallMatch: gap.matchPercentage,
                keywordMatchPercentage: gap.matchPercentage,
                projectRelevanceScore: Math.min(100, (Array.isArray(profile.projects) ? profile.projects.length : 0) * 30),
                experienceAlignmentScore: (Array.isArray(profile.experience) ? profile.experience.length : 0) > 0 ? 70 : 30,
                matchedKeywords: gap.matchedSkills,
                missingKeywords: gap.missingSkills,
                totalJdKeywords: gap.requiredSkills.length,
                targetRoleBenchmark: resolved.career,
                breakdown: [
                    { factor: `Role Skill Match (${resolved.career})`, score: gap.matchPercentage, detail: `${gap.matchedSkills.length} of ${gap.requiredSkills.length} core role skills matched.` }
                ]
            };
        }
    }

    const sectionFeedback = [
        { section: "Contact & Header", status: hasEmail && hasPhone ? "Good" : "Needs Fix", feedback: hasEmail && hasPhone ? "Email and phone detected." : "Add clear plain-text email and phone number." },
        { section: "Summary / Objective", status: sections.find((s) => s.key === "summary")?.present ? "Present" : "Missing", feedback: sections.find((s) => s.key === "summary")?.present ? "Summary section detected." : "Add a concise 2–3 line summary tailored to your target role." },
        { section: "Skills", status: sections.find((s) => s.key === "skills")?.present ? "Present" : "Needs Fix", feedback: "Group skills clearly (Languages, Frameworks, Databases, Tools) with plain commas." },
        { section: "Projects & Experience", status: (sections.find((s) => s.key === "projects")?.present || sections.find((s) => s.key === "experience")?.present) ? "Present" : "Missing", feedback: metricMatches.length >= 2 ? `Includes ${metricMatches.length} measurable figures.` : "Add measurable outcomes and specific tools in each bullet." },
        { section: "Education & Certifications", status: sections.find((s) => s.key === "education")?.present ? "Present" : "Missing", feedback: sections.find((s) => s.key === "education")?.present ? "Education section detected." : "Include degree, institution, branch, and graduation year." }
    ];

    return {
        disclaimer: ATS_DISCLAIMER,
        fileFormat: String(fileFormat || "pdf").toUpperCase(),
        atsScore,
        compatibilityBand: atsScore >= 80 ? "Strong ATS Readiness" : atsScore >= 60 ? "Moderate ATS Readiness" : "Needs Structural Fixes",
        stats: {
            wordCount: words,
            lineCount: lines.length,
            hasEmail,
            hasPhone,
            hasLinkedIn,
            hasGitHub,
            actionVerbsFound: actionVerbHits.length,
            measurableMetricsFound: metricMatches.length
        },
        sections,
        sectionFeedback,
        formattingIssues,
        actionableFixes: formattingIssues.map((f) => f.fix),
        keywordRecommendations: jdMatch ? jdMatch.missingKeywords.slice(0, 10) : [],
        jdMatch
    };
}

async function enhanceATSWithAI(baseReport, resumeText, jobDescription) {
    if (!process.env.GEMINI_API_KEY) return baseReport;
    try {
        const prompt = `You are an ATS & Resume Review Assistant. Review the resume excerpt and optional job description.
Return ONLY valid JSON:
{
  "readabilitySummary": "",
  "grammarAndClarityNotes": [""],
  "topActionableFixes": [""],
  "keywordSuggestions": [""]
}
Rules:
- Be factual and constructive.
- Do not invent candidate experience.
- Mention specific improvements to headings, bullets, measurable results, and JD alignment.

ATS Base Score: ${baseReport.atsScore}/100
Missing JD Keywords: ${JSON.stringify(baseReport.keywordRecommendations)}
Job Description: ${String(jobDescription || "Not provided").slice(0, 2000)}
Resume Excerpt: ${String(resumeText || "").slice(0, 4000)}`;

        const raw = await askGemini(prompt, { timeoutMs: 25000, thinkingLevel: "low" });
        const ai = parseAIJson(raw);
        return {
            ...baseReport,
            aiEnhanced: true,
            readabilitySummary: ai.readabilitySummary || "",
            grammarAndClarityNotes: Array.isArray(ai.grammarAndClarityNotes) ? ai.grammarAndClarityNotes.slice(0, 6) : [],
            actionableFixes: Array.isArray(ai.topActionableFixes) && ai.topActionableFixes.length
                ? [...new Set([...ai.topActionableFixes, ...baseReport.actionableFixes])].slice(0, 8)
                : baseReport.actionableFixes,
            keywordRecommendations: Array.isArray(ai.keywordSuggestions) && ai.keywordSuggestions.length
                ? [...new Set([...baseReport.keywordRecommendations, ...ai.keywordSuggestions])].slice(0, 12)
                : baseReport.keywordRecommendations
        };
    } catch {
        return { ...baseReport, aiEnhanced: false };
    }
}

// ============================================================
// RESUME TRUTH CHECKER (Deterministic + AI Credibility Analysis)
// Categories: unsupported | unclear | inconsistent | potentially_exaggerated
// ============================================================

function deterministicTruthChecks(profile = {}, resumeText = "") {
    const findings = [];
    const skills = (Array.isArray(profile.currentSkills) ? profile.currentSkills : [])
        .map((s) => (typeof s === "string" ? s : s?.name || s?.skill || ""))
        .filter(Boolean);

    const projects = Array.isArray(profile.projects) ? profile.projects : [];
    const experience = Array.isArray(profile.experience) ? profile.experience : [];
    const certs = Array.isArray(profile.certifications) ? profile.certifications : [];

    const evidenceText = JSON.stringify({ projects, experience, certs }).toLowerCase() + "\n" + String(resumeText || "").toLowerCase();
    const projectExpOnly = JSON.stringify({ projects, experience }).toLowerCase();

    // 1. Unsupported skills (listed in skills, never demonstrated in projects/experience)
    for (const skill of skills) {
        const lower = skill.toLowerCase();
        const norm = normalizeSkillToken(skill);
        const shown = projectExpOnly.includes(lower) || (norm && projectExpOnly.includes(norm));
        if (!shown) {
            findings.push({
                category: "unsupported",
                claim: `Listed skill: "${skill}"`,
                explanation: `The skill "${skill}" appears in your skills list, but no project or experience description explicitly mentions using it.`,
                suggestedCorrection: `Add a concrete bullet in a project or experience entry showing how you applied ${skill}, or move it out of core skills if you only have basic familiarity.`,
                defenseQuestion: `Where have you practically used ${skill}, and what technical decision or challenge did it help you solve?`
            });
        }
    }

    // 2. Vague technical statements
    const allItems = [
        ...projects.map((p) => ({ kind: "Project", text: typeof p === "string" ? p : JSON.stringify(p) })),
        ...experience.map((e) => ({ kind: "Experience", text: typeof e === "string" ? e : JSON.stringify(e) }))
    ];

    for (const item of allItems) {
        if (item.text.length < 45) {
            findings.push({
                category: "unclear",
                claim: `${item.kind}: "${item.text.slice(0, 80)}"`,
                explanation: "This entry is very brief and lacks technical stack, role scope, or outcome details.",
                suggestedCorrection: "Specify the problem, your exact technical contribution, tools used, and measurable outcome.",
                defenseQuestion: `Walk me through "${item.text.slice(0, 60)}" — what architecture did you design and what was your personal contribution?`
            });
        } else if (VAGUE_PHRASES.some((re) => re.test(item.text))) {
            findings.push({
                category: "unclear",
                claim: `${item.kind}: "${item.text.slice(0, 90)}..."`,
                explanation: "Contains passive or vague phrasing (e.g., 'worked on', 'helped with', 'various technologies') that hides individual ownership.",
                suggestedCorrection: "Replace passive wording with exact actions and technologies (e.g., 'Implemented REST endpoints in Express and PostgreSQL').",
                defenseQuestion: `In this ${item.kind.toLowerCase()}, what parts did you personally implement from scratch versus what came from templates or teammates?`
            });
        }
    }

    // 3. Unverified numerical / potentially exaggerated claims
    const extremeMetrics = String(resumeText || "").match(/(?:100%|99\.9%|10x|100x|\b\d{4,}\+?\s*(?:users|customers|requests|downloads))/gi) || [];
    for (const metric of extremeMetrics.slice(0, 4)) {
        findings.push({
            category: "potentially_exaggerated",
            claim: `High-magnitude claim: "${metric}"`,
            explanation: `Large or absolute figures like "${metric}" without measurement methodology or baseline often trigger skeptical follow-ups in interviews.`,
            suggestedCorrection: "Add context for how the figure was measured (e.g., dataset size, load-test tool, or time window).",
            defenseQuestion: `How did you measure "${metric}", what was the baseline before your change, and how can we verify this methodology?`
        });
    }

    // 4. Date consistency checks
    const yearRanges = [...String(resumeText || "").matchAll(/\b(20\d{2}|19\d{2})\s*[-–—to]+\s*(20\d{2}|19\d{2}|present|current)\b/gi)];
    for (const m of yearRanges) {
        const startY = Number(m[1]);
        const endRaw = m[2].toLowerCase();
        const endY = endRaw === "present" || endRaw === "current" ? new Date().getFullYear() : Number(endRaw);
        if (endY < startY) {
            findings.push({
                category: "inconsistent",
                claim: `Date range: "${m[0]}"`,
                explanation: `End year (${endY}) is earlier than start year (${startY}).`,
                suggestedCorrection: "Verify and correct the start and end dates for chronological accuracy.",
                defenseQuestion: `Could you clarify the timeline "${m[0]}" on your resume?`
            });
        }
    }

    // Check if skills list is empty or projects empty
    if (skills.length > 0 && projects.length === 0 && experience.length === 0) {
        findings.push({
            category: "unsupported",
            claim: "Skills listed without any projects or work experience",
            explanation: "Skills cannot be corroborated internally within the resume when no projects or experience entries are present.",
            suggestedCorrection: "Add at least 2 concrete projects demonstrating how you applied your listed skills.",
            defenseQuestion: "Without listed projects, how did you practice and validate the technical skills on your resume?"
        });
    }

    const totalClaimsChecked = Math.max(1, skills.length + projects.length + experience.length + certs.length);
    const highConcernCount = findings.filter((f) => f.category === "inconsistent" || f.category === "potentially_exaggerated").length;
    const unsupportedCount = findings.filter((f) => f.category === "unsupported").length;
    const credibilityScore = Math.max(25, Math.min(98, 100 - highConcernCount * 14 - unsupportedCount * 5 - Math.min(20, findings.length * 2)));

    return {
        disclaimer: TRUTH_DISCLAIMER,
        credibilityScore,
        credibilityAssessment:
            credibilityScore >= 80
                ? "Well-Supported Profile"
                : credibilityScore >= 60
                    ? "Moderate Evidence Gaps"
                    : "Significant Evidence & Clarity Gaps",
        counts: {
            unsupported: findings.filter((f) => f.category === "unsupported").length,
            unclear: findings.filter((f) => f.category === "unclear").length,
            inconsistent: findings.filter((f) => f.category === "inconsistent").length,
            potentially_exaggerated: findings.filter((f) => f.category === "potentially_exaggerated").length,
            totalClaimsChecked
        },
        findings: findings.slice(0, 18),
        defenseQuestions: findings.map((f) => f.defenseQuestion).filter(Boolean).slice(0, 10)
    };
}

async function analyzeResumeTruth({ profile = {}, resumeText = "" }) {
    const base = deterministicTruthChecks(profile, resumeText);
    if (!process.env.GEMINI_API_KEY) return base;

    try {
        const prompt = `You are a Resume Credibility & Interview Defense Coach.
Analyze this resume profile and text for:
1. unsupported claims (skills or certs not backed by projects/experience)
2. unclear / vague technical statements
3. inconsistent dates, roles, or skill-project mismatches
4. potentially_exaggerated numerical claims or buzzword inflation

IMPORTANT RULES:
- Never accuse the user of lying or dishonesty.
- Never claim external background verification.
- Return ONLY valid JSON matching:
{
  "overallSummary": "",
  "findings": [
    {
      "category": "unsupported|unclear|inconsistent|potentially_exaggerated",
      "claim": "",
      "explanation": "",
      "suggestedCorrection": "",
      "defenseQuestion": ""
    }
  ],
  "topInterviewDefenseQuestions": [""]
}

Profile JSON:
${JSON.stringify({
    degree: profile.degree,
    branch: profile.branch,
    currentSkills: profile.currentSkills,
    projects: profile.projects,
    experience: profile.experience,
    certifications: profile.certifications
}).slice(0, 3000)}

Resume Text Excerpt:
${String(resumeText || "").slice(0, 3500)}`;

        const raw = await askGemini(prompt, { timeoutMs: 28000, thinkingLevel: "low" });
        const ai = parseAIJson(raw);

        const validCategories = new Set(["unsupported", "unclear", "inconsistent", "potentially_exaggerated"]);
        const aiFindings = (Array.isArray(ai.findings) ? ai.findings : [])
            .filter((f) => f && f.claim && f.explanation)
            .map((f) => ({
                category: validCategories.has(f.category) ? f.category : "unclear",
                claim: String(f.claim),
                explanation: String(f.explanation),
                suggestedCorrection: String(f.suggestedCorrection || "Clarify with concrete implementation details."),
                defenseQuestion: String(f.defenseQuestion || "")
            }));

        const merged = [...aiFindings];
        for (const det of base.findings) {
            if (!merged.some((m) => m.claim.toLowerCase().includes(det.claim.toLowerCase().slice(0, 20)))) {
                merged.push(det);
            }
        }

        const counts = {
            unsupported: merged.filter((f) => f.category === "unsupported").length,
            unclear: merged.filter((f) => f.category === "unclear").length,
            inconsistent: merged.filter((f) => f.category === "inconsistent").length,
            potentially_exaggerated: merged.filter((f) => f.category === "potentially_exaggerated").length,
            totalClaimsChecked: base.counts.totalClaimsChecked
        };

        const defenseQuestions = [
            ...(Array.isArray(ai.topInterviewDefenseQuestions) ? ai.topInterviewDefenseQuestions : []),
            ...merged.map((m) => m.defenseQuestion).filter(Boolean)
        ].filter(Boolean);

        return {
            ...base,
            aiEnhanced: true,
            overallSummary: ai.overallSummary || base.credibilityAssessment,
            counts,
            findings: merged.slice(0, 20),
            defenseQuestions: [...new Set(defenseQuestions)].slice(0, 12)
        };
    } catch {
        return { ...base, aiEnhanced: false };
    }
}

module.exports = {
    ATS_DISCLAIMER,
    TRUTH_DISCLAIMER,
    analyzeResumeATS,
    enhanceATSWithAI,
    analyzeResumeTruth
};
