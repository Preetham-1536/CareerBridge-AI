const express = require("express");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const mammoth = require("mammoth");
const { createCanvas } = require("@napi-rs/canvas");
const { createWorker } = require("tesseract.js");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const {
    NOT_A_RESUME_MESSAGE,
    UNSUPPORTED_FORMAT_MESSAGE,
    validateFileContent,
    validateResumeText
} = require("./resumeValidator");
const {
    careers,
    resolveTargetCareer,
    calculateDetailedSkillGap,
    calculateSkillGap,
    SKILL_GAP_REPORT_SCHEMA,
    buildSkillGapReportPrompt,
    validateAndAssembleReport
} = require("./skillGapEngine");
const { getDocument } = require("pdfjs-dist/legacy/build/pdf.mjs");
const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getFirestore, FieldValue  } = require("firebase-admin/firestore");
const { getStorage } = require("firebase-admin/storage");
const { askGemini, parseAIJson } = require("./lib/ai");
const store = require("./lib/store");
const {
    SUPPORTED_LANGUAGES,
    normalizeOutput,
    executeCode,
    executeSql
} = require("./lib/codeExecutor");
const {
    createPasswordHash,
    verifyPassword,
    createAuthToken,
    verifyAuthToken,
    optionalAuth,
    requireAuth,
    securityHeaders,
    createRateLimiter
} = require("./lib/security");
const codingService = require("./lib/codingService");
const {
    analyzeResumeATS,
    enhanceATSWithAI,
    analyzeResumeTruth
} = require("./lib/resumeIntelligence");
const {
    CAREER_SIMULATIONS,
    APTITUDE_QUESTIONS,
    COMPANY_PREP_TRACKS,
    evaluateSimulationSubmission,
    analyzeShortlistingGaps,
    buildWhatToLearnNext,
    evaluateInterviewAnswer
} = require("./lib/careerIntelligence");

let firebaseReady = false;
let firebaseApp = null;
let firebaseDb = null;
let firebaseBucket = null;

const app = express();
app.locals.askAI = askGemini;

const aiLimiter = createRateLimiter({ windowMs: 60000, max: 25, message: "Too many AI requests. Please wait a minute." });
const codeLimiter = createRateLimiter({ windowMs: 60000, max: 40, message: "Too many code execution requests. Please wait a moment." });
const authLimiter = createRateLimiter({ windowMs: 60000, max: 20, message: "Too many authentication attempts. Please wait a minute." });


// ============================================================
// BASIC CONFIGURATION
// ============================================================

app.use(securityHeaders);
// CB_RENDER_CORS
app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin === "https://preetham-1536.github.io") {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.vary("Origin");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        if (req.method === "OPTIONS") return res.sendStatus(204);
    }
    next();
});
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(optionalAuth);


// ============================================================
// FIREBASE INITIALIZATION (FIRESTORE + CLOUD STORAGE)
// ============================================================

async function connectFirebase() {
    try {
        const serviceAccountPath = path.join(__dirname, "firebase-service-account.json");
        const serviceAccountText = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || (require("fs").existsSync(serviceAccountPath) ? require("fs").readFileSync(serviceAccountPath, "utf8") : null);
        if (!serviceAccountText) {
            firebaseReady = false;
            return;
        }
        const storageBucketName = process.env.FIREBASE_STORAGE_BUCKET;
        const serviceAccount = JSON.parse(serviceAccountText);

        if (getApps().length === 0) {
  firebaseApp = initializeApp({
    credential: cert(serviceAccount),
    ...(storageBucketName ? { storageBucket: storageBucketName } : {})
  });
} else {
  firebaseApp = getApps()[0];
}
firebaseDb = getFirestore(firebaseApp);

if (storageBucketName) {
  firebaseBucket = getStorage(firebaseApp).bucket();
} else {
  firebaseBucket = null;
}

firebaseReady = true;
store.attachFirestore(firebaseDb);
console.log("Firebase: CONNECTED (Firestore)");

    } catch (error) {
        firebaseReady = false;
        firebaseDb = null;
        firebaseBucket = null;
        console.error("Firebase initialization failed:", error.message);
        console.log("Server will continue running, but cloud save/login features need Firebase configuration.");
    }
}

function requireFirebase(res) {
    if (!firebaseReady || !firebaseDb) {
        res.status(503).json({
            success: false,
            message: "Firebase is not configured. Check backend .env settings."
        });
        return false;
    }
    return true;
}


// ============================================================
// MULTER CONFIGURATION
// ============================================================

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const fileExtension = path.extname(
            file.originalname || ""
        ).toLowerCase();

        const allowedExtensions = [
            ".pdf", ".docx", ".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff", ".txt"
        ];

        if (allowedExtensions.includes(fileExtension)) {
            return cb(null, true);
        }

        return cb(
            new Error(
                UNSUPPORTED_FORMAT_MESSAGE
            )
        );
    }
});


// ============================================================
// FRONTEND STATIC FILES
// ============================================================

const frontendPath = path.join(
    __dirname,
    "..",
    "frontend"
);

app.use(express.static(frontendPath));

const monacoPath = path.join(__dirname, "node_modules", "monaco-editor", "min", "vs");
if (require("fs").existsSync(monacoPath)) {
    app.use("/coding-monaco", express.static(monacoPath));
}


// ============================================================
// CAREER / JOB SKILL DATABASE
// Imported from ./skillGapEngine for unified normalization & matching.
// ============================================================


// ============================================================
// EDUCATION PATTERNS
// ============================================================

const educationPatterns = {

    "B.Tech / B.E": [
        /\bb\.?\s?tech\b/i,
        /\bbachelor\s+of\s+technology\b/i,
        /\bb\.?\s?e\b/i,
        /\bbachelor\s+of\s+engineering\b/i
    ],

    "M.Tech / M.E": [
        /\bm\.?\s?tech\b/i,
        /\bmaster\s+of\s+technology\b/i,
        /\bm\.?\s?e\b/i,
        /\bmaster\s+of\s+engineering\b/i
    ],

    "MCA": [
        /\bmca\b/i,
        /\bmaster\s+of\s+computer\s+applications\b/i
    ],

    "BCA": [
        /\bbca\b/i,
        /\bbachelor\s+of\s+computer\s+applications\b/i
    ],

    "MBA": [
        /\bmba\b/i,
        /\bmaster\s+of\s+business\s+administration\b/i
    ],

    "B.Sc": [
        /\bb\.?\s?sc\b/i,
        /\bbachelor\s+of\s+science\b/i
    ],

    "M.Sc": [
        /\bm\.?\s?sc\b/i,
        /\bmaster\s+of\s+science\b/i
    ],

    "B.Com": [
        /\bb\.?\s?com\b/i,
        /\bbachelor\s+of\s+commerce\b/i
    ],

    "M.Com": [
        /\bm\.?\s?com\b/i,
        /\bmaster\s+of\s+commerce\b/i
    ],

    "BA": [
        /\bb\.?\s?a\b/i,
        /\bbachelor\s+of\s+arts\b/i
    ],

    "MA": [
        /\bm\.?\s?a\b/i,
        /\bmaster\s+of\s+arts\b/i
    ],

    "Diploma": [
        /\bdiploma\b/i
    ],

    "B.Pharm": [
        /\bb\.?\s?pharm\b/i,
        /\bbachelor\s+of\s+pharmacy\b/i
    ],

    "M.Pharm": [
        /\bm\.?\s?pharm\b/i,
        /\bmaster\s+of\s+pharmacy\b/i
    ],

    "D.Pharm": [
        /\bd\.?\s?pharm\b/i,
        /\bdiploma\s+in\s+pharmacy\b/i
    ],

    "Pharm.D": [
        /\bpharm\.?\s?d\b/i,
        /\bdoctor\s+of\s+pharmacy\b/i
    ],

    "B.Sc Agriculture": [
        /\bb\.?\s?sc\s+agriculture\b/i,
        /\bbachelor\s+of\s+science\s+in\s+agriculture\b/i
    ],

    "Agricultural Engineering": [
        /\bagricultural\s+engineering\b/i,
        /\bb\.?\s?tech\s+agricultural\s+engineering\b/i
    ]
};


// ============================================================
// BRANCH PATTERNS
// ============================================================

const branchPatterns = {

    "AI & Machine Learning": [
        /artificial\\s+intelligence\\s*(and|&)\\s*machine\\s+learning/i,
        /\\bai\\s*&?\\s*ml\\b/i
    ],

    "Computer Science": [
        /computer\s+science/i,
        /\bcse\b/i
    ],

    "Information Technology": [
        /information\s+technology/i,
        /\bit\b/i
    ],

    "Artificial Intelligence": [
        /artificial\s+intelligence/i,
        /\bai\b/i
    ],

    "AI & Machine Learning": [
        /artificial\s+intelligence\s*(and|&)\s*machine\s+learning/i,
        /\bai\s*&?\s*ml\b/i
    ],

    "Data Science": [
        /data\s+science/i
    ],

    "Cyber Security": [
        /cyber\s+security/i,
        /cybersecurity/i
    ],

    "Electronics and Communication Engineering": [
        /electronics\s+and\s+communication/i,
        /\bece\b/i
    ],

    "Electrical and Electronics Engineering": [
        /electrical\s+and\s+electronics/i,
        /\beee\b/i
    ],

    "Mechanical Engineering": [
        /mechanical\s+engineering/i,
        /\bmech\b/i
    ],

    "Civil Engineering": [
        /civil\s+engineering/i,
        /\bcivil\b/i
    ],

    "Automobile Engineering": [
        /automobile\s+engineering/i
    ],

    "Chemical Engineering": [
        /chemical\s+engineering/i
    ],

    "Biotechnology": [
        /biotechnology/i
    ],

    "Biomedical Engineering": [
        /biomedical\s+engineering/i
    ],

    "Agricultural Engineering": [
        /agricultural\s+engineering/i
    ],

    "Agriculture": [
        /\bagriculture\b/i
    ],

    "Pharmacy": [
        /\bpharmacy\b/i,
        /\bpharm\.?\s?d\b/i
    ],

    "Finance": [
        /\bfinance\b/i
    ],

    "Human Resources": [
        /human\s+resources/i,
        /\bhr\b/i
    ],

    "Marketing": [
        /\bmarketing\b/i
    ],

    "Business Analytics": [
        /business\s+analytics/i
    ],

    "Accounting": [
        /\baccounting\b/i
    ]
};


// ============================================================
// EDUCATION DETECTION
// ============================================================

function detectEducation(resumeText) {

    const result = {
        degree: "",
        branch: ""
    };

    for (const [degree, patterns] of Object.entries(educationPatterns)) {

        for (const pattern of patterns) {

            if (pattern.test(resumeText)) {
                result.degree = degree;
                break;
            }
        }

        if (result.degree) {
            break;
        }
    }


    for (const [branch, patterns] of Object.entries(branchPatterns)) {

        for (const pattern of patterns) {

            if (pattern.test(resumeText)) {
                result.branch = branch;
                break;
            }
        }

        if (result.branch) {
            break;
        }
    }


    return result;
}


// ============================================================
// SKILL TOPICS
// ============================================================

const topics = {

    programming: [
        "c",
        "c++",
        "java",
        "python",
        "javascript",
        "typescript"
    ],

    web: [
        "html",
                "css",
        "javascript",
        "react",
        "node",
        "express",
        "angular",
        "vue"
    ],

    database: [
        "sql",
        "mysql",
        "postgresql",
        "mongodb",
        "oracle"
    ],

    data: [
        "numpy",
        "pandas",
        "statistics",
        "excel",
        "data visualization"
    ],

    ai: [
        "machine learning",
        "deep learning",
        "artificial intelligence",
        "tensorflow",
        "pytorch"
    ],

    cloud: [
        "aws",
        "azure",
        "gcp",
        "docker",
        "kubernetes",
        "linux"
    ],

    development: [
        "git",
        "github",
        "data structures",
        "algorithms",
        "object oriented programming"
    ]
};


// ============================================================
// LOCAL SKILL EXTRACTION
// ============================================================

function extractSkills(text) {

    const lowerText = text.toLowerCase();

    const detectedSkills = [];

    for (const skillList of Object.values(topics)) {

        for (const skill of skillList) {

            if (lowerText.includes(skill.toLowerCase())) {

                if (!detectedSkills.includes(skill)) {
                    detectedSkills.push(skill);
                }
            }
        }
    }

    return detectedSkills;
}


// ============================================================
// CAREER MATCH CALCULATION
// ============================================================

function calculateCareerMatches(skills) {

    const normalizedSkills = skills.map(skill =>
        skill.toLowerCase()
    );

    const results = [];

    for (const [career, requiredSkills] of Object.entries(careers)) {

        let matched = 0;

        for (const requiredSkill of requiredSkills) {

            if (
                normalizedSkills.includes(
                    requiredSkill.toLowerCase()
                )
            ) {
                matched++;
            }
        }

        const percentage = Math.round(
            (matched / requiredSkills.length) * 100
        );

        results.push({
            career,
            matchPercentage: percentage,

            matchedSkills: requiredSkills.filter(skill =>
                normalizedSkills.includes(
                    skill.toLowerCase()
                )
            ),

            missingSkills: requiredSkills.filter(skill =>
                !normalizedSkills.includes(
                    skill.toLowerCase()
                )
            )
        });
    }

    return results.sort(
        (a, b) => b.matchPercentage - a.matchPercentage
    );
}


// ============================================================
// GEMINI CLOUD AI (Delegated to ./lib/ai)
// ============================================================

async function askLocalAI(prompt, options = {}) {
    return askGemini(prompt, options);
}


// ============================================================
// NORMALIZE ARRAY
// ============================================================

function normalizeArray(value) {

    if (!value) {
        return [];
    }

    if (Array.isArray(value)) {
        return value;
    }

    return [value];
}


// ============================================================
// NORMALIZE RESUME PROFILE
// ============================================================

function normalizeResumeProfile(data) {

    return {

        degree:
            data.degree || "",

        branch:
            data.branch || "",

        specialization:
            data.specialization || "",

        currentSkills:
            normalizeArray(
                data.currentSkills
            ),

        experience:
            normalizeArray(
                data.experience
            ),

        projects:
            normalizeArray(
                data.projects
            ),

        education:
            normalizeArray(
                data.education
            ),

        certifications:
            normalizeArray(
                data.certifications
            ),

        strengths:
            normalizeArray(
                data.strengths
            ),

        skillsToLearn:
            normalizeArray(
                data.skillsToLearn
            ),

        careerMatches:
            normalizeArray(
                data.careerMatches
            ),

        careerAdvice:
            data.careerAdvice || ""
    };
}


// ============================================================
// DEFAULT RESUME PROFILE
// ============================================================

function createDefaultResumeProfile() {

    return {

        degree: "",

        branch: "",

        specialization: "",

        currentSkills: [],

        experience: [],

        projects: [],

        education: [],

        certifications: [],

        strengths: [],

        skillsToLearn: [],

        careerMatches: [],

        careerAdvice: ""
    };
}

// ============================================================
// ROBUST PDF TEXT EXTRACTION
// ============================================================

async function extractTextWithPDFJS(buffer) {

    try {

        console.log(
            "PDF.js: Starting text extraction..."
        );

        const loadingTask =
            getDocument({
                data: new Uint8Array(buffer)
            });

        const pdf =
            await loadingTask.promise;

        let fullText = "";

        console.log(
            `PDF.js: Total pages: ${pdf.numPages}`
        );

        for (
            let pageNumber = 1;
            pageNumber <= pdf.numPages;
            pageNumber++
        ) {

            const page =
                await pdf.getPage(pageNumber);

            const textContent =
                await page.getTextContent();

            let pageText = "";
            let lastY = null;
            for (const item of textContent.items) {
                const str = typeof item.str === "string" ? item.str : "";
                const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
                if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
                    pageText += "\n";
                } else if (pageText && !pageText.endsWith("\n") && !pageText.endsWith(" ")) {
                    pageText += " ";
                }
                pageText += str;
                if (item.hasEOL) pageText += "\n";
                if (y !== null) lastY = y;
            }

            if (pageText.trim()) {

                fullText +=
                    pageText + "\n";
            }

            page.cleanup();
        }

        await loadingTask.destroy();

        const cleanedText =
            cleanResumeText(fullText);

        console.log(
            `PDF.js: Extracted characters: ${cleanedText.length}`
        );

        return cleanedText;

    } catch (error) {

        console.error(
            "PDF.js extraction failed:",
            error.message
        );

        return "";
    }
}

// ============================================================
// TEXT CLEANING
// ============================================================

function cleanResumeText(text) {

    if (!text) {
        return "";
    }

    return text
        .replace(/\r/g, " ")
        .replace(/\n+/g, "\n")
        .replace(/[ \t]+/g, " ")
        .trim();
}


// ============================================================
// MULTI-FORMAT RESUME TEXT EXTRACTION (PDF, DOCX, IMAGE + OCR)
// ============================================================

async function extractTextFromImageBuffer(buffer) {
    let worker;

    try {
        worker = await createWorker("eng");
        const result = await worker.recognize(buffer);
        return cleanResumeText(result?.data?.text || "");
    } finally {
        if (worker) {
            await worker.terminate();
        }
    }
}

async function extractTextFromScannedPDF(buffer) {
    const loadingTask = getDocument({
        data: new Uint8Array(buffer)
    });
    const pdf = await loadingTask.promise;
    const pageTexts = [];

    try {
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const page = await pdf.getPage(pageNumber);
            const textContent = await page.getTextContent();

            let pageText = textContent.items
                .map(item => typeof item.str === "string" ? item.str : "")
                .filter(Boolean)
                .join(" ");

            if (pageText.trim().length < 40) {
                const viewport = page.getViewport({ scale: 1.5 });
                const canvas = createCanvas(
                    Math.ceil(viewport.width),
                    Math.ceil(viewport.height)
                );
                const context = canvas.getContext("2d");

                await page.render({
                    canvasContext: context,
                    viewport
                }).promise;

                const imageBuffer = canvas.toBuffer("image/png");
                const ocrText = await extractTextFromImageBuffer(imageBuffer);

                if (ocrText.length > pageText.length) {
                    pageText = ocrText;
                }
            }

            pageTexts.push(pageText);
            page.cleanup();
        }
    } finally {
        await loadingTask.destroy();
    }

    return cleanResumeText(pageTexts.join("\n\n"));
}

async function extractResumeText(file) {
    if (path.extname(file.originalname || "").toLowerCase() === ".txt") return cleanResumeText(file.buffer.toString("utf8"));
    const extension = path.extname(
        file.originalname || ""
    ).toLowerCase();

    if (extension === ".docx") {
        const result = await mammoth.extractRawText({
            buffer: file.buffer
        });
        return cleanResumeText(result.value || "");
    }

    if ([".jpg", ".jpeg", ".png"].includes(extension)) {
        return extractTextFromImageBuffer(file.buffer);
    }

    if (extension === ".pdf") {
        let resumeText = "";

        try {
            const pdfData = await pdfParse(file.buffer);
            resumeText = cleanResumeText(pdfData?.text || "");
        } catch (error) {
            console.warn("pdf-parse extraction failed:", error.message);
        }

        if (resumeText.length < 50) {
            resumeText = await extractTextWithPDFJS(file.buffer);
        }

        if (resumeText.length < 50) {
            resumeText = await extractTextFromScannedPDF(file.buffer);
        }

        return cleanResumeText(resumeText);
    }

    throw new Error(
        "Unsupported resume format. Upload PDF, DOCX, JPG or PNG."
    );
}


// ============================================================
// CALCULATE ALL JOB MATCHES
// ============================================================

function calculateAllJobMatches(
    currentSkills,
    degree = "",
    branch = ""
) {

    const skills = Array.isArray(currentSkills)
        ? currentSkills
        : [];

    const normalizedSkills =
        skills.map(skill =>
            String(skill)
                .toLowerCase()
                .trim()
        );

    const results = [];

    for (const [career, requiredSkills] of Object.entries(careers)) {

        const normalizedRequired =
            requiredSkills.map(skill =>
                String(skill)
                    .toLowerCase()
                    .trim()
            );

        const matchedSkills = [];
        const missingSkills = [];

        for (const requiredSkill of normalizedRequired) {

            const matched =
                normalizedSkills.some(userSkill =>
                    userSkill === requiredSkill ||
                    userSkill.includes(requiredSkill) ||
                    requiredSkill.includes(userSkill)
                );

            if (matched) {

                matchedSkills.push(requiredSkill);

            } else {

                missingSkills.push(requiredSkill);
            }
        }

        // ----------------------------------------------------
        // SKILL MATCH PERCENTAGE
        // ----------------------------------------------------

        let skillPercentage = 0;

        if (normalizedRequired.length > 0) {

            skillPercentage =
                Math.round(
                    (
                        matchedSkills.length /
                        normalizedRequired.length
                    ) * 100
                );
        }

        // ----------------------------------------------------
        // BRANCH RELEVANCE BONUS
        // ----------------------------------------------------

        let branchBonus = 0;

        const branchText =
            `${degree} ${branch}`
                .toLowerCase();

        const careerText =
            career.toLowerCase();

        if (
            branchText.includes("computer") ||
            branchText.includes("cse") ||
            branchText.includes("information technology")
        ) {

            if (
                careerText.includes("software") ||
                careerText.includes("python") ||
                careerText.includes("java") ||
                careerText.includes("full stack") ||
                careerText.includes("frontend") ||
                careerText.includes("backend") ||
                careerText.includes("data") ||
                careerText.includes("ai") ||
                careerText.includes("cloud") ||
                careerText.includes("devops") ||
                careerText.includes("security")
            ) {

                branchBonus = 5;
            }
        }

        if (
            branchText.includes("electronics") ||
            branchText.includes("ece") ||
            branchText.includes("eee")
        ) {

            if (
                careerText.includes("embedded") ||
                careerText.includes("iot") ||
                careerText.includes("vlsi") ||
                careerText.includes("network")
            ) {

                branchBonus = 5;
            }
        }

        // ----------------------------------------------------
        // FINAL PERCENTAGE
        // ----------------------------------------------------

        const finalPercentage =
            Math.min(
                100,
                skillPercentage + branchBonus
            );

        let matchLevel;

        if (finalPercentage >= 80) {

            matchLevel = "Excellent Match";

        } else if (finalPercentage >= 60) {

            matchLevel = "Strong Match";

        } else if (finalPercentage >= 40) {

            matchLevel = "Good Match";

        } else if (finalPercentage >= 20) {

            matchLevel = "Partial Match";

        } else {

            matchLevel = "Low Match";
        }

        results.push({

            career,

            matchPercentage:
                finalPercentage,

            matchLevel,

            matchedSkills,

            missingSkills,

            totalRequiredSkills:
                normalizedRequired.length,

            matchedSkillCount:
                matchedSkills.length
        });
    }

    // Highest percentage first

    results.sort(
        (a, b) =>
            b.matchPercentage -
            a.matchPercentage
    );

    return results;
}
// ============================================================
// CAREER SKILL GAP
// Imported from ./skillGapEngine (normalized matching + detailed gap).
// ============================================================


// ============================================================
// RESUME ANALYSIS PROMPT
// ============================================================

function buildResumeAnalysisPrompt(
    resumeText,
    detectedEducation,
    targetCareer
) {

    return `
You are Career Bridge AI, an intelligent career assistant for college students.

Analyze the following student's resume carefully.

IMPORTANT RULES:

1. Do not invent skills.
2. Do not invent projects.
3. Do not invent companies.
4. Do not invent certifications.
5. Only extract information that is supported by the resume.
6. If something is missing, return an empty array or empty string.
7. Identify the student's degree and branch.
8. Identify technical and non-technical skills.
9. Identify projects.
10. Identify certifications.
11. Identify experience.
12. Recommend suitable careers based on the student's actual profile.
13. Calculate career suitability logically.
14. Return ONLY valid JSON.
15. Do not use markdown.
16. Do not add explanations outside JSON.
17. Recommend learning skills based on the student's detected degree,
    branch, current skills, and selected target career.

18. For CSE or IT students, prioritize software development,
    programming, DSA, databases, web development, and relevant tools
    unless the resume or selected career clearly indicates another domain.

19. Do not recommend Embedded Systems, Microcontrollers, VLSI,
    or other electronics-specific skills to CSE/IT students unless
    their target career or resume clearly supports that direction.

20. For ECE/EEE students, consider electronics, embedded systems,
    IoT, and related skills when relevant to their target career.

21. Do not recommend a skill merely because it appears in a generic
    career list. Every recommendation must be relevant to this student.

22. If the target career is automatically determined, first identify
    the most suitable career from the student's existing skills and
    education, then recommend skills for that career.

Detected education from local analysis:

Degree:
${detectedEducation.degree || "Not detected"}

Branch:
${detectedEducation.branch || "Not detected"}

Student selected target career:
${targetCareer || "Not selected"}

Return exactly this JSON structure:

{
    "degree": "",
    "branch": "",
    "specialization": "",
    "currentSkills": [],
    "experience": [],
    "projects": [],
    "education": [],
    "certifications": [],
    "strengths": [],
    "skillsToLearn": [],
    "careerMatches": [],
    "careerAdvice": ""
}

Resume:

${resumeText}
`;
}


// ============================================================
// RESUME ANALYSIS VALIDATION
// ============================================================

function validateResumeProfile(profile) {

    if (!profile || typeof profile !== "object") {

        return createDefaultResumeProfile();
    }

    const normalized =
        normalizeResumeProfile(profile);

    if (
        normalized.degree === "" &&
        normalized.branch === "" &&
        normalized.currentSkills.length === 0 &&
        normalized.projects.length === 0
    ) {

        console.log(
            "Warning: Resume analysis returned very little information."
        );
    }

    return normalized;
}


// ============================================================
// ERROR HANDLER HELPER
// ============================================================

function sendServerError(
    res,
    error,
    message = "Something went wrong."
) {

    console.error(
        message,
        error
    );

    return res.status(500).json({

        success: false,

        message,

        error:
            error?.message ||
            "Unknown server error."
    });
}


// ============================================================
// AI RESUME ANALYZER API
// ============================================================

app.post(
    "/api/analyze-resume",
    upload.single("resume"),
    async (req, res) => {

        try {

            // ------------------------------------------------
            // ------------------------------------------------
            // CHECK FILE + TARGET CAREER
            // ------------------------------------------------

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please upload a PDF or DOCX resume."
                });
            }

            const targetCareer = req.body.targetCareer || "";

            // ------------------------------------------------
            // VERIFY THE REAL FILE CONTENT (PDF signature / DOCX structure)
            // ------------------------------------------------

            const contentCheck = validateFileContent(
                path.extname(req.file.originalname || ""),
                req.file.buffer
            );

            if (!contentCheck.ok) {
                return res.status(contentCheck.status).json({
                    success: false,
                    message: contentCheck.message
                });
            }

            // ------------------------------------------------
            // EXTRACT TEXT FROM PDF, DOCX OR IMAGE (OCR)
            // ------------------------------------------------

            console.log(
                "Reading uploaded resume:",
                req.file.originalname
            );

            let resumeText = "";

            try {
                try {
    const vision = await require("./lib/resumeVision").analyzeResumeVision(req.file);
    if (typeof vision?.resumeText === "string" && vision.resumeText.trim().length >= 50) {
        resumeText = cleanResumeText(vision.resumeText);
        req.resumeVision = vision;
        console.log("Resume Vision extraction successful");
    }
} catch (visionError) {
    console.warn("Resume Vision fallback active:", visionError.message);
}
if (!resumeText) resumeText = await extractResumeText(req.file);
            } catch (error) {
                console.error("Resume text extraction failed:", error);

                return res.status(422).json({
                    success: false,
                    message: "Could not read this document. Please upload a valid PDF or DOCX resume."
                });
            }

            if (!resumeText || resumeText.length < 30) {
                return res.status(422).json({
                    success: false,
                    message: "No readable text was found. This may be a scanned or image-only file. Please upload a PDF or DOCX resume that contains selectable text."
                });
            }

            // ------------------------------------------------
            // VERIFY THAT THE TEXT LOOKS LIKE A RESUME
            // ------------------------------------------------

            const resumeCheck = validateResumeText(resumeText);

            if (!resumeCheck.ok) {
                console.warn(
                    "Upload rejected, not a resume:",
                    resumeCheck.reason
                );

                return res.status(422).json({
                    success: false,
                    message: NOT_A_RESUME_MESSAGE
                });
            }

            console.log(
                "Resume text extracted successfully. Characters:",
                resumeText.length
            );


            // LOCAL EDUCATION DETECTION
            // ------------------------------------------------

            const detectedEducation =
                detectEducation(
                    resumeText
                );

            console.log(
                "Detected degree:",
                detectedEducation.degree
            );

            console.log(
                "Detected branch:",
                detectedEducation.branch
            );


            // ------------------------------------------------
            // LOCAL SKILL EXTRACTION
            // ------------------------------------------------

            const locallyDetectedSkills =
                extractSkills(
                    resumeText
                );

            console.log(
                "Locally detected skills:",
                locallyDetectedSkills
            );


            // ------------------------------------------------
            // BUILD GEMINI PROMPT
            // ------------------------------------------------

            const prompt =
                buildResumeAnalysisPrompt(
                    resumeText,
                    detectedEducation,
                    targetCareer
                );


            // ------------------------------------------------
            // CALL GEMINI (with deterministic fallback if AI unavailable)
            // ------------------------------------------------

            let aiData = {};
            try {
                console.log("Sending resume to Gemini AI...");
                const aiResponse = await askLocalAI(prompt);
                console.log("Gemini response received.");
                aiData = parseAIJson(aiResponse);
            } catch (aiErr) {
                console.warn("Gemini resume extraction fallback active:", aiErr.message);
                aiData = {
                    degree: detectedEducation.degree,
                    branch: detectedEducation.branch,
                    currentSkills: locallyDetectedSkills,
                    careerAdvice: "Build projects using your core skills and address any gaps shown below."
                };
            }

            let profile = validateResumeProfile(aiData);


            // ------------------------------------------------
            // FALLBACK DEGREE
            // ------------------------------------------------

            if (!profile.degree) {

                profile.degree =
                    detectedEducation.degree;
            }


            // ------------------------------------------------
            // FALLBACK BRANCH
            // ------------------------------------------------

            if (!profile.branch) {

                profile.branch =
                    detectedEducation.branch;
            }


            // ------------------------------------------------
            // FALLBACK SKILLS
            // ------------------------------------------------

            if (
                profile.currentSkills.length === 0 &&
                locallyDetectedSkills.length > 0
            ) {

                profile.currentSkills =
                    locallyDetectedSkills;
            }


            // ------------------------------------------------
            // CAREER MATCHES
            // ------------------------------------------------

            if (
                !Array.isArray(
                    profile.careerMatches
                ) ||
                profile.careerMatches.length === 0
            ) {

                const careerMatches =
                    calculateCareerMatches(
                        profile.currentSkills
                    );

                profile.careerMatches =
                    careerMatches.map(item => ({

                        career:
                            item.career,

                        matchPercentage:
                            item.matchPercentage,

                        matchedSkills:
                            item.matchedSkills,

                        missingSkills:
                            item.missingSkills
                    }));
            }


            // ------------------------------------------------
            // TARGET CAREER SKILL GAP
            // ------------------------------------------------

            if (targetCareer) {

                const resolvedTarget = resolveTargetCareer(targetCareer, profile);
                const effectiveCareer = resolvedTarget.career || targetCareer;

                const targetGap =
                    calculateSkillGap(
                        profile.currentSkills,
                        effectiveCareer,
                        profile
                    );

                profile.targetCareer =
                    targetCareer === "Auto Recommend"
                        ? (resolvedTarget.career || "Auto Recommend")
                        : targetCareer;

                profile.resolvedTargetCareer = effectiveCareer;

                profile.targetCareerMatch =
                    targetGap.matchPercentage;

                profile.targetCareerMissingSkills =
                    targetGap.missingSkills;

                profile.targetCareerMatchedSkills =
                    targetGap.matchedSkills;
            }


            // ------------------------------------------------
            // ADD RESUME METADATA
            // ------------------------------------------------

            profile.resumeFileName = req.file.originalname;
            profile.resumeSize = req.file.size;
            profile.analyzedAt = new Date().toISOString();

            const ext = path.extname(req.file.originalname || "").replace(".", "") || "pdf";
            const atsSummary = analyzeResumeATS({
                resumeText,
                fileFormat: ext,
                targetCareer: profile.targetCareer || targetCareer,
                profile
            });
            profile.atsScore = atsSummary.atsScore;
            profile.atsSummary = atsSummary;
if (req.resumeVision) {
    const v = req.resumeVision;
    profile.visualAnalysis = {
        photoPresent: v.photoPresent === true,
        photoAnalysis: String(v.photoAnalysis || "").slice(0,2000),
        layoutAnalysis: String(v.layoutAnalysis || "").slice(0,2000),
        readabilityAnalysis: String(v.readabilityAnalysis || "").slice(0,2000),
        atsVisualFeedback: String(v.atsVisualFeedback || "").slice(0,2000),
        visualSuggestions: Array.isArray(v.visualSuggestions) ? v.visualSuggestions.slice(0,10).map(x => String(x).slice(0,500)) : []
    };
} else {
    profile.visualAnalysis = null;
}

            // Persist user-scoped resume profile (Firestore + local fallback store)
            const ownerId = req.user?.id || "guest";
            await store.setDoc("resumeProfiles", ownerId, {
                ...profile,
                userId: ownerId,
                resumeText: resumeText.slice(0, 12000)
            });

            // Optional Firebase Cloud Storage binary archive when bucket is configured
            if (firebaseReady && firebaseDb && firebaseBucket) {
                try {
                    const safeFileName = String(req.file.originalname || "resume")
                        .replace(/[^a-zA-Z0-9._-]/g, "_");
                    const storagePath = `resumes/${Date.now()}-${safeFileName}`;
                    const file = firebaseBucket.file(storagePath);

                    await file.save(req.file.buffer, {
                        resumable: false,
                        metadata: {
                            contentType: req.file.mimetype || "application/octet-stream",
                            metadata: { originalFileName: req.file.originalname || "resume" }
                        }
                    });
                    profile.resumeStoragePath = storagePath;
                } catch (cloudError) {
                    console.error("Firebase Storage save failed:", cloudError.message);
                }
            }


            // ------------------------------------------------
            // FINAL RESPONSE
            // ------------------------------------------------

            console.log(
                "Resume analysis completed successfully."
            );

            let resumePhoto = null;
try {
    if (req.resumeVision) {
        resumePhoto = await require("./lib/resumePhoto").extractResumePhoto(req.file, req.resumeVision);
    }
} catch (photoError) {
    console.warn("Resume photo extraction unavailable");
}
res.setHeader("Cache-Control", "no-store");
return res.json({

                success: true,

                message:
                    "Resume analyzed successfully.",

                resumePhoto: resumePhoto,
                data: profile
            });


        } catch (error) {

            console.error(
                "Resume analysis error:",
                error
            );

            return sendServerError(
                res,
                error,
                "Resume analysis failed."
            );
        }
    }
);

// ============================================================
// SKILL GAP API
// ============================================================

app.post(
    "/api/skill-gap",
    async (req, res) => {

        try {

            const rawBody = req.body;
            if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
                return res.status(400).json({
                    success: false,
                    code: "INVALID_REQUEST_BODY",
                    message: "Invalid request payload. Expected a JSON object with profile and targetCareer."
                });
            }

            const profile = rawBody.profile && typeof rawBody.profile === "object" && !Array.isArray(rawBody.profile)
                ? rawBody.profile
                : {};

            const requestedCareer = String(
                rawBody.targetCareer ||
                profile.targetCareer ||
                ""
            ).trim();

            if (!requestedCareer) {
                return res.status(400).json({
                    success: false,
                    code: "MISSING_TARGET_CAREER",
                    message: "Target career is required. Please select a career role to analyze.",
                    supportedCareers: Object.keys(careers)
                });
            }

            const resolved = resolveTargetCareer(requestedCareer, profile);

            if (!resolved.matched) {
                return res.status(400).json({
                    success: false,
                    code: "UNSUPPORTED_CAREER",
                    message: `Target career "${requestedCareer}" is not in the supported career catalog. Please choose a supported career role.`,
                    receivedCareer: requestedCareer,
                    supportedCareers: Object.keys(careers)
                });
            }

            // Calculate deterministic, evidence-based skill gap first
            const deterministicGap = calculateDetailedSkillGap(profile, resolved.career);

            // Build structured AI prompt grounded in deterministic gap facts
            const prompt = buildSkillGapReportPrompt(profile, deterministicGap);
            const aiInvoker = app.locals.askAI || askLocalAI;

            let aiResponseText;
            try {
                aiResponseText = await aiInvoker(prompt, {
                    timeoutMs: 45000,
                    thinkingLevel: "minimal",
                    responseSchema: SKILL_GAP_REPORT_SCHEMA
                });
            } catch (aiError) {
                const status = aiError.statusCode || (aiError.code === "AI_TIMEOUT" ? 504 : 502);
                console.error("Skill gap AI request failed:", aiError.code || aiError.message);
                return res.status(status).json({
                    success: false,
                    code: aiError.code || "AI_REQUEST_FAILED",
                    retryable: true,
                    message: aiError.message || "AI skill gap analysis failed. Please try again.",
                    targetCareer: deterministicGap.targetCareer
                });
            }

            let aiData;
            try {
                aiData = parseAIJson(aiResponseText);
            } catch (parseError) {
                console.error("Skill gap AI JSON parse failed:", parseError.message);
                return res.status(502).json({
                    success: false,
                    code: "INVALID_AI_JSON",
                    retryable: true,
                    message: "The AI service returned an unreadable response format. Please retry the analysis.",
                    targetCareer: deterministicGap.targetCareer
                });
            }

            let finalResult;
            try {
                finalResult = validateAndAssembleReport(aiData, deterministicGap, profile);
            } catch (validationError) {
                console.error("Skill gap AI validation failed:", validationError.message);
                return res.status(502).json({
                    success: false,
                    code: "INCOMPLETE_AI_REPORT",
                    retryable: true,
                    message: `The AI generated an incomplete skill gap report (${validationError.message}). Please retry.`,
                    targetCareer: deterministicGap.targetCareer
                });
            }

            return res.json({
                success: true,
                message: "Skill gap report generated successfully.",
                data: finalResult
            });

        } catch (error) {

            return sendServerError(
                res,
                error,
                "Skill gap analysis failed."
            );
        }
    }
);

// ============================================================
// CODING PRACTICE PLATFORM API (Multi-Language + SQL + Progress)
// ============================================================

app.get("/api/coding/problems", (req, res) => {
    const all = codingService.loadProblems();
    const q = String(req.query.search || "").trim().toLowerCase();
    const topic = String(req.query.topic || "").trim();
    const category = String(req.query.category || "").trim();
    const difficulty = String(req.query.difficulty || "").trim();
    const company = String(req.query.company || "").trim();

    const filtered = all.filter((p) => {
        if (topic && p.topic !== topic) return false;
        if (category && p.category !== category) return false;
        if (difficulty && p.difficulty !== difficulty) return false;
        if (company && !(p.companies || []).includes(company)) return false;
        if (q) {
            const hay = `${p.title} ${p.topic} ${p.category} ${(p.companies || []).join(" ")} ${p.description}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    const topicsList = [...new Set(all.map((p) => p.topic))].sort();
    const categoriesList = [...new Set(all.map((p) => p.category))];
    const companiesList = [...new Set(all.flatMap((p) => p.companies || []))].sort();

    return res.json({
        success: true,
        problems: filtered.map(codingService.toPublicProblem),
        totalCount: all.length,
        facets: { topics: topicsList, categories: categoriesList, companies: companiesList }
    });
});

app.get("/api/coding/problems/:id", (req, res) => {
    const problem = codingService.getProblemById(req.params.id);
    if (!problem) {
        return res.status(404).json({ success: false, message: "Problem not found." });
    }
    return res.json({ success: true, problem: codingService.toPublicProblem(problem) });
});

app.get("/api/coding/daily", (req, res) => {
    return res.json({ success: true, ...codingService.getDailyChallenge() });
});

app.post("/api/coding/run", codeLimiter, async (req, res) => {
    try {
        const { code, language, mode, problemId, input, testCases } = req.body || {};

        if (typeof code !== "string" || !code.trim()) {
            return res.status(400).json({ success: false, message: "Please write your code first." });
        }
        if (code.length > 25000) {
            return res.status(413).json({ success: false, message: "Code exceeds 25,000 character limit." });
        }
        if (!SUPPORTED_LANGUAGES.includes(language)) {
            return res.status(400).json({
                success: false,
                message: `Unsupported language. Choose from: ${SUPPORTED_LANGUAGES.join(", ")}.`
            });
        }

        const runMode = mode === "submit" ? "submit" : "run";
        const problem = problemId ? codingService.getProblemById(problemId) : null;
        if (problemId && !problem) {
            return res.status(404).json({ success: false, message: "Problem not found." });
        }

        let cases = [];
        if (problem) {
            if (runMode === "submit") {
                cases = problem.cases || [];
            } else {
                const sample = problem.cases?.[0] || {};
                cases = [{
                    input: input !== undefined ? String(input) : String(sample.input || ""),
                    setupSql: sample.setupSql || "",
                    expectedOutput: sample.expectedOutput || ""
                }];
            }
        } else {
            cases = Array.isArray(testCases) && testCases.length
                ? testCases.slice(0, 5)
                : [{ input: String(input || ""), expectedOutput: "" }];
        }

        const isDefaultSampleRun = Boolean(
            problem &&
            runMode === "run" &&
            cases[0]?.expectedOutput &&
            (input === undefined || String(input).trim() === String(problem.cases?.[0]?.input || "").trim())
        );

        const results = [];
        for (let i = 0; i < cases.length; i++) {
            const t = cases[i] || {};
            const exec = await executeCode({
                language,
                code,
                stdin: String(t.input ?? ""),
                setupSql: String(t.setupSql ?? problem?.sqlSchema ?? "")
            });

            const actualNorm = normalizeOutput(exec.stdout);
            const expectedNorm = normalizeOutput(t.expectedOutput);
            const compiledAndRan = exec.statusId === 3;
            const passed = runMode === "submit" || isDefaultSampleRun
                ? compiledAndRan && actualNorm === expectedNorm
                : compiledAndRan;

            const hidden = Boolean(problem && runMode === "submit" && i >= 2);
            let statusText = exec.statusDescription || "Unknown";
            if (compiledAndRan && (runMode === "submit" || isDefaultSampleRun)) {
                statusText = passed ? (runMode === "submit" ? "Accepted" : "Sample Passed") : "Wrong Answer";
            } else if (compiledAndRan && runMode === "run") {
                statusText = "Executed";
            }

            results.push({
                testCase: i + 1,
                passed,
                status: statusText,
                hidden,
                engine: exec.engine,
                ...(hidden ? {} : {
                    output: actualNorm || String(exec.stdout || "").trim(),
                    expectedOutput: t.expectedOutput !== undefined ? String(t.expectedOutput).trim() : "",
                    compileOutput: exec.compileOutput || "",
                    stderr: exec.stderr || "",
                    columns: exec.columns,
                    rows: exec.rows
                }),
                time: exec.time || null,
                memory: exec.memory || null
            });

            // Stop on compilation error or runtime error
            if (!compiledAndRan) break;
        }

        const passedCount = results.filter((r) => r.passed).length;
        const allPassed = results.length === cases.length && results.every((r) => r.passed);
        const verdict = runMode === "submit"
            ? (allPassed ? "Accepted" : (results[results.length - 1]?.status || "Not Accepted"))
            : (isDefaultSampleRun
                ? (allPassed ? "Sample Passed" : (results[0]?.status || "Wrong Answer"))
                : (results[0]?.passed ? "Executed" : (results[0]?.status || "Error")));

        if (runMode === "submit" && problem) {
            const last = results[results.length - 1] || {};
            await codingService.recordSubmission({
                userId: req.user?.id || "guest",
                problemId: problem.id,
                language,
                code,
                verdict,
                passedCount,
                totalCases: cases.length,
                time: last.time,
                memory: last.memory
            });
        }

        return res.json({
            success: true,
            mode: runMode,
            verdict,
            results,
            passedCount,
            totalCases: cases.length,
            allPassed
        });
    } catch (error) {
        console.error("Coding execution error:", error);
        return res.status(502).json({
            success: false,
            message: error.message || "Code execution failed."
        });
    }
});

app.post("/api/coding/sql-studio", codeLimiter, async (req, res) => {
    try {
        const { schemaSql = "", query = "" } = req.body || {};
        if (typeof query !== "string" || !query.trim()) {
            return res.status(400).json({ success: false, message: "Please enter a SQL query." });
        }
        const exec = await executeSql(query, schemaSql);
        if (exec.statusId !== 3) {
            return res.status(400).json({
                success: false,
                message: exec.stderr || exec.compileOutput || "SQL query failed."
            });
        }
        return res.json({
            success: true,
            columns: exec.columns || [],
            rows: exec.rows || [],
            text: exec.stdout,
            time: exec.time
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message || "SQL Studio error." });
    }
});

app.get("/api/coding/progress", async (req, res) => {
    try {
        const progress = await codingService.getUserCodingProgress(req.user?.id || "guest");
        return res.json({ success: true, data: progress });
    } catch (error) {
        return sendServerError(res, error, "Failed to load coding progress.");
    }
});

app.post("/api/coding/bookmark", async (req, res) => {
    try {
        const problemId = String(req.body?.problemId || "").trim();
        if (!codingService.getProblemById(problemId)) {
            return res.status(404).json({ success: false, message: "Problem not found." });
        }
        const data = await codingService.toggleBookmark(req.user?.id || "guest", problemId);
        return res.json({ success: true, data });
    } catch (error) {
        return sendServerError(res, error, "Failed to update bookmark.");
    }
});

app.get("/api/coding/submissions", async (req, res) => {
    try {
        const problemId = String(req.query.problemId || "").trim();
        const submissions = await codingService.getUserSubmissions(req.user?.id || "guest", problemId);
        return res.json({ success: true, submissions });
    } catch (error) {
        return sendServerError(res, error, "Failed to load submissions.");
    }
});

app.get("/api/coding/external-profiles", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const saved = (await store.getDoc("externalCodingProfiles", uid)) || { profiles: {} };
        return res.json({ success: true, profiles: saved.profiles || {} });
    } catch (error) {
        return sendServerError(res, error, "Failed to load external coding profiles.");
    }
});

app.post("/api/coding/external-profiles", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const input = req.body?.profiles || req.body || {};
        const profiles = {};

        if (input.leetcode !== undefined) {
            const lc = await codingService.fetchLeetCodePublicStats(input.leetcode);
            if (lc) profiles.leetcode = lc;
        }
        if (input.github !== undefined) {
            const gh = await codingService.fetchGitHubPublicStats(input.github);
            if (gh) profiles.github = gh;
        }
        for (const plat of ["codechef", "geeksforgeeks", "hackerrank", "hackerearth"]) {
            const entry = input[plat];
            if (entry && (typeof entry === "string" ? entry.trim() : entry.username)) {
                const username = typeof entry === "string" ? entry : entry.username;
                const manualSolved = typeof entry === "object" ? entry.manualSolved : undefined;
                const manualRating = typeof entry === "object" ? entry.manualRating : undefined;
                profiles[plat] = codingService.buildDirectProfileInfo(plat, username, manualSolved, manualRating);
            }
        }

        const existing = (await store.getDoc("externalCodingProfiles", uid)) || { profiles: {} };
        const merged = { ...(existing.profiles || {}), ...profiles };
        // Allow explicit clearing when empty string passed
        for (const k of ["leetcode", "github", "codechef", "geeksforgeeks", "hackerrank", "hackerearth"]) {
            if (input[k] === "" || (input[k] && typeof input[k] === "object" && input[k].username === "")) {
                delete merged[k];
            }
        }

        await store.setDoc("externalCodingProfiles", uid, { userId: uid, profiles: merged });
        return res.json({ success: true, profiles: merged });
    } catch (error) {
        return sendServerError(res, error, "Failed to update external coding profiles.");
    }
});

// ============================================================
// RESUME INTELLIGENCE APIs (ATS + JD MATCHER + TRUTH CHECKER)
// ============================================================

app.get("/api/resume/latest", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const saved = await store.getDoc("resumeProfiles", uid);
        return res.json({ success: true, data: saved || null });
    } catch (error) {
        return sendServerError(res, error, "Failed to load saved resume.");
    }
});

app.post(
    "/api/resume/ats",
    aiLimiter,
    upload.fields([{ name: "resume", maxCount: 1 }, { name: "jdFile", maxCount: 1 }]),
    async (req, res) => {
        try {
            const uid = req.user?.id || "guest";
            let resumeText = String(req.body?.resumeText || "").trim();
            let fileFormat = "profile";
            let profile = {};

            if (req.body?.profile) {
                try {
                    profile = typeof req.body.profile === "string" ? JSON.parse(req.body.profile) : req.body.profile;
                } catch {
                    profile = {};
                }
            }

            const resumeFile = req.files?.resume?.[0];
            if (resumeFile) {
                const ext = path.extname(resumeFile.originalname || "").toLowerCase();
                const check = validateFileContent(ext, resumeFile.buffer);
                if (!check.ok) {
                    return res.status(check.status).json({ success: false, message: check.message });
                }
                resumeText = await extractResumeText(resumeFile);
                fileFormat = ext.replace(".", "");
                const resumeCheck = validateResumeText(resumeText);
                if (!resumeCheck.ok) {
                    return res.status(422).json({ success: false, message: NOT_A_RESUME_MESSAGE });
                }
                if (!profile.currentSkills || !profile.currentSkills.length) {
                    profile.currentSkills = extractSkills(resumeText);
                }
            } else if (!resumeText) {
                const saved = await store.getDoc("resumeProfiles", uid);
                if (saved) {
                    resumeText = saved.resumeText || "";
                    profile = { ...saved, ...profile };
                    fileFormat = (saved.resumeFileName || "").toLowerCase().endsWith(".docx") ? "docx" : "pdf";
                }
            }

            if (!resumeText && (!profile.currentSkills || !profile.currentSkills.length)) {
                return res.status(400).json({
                    success: false,
                    message: "Upload a PDF/DOCX resume or analyze a resume first."
                });
            }

            let jobDescription = String(req.body?.jobDescription || "").trim();
            const jdFile = req.files?.jdFile?.[0];
            if (jdFile && !jobDescription) {
                const jdExt = path.extname(jdFile.originalname || "").toLowerCase();
                if (jdExt === ".pdf" || jdExt === ".docx") {
                    jobDescription = await extractResumeText(jdFile);
                }
            }

            const targetCareer = String(req.body?.targetCareer || profile.targetCareer || "").trim();
            const baseReport = analyzeResumeATS({
                resumeText: resumeText || JSON.stringify(profile),
                fileFormat,
                jobDescription,
                targetCareer,
                profile
            });

            const fullReport = await enhanceATSWithAI(baseReport, resumeText || JSON.stringify(profile), jobDescription);
            await store.setDoc("resumeProfiles", uid, { userId: uid, atsReport: fullReport, atsScore: fullReport.atsScore });

            return res.json({ success: true, data: fullReport });
        } catch (error) {
            return sendServerError(res, error, "ATS analysis failed.");
        }
    }
);

app.post("/api/resume/truth-check", aiLimiter, upload.single("resume"), async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        let profile = {};
        let resumeText = String(req.body?.resumeText || "").trim();

        if (req.body?.profile) {
            try {
                profile = typeof req.body.profile === "string" ? JSON.parse(req.body.profile) : req.body.profile;
            } catch {
                profile = {};
            }
        }

        if (req.file) {
            const ext = path.extname(req.file.originalname || "").toLowerCase();
            const check = validateFileContent(ext, req.file.buffer);
            if (!check.ok) {
                return res.status(check.status).json({ success: false, message: check.message });
            }
            resumeText = await extractResumeText(req.file);
            const resumeCheck = validateResumeText(resumeText);
            if (!resumeCheck.ok) {
                return res.status(422).json({ success: false, message: NOT_A_RESUME_MESSAGE });
            }
            const detected = detectEducation(resumeText);
            const skills = extractSkills(resumeText);
            profile = {
                ...profile,
                degree: profile.degree || detected.degree,
                branch: profile.branch || detected.branch,
                currentSkills: profile.currentSkills?.length ? profile.currentSkills : skills
            };
        } else {
            const saved = await store.getDoc("resumeProfiles", uid);
            if (saved) {
                profile = { ...saved, ...profile };
                resumeText = resumeText || saved.resumeText || "";
            }
        }

        if (!resumeText && !(profile.currentSkills?.length || profile.projects?.length || profile.experience?.length)) {
            return res.status(400).json({
                success: false,
                message: "Upload a resume or analyze one first to run the Truth Checker."
            });
        }

        const report = await analyzeResumeTruth({ profile, resumeText });
        await store.setDoc("resumeProfiles", uid, { userId: uid, truthReport: report });
        return res.json({ success: true, data: report });
    } catch (error) {
        return sendServerError(res, error, "Resume Truth Checker failed.");
    }
});

// ============================================================
// CAREER INTELLIGENCE: SIMULATIONS, SHORTLIST GAP, NEXT SKILLS
// ============================================================

app.get("/api/simulations", async (req, res) => {
    const uid = req.user?.id || "guest";
    const history = await store.listByUser("simulationSubmissions", uid, 50);
    return res.json({ success: true, simulations: CAREER_SIMULATIONS, history });
});

app.post("/api/simulations/evaluate", aiLimiter, async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const { simulationId, submission } = req.body || {};
        const evaluation = await evaluateSimulationSubmission(simulationId, submission);
        const sim = CAREER_SIMULATIONS.find((s) => s.id === simulationId);
        const saved = await store.addDoc("simulationSubmissions", {
            userId: uid,
            simulationId,
            role: sim?.role || "",
            title: sim?.title || "",
            submission: String(submission || "").slice(0, 8000),
            score: evaluation.score,
            verdict: evaluation.verdict,
            evaluation
        });
        return res.json({ success: true, data: evaluation, record: saved });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message || "Simulation evaluation failed." });
    }
});

app.post("/api/shortlist-analysis", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const body = req.body || {};
        const savedResume = await store.getDoc("resumeProfiles", uid);
        const profile = body.profile && Object.keys(body.profile).length ? body.profile : (savedResume || {});
        const codingProgress = await codingService.getUserCodingProgress(uid);
        const result = await analyzeShortlistingGaps({
            profile,
            resumeText: body.resumeText || savedResume?.resumeText || "",
            targetCareer: body.targetCareer || profile.targetCareer || "",
            jobDescription: body.jobDescription || "",
            codingProgress
        });
        return res.json({ success: true, data: result });
    } catch (error) {
        return sendServerError(res, error, "Shortlist analysis failed.");
    }
});

app.post("/api/next-skills", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const body = req.body || {};
        const savedResume = await store.getDoc("resumeProfiles", uid);
        const profile = body.profile && Object.keys(body.profile).length ? body.profile : (savedResume || {});
        const codingProgress = await codingService.getUserCodingProgress(uid);
        const roadmapDoc = await store.getDoc("roadmapProgress", uid);
        const aptitudeHistory = await store.listByUser("aptitudeAttempts", uid, 20);

        const plan = buildWhatToLearnNext({
            profile,
            targetCareer: body.targetCareer || profile.targetCareer || "",
            codingProgress,
            completedSteps: roadmapDoc?.completedSteps || [],
            aptitudeHistory
        });
        return res.json({ success: true, data: plan });
    } catch (error) {
        return sendServerError(res, error, "Next skill planner failed.");
    }
});

app.post("/api/roadmap/progress", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const { stepId, completed } = req.body || {};
        if (!stepId) return res.status(400).json({ success: false, message: "stepId is required." });
        const existing = (await store.getDoc("roadmapProgress", uid)) || { userId: uid, completedSteps: [] };
        const set = new Set(existing.completedSteps || []);
        if (completed) set.add(stepId);
        else set.delete(stepId);
        await store.setDoc("roadmapProgress", uid, { userId: uid, completedSteps: [...set] });
        return res.json({ success: true, completedSteps: [...set] });
    } catch (error) {
        return sendServerError(res, error, "Failed to update learning progress.");
    }
});

// ============================================================
// INTERVIEW SIMULATOR, APTITUDE, COMPANY PREP, TRACKER, ASSISTANT
// ============================================================

app.post("/api/interview/evaluate", aiLimiter, async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const { question, answer, role, category } = req.body || {};
        if (!question) return res.status(400).json({ success: false, message: "Question is required." });
        const evaluation = await evaluateInterviewAnswer({ question, answer, role, category });
        await store.addDoc("interviewSessions", {
            userId: uid,
            role: role || "Software Developer",
            category: category || "Technical",
            question,
            answer: String(answer || "").slice(0, 3000),
            score: evaluation.score
        });
        return res.json({ success: true, data: evaluation });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message || "Evaluation failed." });
    }
});

app.get("/api/aptitude/questions", (req, res) => {
    const category = String(req.query.category || "").trim();
    const list = category ? APTITUDE_QUESTIONS.filter((q) => q.category === category) : APTITUDE_QUESTIONS;
    return res.json({
        success: true,
        categories: [...new Set(APTITUDE_QUESTIONS.map((q) => q.category))],
        questions: list.map(({ answerIndex, explanation, ...q }) => q)
    });
});

app.post("/api/aptitude/submit", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const answers = req.body?.answers || {};
        const ids = Object.keys(answers);
        const targetQuestions = ids.length
            ? APTITUDE_QUESTIONS.filter((q) => ids.includes(q.id))
            : APTITUDE_QUESTIONS;

        let correct = 0;
        const details = targetQuestions.map((q) => {
            const chosen = Number(answers[q.id]);
            const isCorrect = chosen === q.answerIndex;
            if (isCorrect) correct++;
            return {
                id: q.id,
                question: q.question,
                category: q.category,
                chosenIndex: Number.isNaN(chosen) ? -1 : chosen,
                correctIndex: q.answerIndex,
                isCorrect,
                explanation: q.explanation
            };
        });

        const total = targetQuestions.length || 1;
        const percentage = Math.round((correct / total) * 100);
        const attempt = await store.addDoc("aptitudeAttempts", {
            userId: uid,
            score: correct,
            total,
            percentage
        });
        return res.json({ success: true, data: { score: correct, total, percentage, details, attempt } });
    } catch (error) {
        return sendServerError(res, error, "Failed to grade aptitude assessment.");
    }
});

app.get("/api/aptitude/history", async (req, res) => {
    const uid = req.user?.id || "guest";
    const history = await store.listByUser("aptitudeAttempts", uid, 20);
    return res.json({ success: true, history });
});

app.get("/api/company-prep", (req, res) => {
    const allProblems = new Map(codingService.loadProblems().map((p) => [p.id, codingService.toPublicProblem(p)]));
    const tracks = COMPANY_PREP_TRACKS.map((t) => ({
        ...t,
        problems: t.recommendedProblems.map((id) => allProblems.get(id)).filter(Boolean)
    }));
    return res.json({ success: true, tracks });
});

app.get("/api/applications", async (req, res) => {
    const uid = req.user?.id || "guest";
    const applications = await store.listByUser("jobApplications", uid, 100);
    return res.json({ success: true, applications });
});

app.post("/api/applications", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const { company, role, status = "Saved", link = "", notes = "", appliedDate = "" } = req.body || {};
        if (!company || !role) {
            return res.status(400).json({ success: false, message: "Company and role are required." });
        }
        const appItem = await store.addDoc("jobApplications", {
            userId: uid,
            company: String(company).trim(),
            role: String(role).trim(),
            status: String(status),
            link: String(link).trim(),
            notes: String(notes).trim(),
            appliedDate: appliedDate || new Date().toISOString().slice(0, 10)
        });
        return res.status(201).json({ success: true, application: appItem });
    } catch (error) {
        return sendServerError(res, error, "Failed to save application.");
    }
});

app.put("/api/applications/:id", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const existing = await store.getDoc("jobApplications", req.params.id);
        if (!existing || existing.userId !== uid) {
            return res.status(404).json({ success: false, message: "Application not found." });
        }
        const updated = await store.setDoc("jobApplications", req.params.id, {
            ...req.body,
            userId: uid
        });
        return res.json({ success: true, application: updated });
    } catch (error) {
        return sendServerError(res, error, "Failed to update application.");
    }
});

app.delete("/api/applications/:id", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const existing = await store.getDoc("jobApplications", req.params.id);
        if (!existing || existing.userId !== uid) {
            return res.status(404).json({ success: false, message: "Application not found." });
        }
        await store.deleteDoc("jobApplications", req.params.id);
        return res.json({ success: true });
    } catch (error) {
        return sendServerError(res, error, "Failed to delete application.");
    }
});

app.post("/api/assistant/chat", aiLimiter, async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const message = String(req.body?.message || "").trim();
        if (!message) return res.status(400).json({ success: false, message: "Message is required." });

        const [resume, coding, apps] = await Promise.all([
            store.getDoc("resumeProfiles", uid),
            codingService.getUserCodingProgress(uid),
            store.listByUser("jobApplications", uid, 20)
        ]);

        const prompt = `You are Career Bridge AI Career Assistant. Answer concisely, practically, and truthfully using ONLY the user's real platform context below. Do not invent resume experience, companies, or scores.
Return ONLY valid JSON: { "reply": "", "suggestedNextRoute": "" }
Suggested routes you can mention if helpful: feature.html?feature=resume, feature.html?feature=ats, feature.html?feature=truth, feature.html?feature=practice, feature.html?feature=simulation, feature.html?feature=nextskill, feature.html?feature=shortlist.

User Context:
- Target Career: ${resume?.targetCareer || "Not set"}
- Skills: ${JSON.stringify(resume?.currentSkills || [])}
- Projects count: ${(resume?.projects || []).length}
- ATS Score: ${resume?.atsScore ?? "Not run yet"}
- Coding Problems Solved: ${coding.solvedCount}/${coding.totalProblems} (Streak: ${coding.currentStreak} days)
- Tracked Applications: ${apps.length}

User Question: ${message.slice(0, 1500)}`;

        try {
            const raw = await askGemini(prompt, { timeoutMs: 22000, thinkingLevel: "low" });
            const ai = parseAIJson(raw);
            return res.json({ success: true, reply: ai.reply || raw, suggestedNextRoute: ai.suggestedNextRoute || "" });
        } catch {
            return res.json({
                success: true,
                reply: `Based on your current Career Bridge data (${coding.solvedCount} coding problems solved, ${(resume?.currentSkills || []).length} resume skills detected), focus next on ${resume ? "addressing your top skill gaps and practicing role simulations" : "uploading your resume so I can tailor guidance to your skills and target role"}.`,
                suggestedNextRoute: resume ? "feature.html?feature=nextskill" : "feature.html?feature=resume"
            });
        }
    } catch (error) {
        return sendServerError(res, error, "Assistant request failed.");
    }
});

// ============================================================
// UNIFIED CAREER DASHBOARD API (REAL USER DATA ONLY)
// ============================================================

app.get("/api/dashboard", async (req, res) => {
    try {
        const uid = req.user?.id || "guest";
        const [userDoc, resume, coding, roadmap, sims, interviews, aptitude, apps, extProfiles] = await Promise.all([
            req.user?.id ? store.getDoc("users", uid) : null,
            store.getDoc("resumeProfiles", uid),
            codingService.getUserCodingProgress(uid),
            store.getDoc("roadmapProgress", uid),
            store.listByUser("simulationSubmissions", uid, 20),
            store.listByUser("interviewSessions", uid, 20),
            store.listByUser("aptitudeAttempts", uid, 20),
            store.listByUser("jobApplications", uid, 50),
            store.getDoc("externalCodingProfiles", uid)
        ]);

        const nextPlan = resume
            ? buildWhatToLearnNext({
                profile: resume,
                targetCareer: resume.targetCareer || userDoc?.targetCareer || "",
                codingProgress: coding,
                completedSteps: roadmap?.completedSteps || [],
                aptitudeHistory: aptitude
            })
            : null;

        const hasResume = Boolean(resume && (resume.currentSkills?.length || resume.projects?.length || resume.degree));
        const resumeCompleteness = hasResume
            ? Math.round(
                (([
                    resume.currentSkills?.length > 0,
                    resume.projects?.length > 0,
                    resume.experience?.length > 0,
                    Boolean(resume.degree || resume.education?.length),
                    resume.certifications?.length > 0
                ].filter(Boolean).length) / 5) * 100
            )
            : null;

        const atsScore = typeof resume?.atsScore === "number" ? resume.atsScore : null;
        const truthScore = typeof resume?.truthReport?.credibilityScore === "number" ? resume.truthReport.credibilityScore : null;
        const avgSimScore = sims.length ? Math.round(sims.reduce((a, b) => a + Number(b.score || 0), 0) / sims.length) : null;
        const latestAptitude = aptitude.length ? aptitude[0].percentage : null;

        // Compute overall readiness ONLY from real components that actually exist
        const readinessSignals = [];
        if (nextPlan && typeof nextPlan.currentReadiness === "number") readinessSignals.push(nextPlan.currentReadiness);
        if (atsScore !== null) readinessSignals.push(atsScore);
        if (coding.solvedCount > 0) readinessSignals.push(Math.min(100, Math.round((coding.solvedCount / 15) * 100)));
        if (avgSimScore !== null) readinessSignals.push(avgSimScore);
        if (latestAptitude !== null) readinessSignals.push(latestAptitude);

        const careerReadiness = readinessSignals.length
            ? Math.round(readinessSignals.reduce((a, b) => a + b, 0) / readinessSignals.length)
            : null;

        let recommendedNextAction = {
            title: "Upload and analyze your resume",
            reason: "Unlock personalized ATS scoring, Truth Checker, skill gaps, and your learning roadmap.",
            route: "feature.html?feature=resume"
        };
        if (hasResume && atsScore === null) {
            recommendedNextAction = {
                title: "Run ATS Friendliness & JD Match",
                reason: "Check your resume structure and keyword alignment against target roles.",
                route: "feature.html?feature=ats"
            };
        } else if (hasResume && truthScore === null) {
            recommendedNextAction = {
                title: "Review Resume Credibility (Truth Checker)",
                reason: "Identify unsupported skills or unclear claims and prepare defense answers.",
                route: "feature.html?feature=truth"
            };
        } else if (coding.solvedCount < 5) {
            recommendedNextAction = {
                title: "Solve today's Coding Challenge",
                reason: "Build problem-solving consistency and start your daily coding streak.",
                route: "feature.html?feature=practice"
            };
        } else if (sims.length === 0) {
            recommendedNextAction = {
                title: "Complete a Role-Based Career Simulation",
                reason: "Practice realistic engineering/analyst deliverables with rubric evaluation.",
                route: "feature.html?feature=simulation"
            };
        } else if (nextPlan && nextPlan.sequence.length > 0) {
            recommendedNextAction = {
                title: `Learn ${nextPlan.sequence[0].skill} next`,
                reason: nextPlan.sequence[0].whyItMatters,
                route: "feature.html?feature=nextskill"
            };
        }

        const recentActivity = [
            ...(sims.slice(0, 3).map((s) => ({ type: "Simulation", label: `${s.title} (${s.score}%)`, at: s.createdAt }))),
            ...(aptitude.slice(0, 3).map((a) => ({ type: "Aptitude", label: `Scored ${a.score}/${a.total} (${a.percentage}%)`, at: a.createdAt }))),
            ...(interviews.slice(0, 3).map((i) => ({ type: "Interview", label: `${i.category} practice (${i.score}%)`, at: i.createdAt }))),
            ...(coding.recentProblems.slice(0, 3).map((p) => ({ type: "Coding", label: `${p.title} (${p.solved ? "Solved" : "Attempted"})`, at: resume?.analyzedAt || new Date().toISOString() })))
        ].sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 8);

        return res.json({
            success: true,
            data: {
                authenticated: Boolean(req.user),
                user: userDoc ? {
                    id: userDoc.id,
                    name: userDoc.name,
                    email: userDoc.email,
                    college: userDoc.college || "",
                    branch: userDoc.branch || "",
                    graduationYear: userDoc.graduationYear || "",
                    targetCareer: userDoc.targetCareer || resume?.targetCareer || ""
                } : null,
                hasResume,
                careerReadiness,
                resumeHealth: resumeCompleteness,
                atsCompatibility: atsScore,
                truthCredibility: truthScore,
                targetCareer: resume?.targetCareer || userDoc?.targetCareer || "",
                skillsCount: (resume?.currentSkills || []).length,
                projectsCount: (resume?.projects || []).length,
                coding,
                roadmap: {
                    totalSteps: nextPlan?.sequence?.length || 0,
                    completedSteps: (roadmap?.completedSteps || []).length,
                    nextSkill: nextPlan?.sequence?.[0] || null
                },
                simulations: {
                    completedCount: sims.length,
                    averageScore: avgSimScore
                },
                interviewPrep: {
                    sessionsCount: interviews.length
                },
                aptitude: {
                    attemptsCount: aptitude.length,
                    latestScore: latestAptitude
                },
                applications: {
                    total: apps.length,
                    byStatus: apps.reduce((acc, a) => {
                        acc[a.status || "Saved"] = (acc[a.status || "Saved"] || 0) + 1;
                        return acc;
                    }, {})
                },
                externalProfiles: extProfiles?.profiles || {},
                dailyChallenge: codingService.getDailyChallenge(),
                recommendedNextAction,
                recentActivity
            }
        });
    } catch (error) {
        return sendServerError(res, error, "Failed to build dashboard.");
    }
});

// ============================================================
// USER PROFILE & SETTINGS APIs
// ============================================================

app.get("/api/profile", requireAuth, async (req, res) => {
    try {
        const userDoc = await store.getDoc("users", req.user.id);
        if (!userDoc) return res.status(404).json({ success: false, message: "User not found." });
        const { passwordHash, ...safeUser } = userDoc;
        return res.json({ success: true, user: safeUser });
    } catch (error) {
        return sendServerError(res, error, "Failed to load profile.");
    }
});

app.put("/api/profile", requireAuth, async (req, res) => {
    try {
        const userDoc = await store.getDoc("users", req.user.id);
        if (!userDoc) return res.status(404).json({ success: false, message: "User not found." });
        const allowed = {};
        if (typeof req.body?.name === "string" && req.body.name.trim().length >= 2) {
            allowed.name = req.body.name.trim().slice(0, 80);
        }
        for (const field of ["phone", "college", "branch", "graduationYear", "targetCareer"]) {
            if (req.body?.[field] !== undefined) {
                allowed[field] = String(req.body[field]).trim().slice(0, 120);
            }
        }
        if (req.body?.settings && typeof req.body.settings === "object") {
            allowed.settings = req.body.settings;
        }
        const updated = await store.setDoc("users", req.user.id, allowed, true);
        const { passwordHash, ...safeUser } = updated;
        return res.json({ success: true, message: "Profile updated.", user: safeUser });
    } catch (error) {
        return sendServerError(res, error, "Failed to update profile.");
    }
});


// ============================================================
// PERSONALIZED ROADMAP API
// ============================================================

app.post(
    "/api/personalized-roadmap",
    async (req, res) => {

        try {

            // ------------------------------------------------
            // GET PROFILE
            // ------------------------------------------------

            const profile =
                req.body?.profile || {};

            const rawTargetCareer =
                req.body?.targetCareer ||
                profile?.targetCareer ||
                "";


            // ------------------------------------------------
            // VALIDATION
            // ------------------------------------------------

            if (!rawTargetCareer) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Target career is required."
                });
            }

            const targetCareer = resolveTargetCareer(rawTargetCareer, profile).career || rawTargetCareer;


            // ------------------------------------------------
            // CURRENT SKILLS
            // ------------------------------------------------

            const currentSkills =
                Array.isArray(
                    profile.currentSkills
                )
                    ? profile.currentSkills
                    : [];


            // ------------------------------------------------
            // CALCULATE GAP
            // ------------------------------------------------

            const skillGap =
                calculateSkillGap(
                    currentSkills,
                    targetCareer
                );


            // ------------------------------------------------
            // ROADMAP PROMPT
            // ------------------------------------------------

            const prompt = `
You are Career Bridge AI.

Create a personalized learning roadmap for a student.

Target Career:
${targetCareer}

Current Skills:
${JSON.stringify(currentSkills)}

Missing Skills:
${JSON.stringify(skillGap.missingSkills)}

Matched Skills:
${JSON.stringify(skillGap.matchedSkills)}

Student Degree:
${profile.degree || "Not provided"}

Student Branch:
${profile.branch || "Not provided"}

Projects:
${JSON.stringify(profile.projects || [])}

Certifications:
${JSON.stringify(profile.certifications || [])}

Create a realistic beginner-friendly roadmap.

Return ONLY valid JSON.

Use exactly this structure:

{
    "targetCareer": "",
    "currentLevel": "",
    "overallGoal": "",
    "steps": [
        {
            "step": 1,
            "title": "",
            "skill": "",
            "why": "",
            "topics": [],
            "practice": "",
            "project": "",
            "estimatedWeeks": 0
        }
    ],
    "finalProject": "",
    "careerAdvice": ""
}

Rules:

- Start from skills the student is missing.
- Do not repeat skills already mastered unless necessary.
- Keep the roadmap practical.
- Include coding/practice.
- Include at least one project.
- Make the steps sequential.
- Do not invent certifications.
`;


            // ------------------------------------------------
            // CALL GEMINI
            // ------------------------------------------------

            let aiData;

            try {

                const aiResponse =
                    await askLocalAI(
                        prompt
                    );

                aiData =
                    parseAIJson(
                        aiResponse
                    );

            } catch (aiError) {

                console.log(
                    "AI roadmap generation failed. Using fallback roadmap."
                );

                aiData = {};
            }


            // ------------------------------------------------
            // FALLBACK ROADMAP
            // ------------------------------------------------

            let roadmapSteps = [];

            if (
                Array.isArray(
                    aiData.steps
                ) &&
                aiData.steps.length > 0
            ) {

                roadmapSteps =
                    aiData.steps;

            } else {

                roadmapSteps =
                    skillGap.missingSkills.map(
                        (skill, index) => ({

                            step:
                                index + 1,

                            title:
                                `Learn ${skill}`,

                            skill,

                            why:
                                `This skill is required for ${targetCareer}.`,

                            topics: [
                                skill,
                                "Basics",
                                "Practice"
                            ],

                            practice:
                                `Practice ${skill} using small coding exercises.`,

                            project:
                                `Build a small project using ${skill}.`,

                            estimatedWeeks:
                                2
                        })
                    );
            }


            // ------------------------------------------------
            // FINAL ROADMAP
            // ------------------------------------------------

            const roadmap = {

                targetCareer,

                currentLevel:
                    aiData.currentLevel ||
                    (
                        skillGap.matchPercentage >= 75
                            ? "Advanced"
                            : skillGap.matchPercentage >= 50
                                ? "Intermediate"
                                : "Beginner"
                    ),

                overallGoal:
                    aiData.overallGoal ||
                    `Become job-ready for ${targetCareer}.`,

                steps:
                    roadmapSteps,

                finalProject:
                    aiData.finalProject ||
                    `Build a complete ${targetCareer} portfolio project.`,

                careerAdvice:
                    aiData.careerAdvice ||
                    `Complete the roadmap step by step and build projects for your portfolio.`
            };


            return res.json({

                success: true,

                message:
                    "Personalized roadmap generated successfully.",

                data: roadmap
            });


        } catch (error) {

            return sendServerError(
                res,
                error,
                "Personalized roadmap generation failed."
            );
        }
    }
);
// ============================================================
// INTERNSHIP MATCHER API
// ============================================================

app.post(
    "/api/match-internships",
    async (req, res) => {

        try {

            // ------------------------------------------------
            // GET PROFILE
            // ------------------------------------------------

            const profile =
                req.body?.profile || {};

            const rawTargetCareer =
                req.body?.targetCareer ||
                profile?.targetCareer ||
                "";


            // ------------------------------------------------
            // VALIDATION
            // ------------------------------------------------

            if (!rawTargetCareer) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Target career is required."
                });
            }

            const targetCareer = resolveTargetCareer(rawTargetCareer, profile).career || rawTargetCareer;


            // ------------------------------------------------
            // CURRENT SKILLS
            // ------------------------------------------------

            const currentSkills =
                Array.isArray(
                    profile.currentSkills
                )
                    ? profile.currentSkills
                    : [];


            // ------------------------------------------------
            // SKILL GAP
            // ------------------------------------------------

            const skillGap =
                calculateSkillGap(
                    currentSkills,
                    targetCareer
                );


            // ------------------------------------------------
            // INTERNSHIP MATCHING PROMPT
            // ------------------------------------------------

            const prompt = `
You are Career Bridge AI.

Analyze this student's suitability for internships.

Target Career:
${targetCareer}

Degree:
${profile.degree || "Not provided"}

Branch:
${profile.branch || "Not provided"}

Current Skills:
${JSON.stringify(currentSkills)}

Matched Skills:
${JSON.stringify(skillGap.matchedSkills)}

Missing Skills:
${JSON.stringify(skillGap.missingSkills)}

Projects:
${JSON.stringify(profile.projects || [])}

Certifications:
${JSON.stringify(profile.certifications || [])}

Experience:
${JSON.stringify(profile.experience || [])}

Return ONLY valid JSON.

Use exactly this structure:

{
    "targetCareer": "",
    "readinessPercentage": 0,
    "readinessLevel": "",
    "suitableInternships": [],
    "recommendedInternshipTypes": [],
    "requiredSkills": [],
    "missingSkills": [],
    "strengths": [],
    "recommendation": ""
}

Rules:

- Do not invent experience.
- Do not invent certifications.
- Use the student's actual skills.
- Recommend internship types related to the target career.
- readinessPercentage should be realistic.
- missingSkills must come from the required career skills.
- Keep recommendations practical for a college student.
`;


            // ------------------------------------------------
            // CALL GEMINI
            // ------------------------------------------------

            let aiData;


            try {

                const aiResponse =
                    await askLocalAI(
                        prompt
                    );


                aiData =
                    parseAIJson(
                        aiResponse
                    );

            } catch (aiError) {

                console.log(
                    "AI internship matching failed. Using fallback."
                );

                aiData = {};
            }


            // ------------------------------------------------
            // READINESS LEVEL
            // ------------------------------------------------

            let readinessLevel =
                aiData.readinessLevel;


            if (!readinessLevel) {

                if (
                    skillGap.matchPercentage >= 80
                ) {

                    readinessLevel =
                        "Highly Ready";

                } else if (
                    skillGap.matchPercentage >= 60
                ) {

                    readinessLevel =
                        "Ready with Improvement";

                } else if (
                    skillGap.matchPercentage >= 40
                ) {

                    readinessLevel =
                        "Needs Preparation";

                } else {

                    readinessLevel =
                        "Beginner";
                }
            }


            // ------------------------------------------------
            // READINESS PERCENTAGE
            // ------------------------------------------------

            const readinessPercentage =
                typeof aiData.readinessPercentage ===
                    "number"
                    ? aiData.readinessPercentage
                    : skillGap.matchPercentage;


            // ------------------------------------------------
            // SUITABLE INTERNSHIPS FALLBACK
            // ------------------------------------------------

            let suitableInternships =
                Array.isArray(
                    aiData.suitableInternships
                )
                    ? aiData.suitableInternships
                    : [];


            if (
                suitableInternships.length === 0
            ) {

                suitableInternships = [

                    `${targetCareer} Intern`,

                    `${targetCareer} Development Intern`,

                    `Software / Technology Intern`
                ];
            }


            // ------------------------------------------------
            // INTERNSHIP TYPES FALLBACK
            // ------------------------------------------------

            let recommendedInternshipTypes =
                Array.isArray(
                    aiData.recommendedInternshipTypes
                )
                    ? aiData.recommendedInternshipTypes
                    : [];


            if (
                recommendedInternshipTypes.length === 0
            ) {

                recommendedInternshipTypes = [

                    `${targetCareer} Internship`,

                    "Project-Based Internship",

                    "Summer Internship"
                ];
            }


            // ------------------------------------------------
            // FINAL INTERNSHIP RESULT
            // ------------------------------------------------

            const result = {

                targetCareer,

                readinessPercentage,

                readinessLevel,

                suitableInternships,

                recommendedInternshipTypes,

                requiredSkills:
                    skillGap.requiredSkills,

                missingSkills:
                    skillGap.missingSkills,

                strengths:
                    Array.isArray(
                        aiData.strengths
                    )
                        ? aiData.strengths
                        : skillGap.matchedSkills,

                recommendation:
                    aiData.recommendation ||
                    (
                        skillGap.missingSkills.length > 0

                            ? `Improve ${skillGap.missingSkills.slice(0, 3).join(", ")} before applying to competitive internships.`

                            : "Your current profile is well aligned with the selected internship career."
                    )
            };


            return res.json({

                success: true,

                message:
                    "Internship matching completed successfully.",

                data: result
            });


        } catch (error) {

            return sendServerError(

                res,

                error,

                "Internship matching failed."
            );
        }
    }
);
// ============================================================
// AI INTERVIEW COACH API
// ============================================================

app.post(
    "/api/interview-questions",
    async (req, res) => {

        try {

            // ------------------------------------------------
            // GET PROFILE
            // ------------------------------------------------

            const profile =
                req.body?.profile || {};

            const rawTargetCareer =
                req.body?.targetCareer ||
                profile?.targetCareer ||
                "";


            // ------------------------------------------------
            // VALIDATION
            // ------------------------------------------------

            if (!rawTargetCareer) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Target career is required."
                });
            }

            const targetCareer = resolveTargetCareer(rawTargetCareer, profile).career || rawTargetCareer;


            // ------------------------------------------------
            // PROFILE DATA
            // ------------------------------------------------

            const currentSkills =
                Array.isArray(
                    profile.currentSkills
                )
                    ? profile.currentSkills
                    : [];


            const projects =
                Array.isArray(
                    profile.projects
                )
                    ? profile.projects
                    : [];


            const certifications =
                Array.isArray(
                    profile.certifications
                )
                    ? profile.certifications
                    : [];


            // ------------------------------------------------
            // SKILL GAP
            // ------------------------------------------------

            const skillGap =
                calculateSkillGap(
                    currentSkills,
                    targetCareer
                );


            // ------------------------------------------------
            // INTERVIEW PROMPT
            // ------------------------------------------------

            const prompt = `
You are Career Bridge AI Interview Coach.

Create interview preparation questions for a college student.

Target Career:
${targetCareer}

Degree:
${profile.degree || "Not provided"}

Branch:
${profile.branch || "Not provided"}

Current Skills:
${JSON.stringify(currentSkills)}

Missing Skills:
${JSON.stringify(skillGap.missingSkills)}

Projects:
${JSON.stringify(projects)}

Certifications:
${JSON.stringify(certifications)}

Return ONLY valid JSON.

Use exactly this structure:

{
    "targetCareer": "",
    "interviewReadiness": 0,
    "categories": [
        {
            "category": "",
            "questions": [
                {
                    "question": "",
                    "difficulty": "",
                    "topic": "",
                    "whatInterviewerChecks": "",
                    "preparationTip": ""
                }
            ]
        }
    ],
    "finalAdvice": ""
}

Create questions from these categories:

1. Technical
2. Programming
3. Data Structures and Algorithms
4. DBMS
5. Operating Systems
6. Computer Networks
7. Project Based
8. HR / Behavioral

Rules:

- Questions must be suitable for the student's target career.
- Project questions should use the student's actual projects.
- Do not invent project details.
- Include beginner, intermediate and harder questions.
- Keep explanations short.
- Return valid JSON only.
`;


            // ------------------------------------------------
            // CALL GEMINI
            // ------------------------------------------------

            let aiData;


            try {

                const aiResponse =
                    await askLocalAI(
                        prompt
                    );


                aiData =
                    parseAIJson(
                        aiResponse
                    );

            } catch (aiError) {

                console.log(
                    "AI interview generation failed. Using fallback questions."
                );

                aiData = {};
            }


            // ------------------------------------------------
            // FALLBACK QUESTIONS
            // ------------------------------------------------

            let categories =
                Array.isArray(
                    aiData.categories
                )
                    ? aiData.categories
                    : [];


            if (categories.length === 0) {

                categories = [

                    {
                        category: "Technical",

                        questions: [

                            {
                                question:
                                    `What is ${targetCareer} and what skills are important for this role?`,

                                difficulty:
                                    "Easy",

                                topic:
                                    "Career Fundamentals",

                                whatInterviewerChecks:
                                    "Basic understanding of the role.",

                                preparationTip:
                                    "Understand the responsibilities and required skills."
                            },

                            {
                                question:
                                    `Explain one technical skill you know well.`,

                                difficulty:
                                    "Easy",

                                topic:
                                    "Technical Skills",

                                whatInterviewerChecks:
                                    "Technical clarity.",

                                preparationTip:
                                    "Prepare a simple explanation with an example."
                            }
                        ]
                    },


                    {
                        category: "Programming",

                        questions: [

                            {
                                question:
                                    "Explain the difference between an array and a linked list.",

                                difficulty:
                                    "Easy",

                                topic:
                                    "Data Structures",

                                whatInterviewerChecks:
                                    "Programming fundamentals.",

                                preparationTip:
                                    "Know advantages, disadvantages and use cases."
                            },

                            {
                                question:
                                    "What is the time complexity of binary search?",

                                difficulty:
                                    "Medium",

                                topic:
                                    "Algorithms",

                                whatInterviewerChecks:
                                    "Algorithmic thinking.",

                                preparationTip:
                                    "Understand why binary search works in O(log n)."
                            }
                        ]
                    },


                    {
                        category: "DBMS",

                        questions: [

                            {
                                question:
                                    "What is normalization in DBMS?",

                                difficulty:
                                    "Easy",

                                topic:
                                    "DBMS",

                                whatInterviewerChecks:
                                    "Database fundamentals.",

                                preparationTip:
                                    "Study 1NF, 2NF and 3NF with examples."
                            }
                        ]
                    },


                    {
                        category: "Operating Systems",

                        questions: [

                            {
                                question:
                                    "What is the difference between a process and a thread?",

                                difficulty:
                                    "Easy",

                                topic:
                                    "Operating Systems",

                                whatInterviewerChecks:
                                    "OS fundamentals.",

                                preparationTip:
                                    "Understand memory and execution differences."
                            }
                        ]
                    },


                    {
                        category: "Computer Networks",

                        questions: [

                            {
                                question:
                                    "What is the difference between TCP and UDP?",

                                difficulty:
                                    "Easy",

                                topic:
                                    "Networking",

                                whatInterviewerChecks:
                                    "Networking fundamentals.",

                                preparationTip:
                                    "Know reliability, speed and common use cases."
                            }
                        ]
                    },


                    {
                        category: "Project Based",

                        questions: [

                            {
                                question:
                                    "Explain your project and your contribution to it.",

                                difficulty:
                                    "Medium",

                                topic:
                                    "Project",

                                whatInterviewerChecks:
                                    "Project ownership.",

                                preparationTip:
                                    "Prepare problem, solution, technologies and your contribution."
                            }
                        ]
                    },


                    {
                        category: "HR / Behavioral",

                        questions: [

                            {
                                question:
                                    "Tell me about yourself.",

                                difficulty:
                                    "Easy",

                                topic:
                                    "HR",

                                whatInterviewerChecks:
                                    "Communication and confidence.",

                                preparationTip:
                                    "Prepare a 60–90 second introduction."
                            },

                            {
                                question:
                                    "Why should we hire you?",

                                difficulty:
                                    "Medium",

                                topic:
                                    "HR",

                                whatInterviewerChecks:
                                    "Confidence and career fit.",

                                preparationTip:
                                    "Connect your skills, projects and learning attitude to the role."
                            }
                        ]
                    }
                ];
            }


            // ------------------------------------------------
            // INTERVIEW READINESS
            // ------------------------------------------------

            const interviewReadiness =
                typeof aiData.interviewReadiness ===
                    "number"

                    ? aiData.interviewReadiness

                    : skillGap.matchPercentage;


            // ------------------------------------------------
            // FINAL INTERVIEW RESULT
            // ------------------------------------------------

            const result = {

                targetCareer,

                interviewReadiness,

                categories,

                finalAdvice:
                    aiData.finalAdvice ||
                    `Prepare technical fundamentals, practice coding regularly, and be ready to explain your projects clearly.`
            };


            return res.json({

                success: true,

                message:
                    "Interview questions generated successfully.",

                data: result
            });


        } catch (error) {

            return sendServerError(

                res,

                error,

                "Interview question generation failed."
            );
        }
    }
);
// ============================================================
// SMART JOB MATCHING API
// ============================================================

app.post(
    "/api/match-jobs",
    async (req, res) => {

        try {

            // ------------------------------------------------
            // GET PROFILE
            // ------------------------------------------------

            const profile =
                req.body?.profile || {};

            const currentSkills =
                Array.isArray(
                    profile.currentSkills
                )
                    ? profile.currentSkills
                    : [];

            const degree =
                profile.degree || "";

            const branch =
                profile.branch || "";

            const rawRequestedTargetCareer =
                req.body?.targetCareer ||
                profile?.targetCareer ||
                "";

            const requestedTargetCareer = resolveTargetCareer(rawRequestedTargetCareer, profile).career || rawRequestedTargetCareer;


            // ------------------------------------------------
            // VALIDATION
            // ------------------------------------------------

            if (
                currentSkills.length === 0 &&
                !degree &&
                !branch
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "No resume profile data found. Please analyze your resume first."
                });
            }


            // ------------------------------------------------
            // CALCULATE ALL JOB / CAREER MATCHES
            // ------------------------------------------------
            // This uses the complete careers database above.
            // Every career receives its own percentage.
            // The result is sorted from highest to lowest.

            const allJobMatches =
                calculateAllJobMatches(
                    currentSkills,
                    degree,
                    branch
                );


            // ------------------------------------------------
            // TOP JOB MATCH
            // ------------------------------------------------

            const topMatch =
                allJobMatches.length > 0
                    ? allJobMatches[0]
                    : null;


            // ------------------------------------------------
            // SELECTED CAREER MATCH
            // ------------------------------------------------
            // Keep the old target-career information too, so
            // existing frontend code does not break.

            let selectedMatch =
                null;

            if (requestedTargetCareer) {

                selectedMatch =
                    allJobMatches.find(
                        item =>
                            item.career.toLowerCase() ===
                            requestedTargetCareer.toLowerCase()
                    ) || null;
            }


            // ------------------------------------------------
            // FINAL COMPATIBILITY RESULT
            // ------------------------------------------------
            // If a target career exists, preserve its old
            // matchPercentage fields. Otherwise use the top match.

            const primaryMatch =
                selectedMatch ||
                topMatch;


            // ------------------------------------------------
            // MATCH LEVEL
            // ------------------------------------------------

            let matchLevel =
                primaryMatch?.matchLevel ||
                "Needs Improvement";


            // ------------------------------------------------
            // JOB ROLES
            // ------------------------------------------------

            const primaryCareer =
                primaryMatch?.career ||
                requestedTargetCareer ||
                "Recommended Career";

            const jobRoles = [

                primaryCareer,

                `${primaryCareer} Intern`,

                `Junior ${primaryCareer}`
            ];


            // ------------------------------------------------
            // WHY IT MATCHES
            // ------------------------------------------------

            let whyItMatches = [];

            if (
                primaryMatch &&
                primaryMatch.matchedSkills.length > 0
            ) {

                whyItMatches = [

                    `You already match ${primaryMatch.matchedSkills.join(", ")}.`,

                    `Your ${degree || "academic"} background and ${branch || "branch"} profile can support this career direction.`,

                    `Your match can improve further by learning the missing skills.`
                ];

            } else {

                whyItMatches = [

                    "Your current resume has limited matching skills for this career.",

                    "Build the missing technical skills and projects before applying."
                ];
            }


            // ------------------------------------------------
            // IMPROVEMENT AREAS
            // ------------------------------------------------

            const improvementAreas =
                primaryMatch?.missingSkills ||
                [];


            // ------------------------------------------------
            // RECOMMENDATION
            // ------------------------------------------------

            let recommendation;

            if (
                primaryMatch &&
                primaryMatch.missingSkills.length > 0
            ) {

                recommendation =
                    `Learn ${primaryMatch.missingSkills.slice(0, 3).join(", ")} and build projects before applying for ${primaryCareer} roles.`;

            } else {

                recommendation =
                    `Your current skills are strongly aligned with ${primaryCareer}. Start applying and continue improving through projects.`;
            }


            // ------------------------------------------------
            // FINAL JOB RESULT
            // ------------------------------------------------
            // IMPORTANT:
            // allJobMatches contains EVERY job with its own
            // matchPercentage. Existing fields are preserved.

            const result = {

                targetCareer:
                    primaryCareer,

                matchPercentage:
                    primaryMatch?.matchPercentage || 0,

                matchLevel,

                currentSkills,

                matchedSkills:
                    primaryMatch?.matchedSkills || [],

                missingSkills:
                    primaryMatch?.missingSkills || [],

                jobRoles,

                whyItMatches,

                improvementAreas,

                recommendation,

                // --------------------------------------------
                // NEW: ALL JOB MATCHES
                // --------------------------------------------

                totalJobsAnalyzed:
                    allJobMatches.length,

                topMatch,

                allJobMatches
            };


            // ------------------------------------------------
            // SEND RESPONSE
            // ------------------------------------------------

            return res.json({

                success: true,

                message:
                    "All job matches calculated successfully.",

                data: result
            });


        } catch (error) {

            return sendServerError(

                res,

                error,

                "Smart job matching failed."
            );
        }
    }
);



// ============================================================
// AUTHENTICATION APIs (Firestore + Local Fallback Store)
// ============================================================

app.post("/api/auth/signup", authLimiter, async (req, res) => {
    try {
        const authSecret = process.env.AUTH_TOKEN_SECRET;
        if (!authSecret || authSecret.length < 32) {
            return res.status(500).json({
                success: false,
                message: "Server authentication is not configured."
            });
        }

        const name = String(req.body?.name || "").trim();
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = String(req.body?.password || "");

        if (name.length < 2 || name.length > 80) {
            return res.status(400).json({ success: false, message: "Please enter a name between 2 and 80 characters." });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
            return res.status(400).json({ success: false, message: "Please enter a valid email address." });
        }
        if (password.length < 5 || password.length > 128) {
            return res.status(400).json({ success: false, message: "Password must be between 5 and 128 characters." });
        }

        const existing = await store.findUserByEmail(email);
        if (existing) {
            return res.status(409).json({ success: false, message: "An account with this email already exists. Please log in." });
        }

        const passwordHash = await createPasswordHash(password);
        const userId = store.generateId("usr");
        const userRecord = await store.setDoc("users", userId, {
            id: userId,
            name,
            email,
            passwordHash,
            createdAt: new Date().toISOString()
        }, false);

        const user = { id: userRecord.id, name: userRecord.name, email: userRecord.email };
        const token = createAuthToken(user);

        return res.status(201).json({
            success: true,
            message: "Account created successfully.",
            token,
            user
        });
    } catch (error) {
        console.error("Signup error:", error);
        return res.status(500).json({ success: false, message: "Could not create account right now." });
    }
});

app.post("/api/auth/login", authLimiter, async (req, res) => {
    try {
        const authSecret = process.env.AUTH_TOKEN_SECRET;
        if (!authSecret || authSecret.length < 32) {
            return res.status(500).json({
                success: false,
                message: "Server authentication is not configured."
            });
        }

        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = String(req.body?.password || "");
        if (!email || !password) {
            return res.status(400).json({ success: false, message: "Email and password are required." });
        }

        const storedUser = await store.findUserByEmail(email);
        if (!storedUser || !(await verifyPassword(password, storedUser.passwordHash))) {
            return res.status(401).json({ success: false, message: "Invalid email or password." });
        }

        const user = {
            id: storedUser.id,
            name: storedUser.name,
            email: storedUser.email,
            college: storedUser.college || "",
            branch: storedUser.branch || "",
            graduationYear: storedUser.graduationYear || "",
            targetCareer: storedUser.targetCareer || ""
        };
        const token = createAuthToken(user);
        return res.json({ success: true, message: "Login successful.", token, user });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ success: false, message: "Could not log in right now." });
    }
});

app.get("/api/auth/me", async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: "Your session is invalid or expired. Please log in again." });
        }
        const storedUser = await store.getDoc("users", req.user.id);
        if (!storedUser) {
            return res.status(401).json({ success: false, message: "User account was not found. Please log in again." });
        }
        const { passwordHash, ...safeUser } = storedUser;
        return res.json({ success: true, user: safeUser });
    } catch (error) {
        console.error("Current-user lookup error:", error.message);
        return res.status(500).json({ success: false, message: "Could not load account details." });
    }
});


// ============================================================
// HOME PAGE ROUTE
// ============================================================

app.get(
    "/",
    (req, res) => {

        res.sendFile(
            path.join(
                frontendPath,
                "index.html"
            )
        );
    }
);



// ============================================================
// ROLE SKILL REQUIREMENTS (read-only, used by the career workspaces)
// ============================================================

app.get(
    "/api/career-requirements",
    (req, res) => {

        res.json({
            success: true,
            data: { careers }
        });
    }
);


// ============================================================
// HEALTH CHECK ROUTE
// ============================================================

app.get(
    "/api/health",
    (req, res) => {

        res.json({

            success: true,

            message:
                "Career Bridge AI backend is running.",

            ai:
                process.env.GEMINI_API_KEY
                    ? "Gemini API configured"
                    : "Gemini API key missing",

            database: firebaseReady ? "Firebase connected" : "Firebase not configured",

            timestamp:
                new Date().toISOString()
        });
    }
);



// ============================================================
// 404 HANDLER
// ============================================================

app.use(
    (req, res) => {

        res.status(404).json({

            success: false,

            message:
                "API route not found."
        });
    }
);



// ============================================================
// GLOBAL ERROR HANDLER
// ============================================================

app.use(
    (error, req, res, next) => {

        console.error(
            "Global server error:",
            error
        );


        if (
            error instanceof multer.MulterError
        ) {

            if (
                error.code ===
                "LIMIT_FILE_SIZE"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Resume file is too large. Maximum size is 10 MB."
                });
            }

            if (
                error.code ===
                "LIMIT_UNEXPECTED_FILE"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Resume upload field is invalid. Please upload the PDF using the resume upload box."
                });
            }

            if (
                error.code ===
                "LIMIT_FIELD_SIZE"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Resume upload data is too large."
                });
            }
        }


        if (
            error?.message?.startsWith(
                "Unsupported resume format."
            )
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }


        return res.status(500).json({

            success: false,

            message:
                "Internal server error.",

            error:
                error?.message ||
                "Unknown error."
        });
    }
);



// ============================================================
// START SERVER
// ============================================================

const PORT =
    process.env.PORT || 5000;


// ============================================================
// START SERVER
// ============================================================

async function startServer() {

    await connectFirebase();

    app.listen(
        PORT,
        () => {

            console.log(
                "=========================================="
            );

            console.log(
                "   CAREER BRIDGE AI SERVER"
            );

            console.log(
                "=========================================="
            );

            console.log(
                `Server running at http://localhost:${PORT}`
            );

            console.log(
                `Frontend path: ${frontendPath}`
            );

            console.log(
                process.env.GEMINI_API_KEY
                    ? "Gemini AI: CONNECTED"
                    : "Gemini AI: API KEY NOT FOUND"
            );

            console.log(
                firebaseReady
                    ? "Firebase: CONNECTED"
                    : "Firebase: NOT CONFIGURED"
            );

            console.log(
                "=========================================="
            );
        }
    );
}

if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };