// ============================================================
// Career Bridge — CAREER INTELLIGENCE ENGINE
// 1. Role-Based Career Simulations (11 roles + genuine evaluation)
// 2. Shortlisting Gap Analyzer (evidence + before/after + action plan)
// 3. What Should I Learn Next? (dynamic personalized sequence)
// 4. Aptitude & CS Fundamentals Assessment Bank
// 5. Interview Simulator Answer Evaluator & Company Prep
// ============================================================

const { askGemini, parseAIJson } = require("./ai");
const { careers, resolveTargetCareer, calculateDetailedSkillGap, normalizeSkillToken } = require("../skillGapEngine");

const SIMULATION_DISCLAIMER =
    "Practice simulation only: these scenarios are training exercises designed to build practical judgment and are not official company assessments.";

const SHORTLIST_DISCLAIMER =
    "Diagnostic guidance only: these factors highlight common gaps observed against role expectations and do not represent confirmed reasons for any specific employer rejection.";

const CAREER_SIMULATIONS = [
    {
        id: "sim-data-analyst",
        role: "Data Analyst",
        title: "E-Commerce Cohort Retention & Revenue Drop Investigation",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        scenario: "You are a Junior Data Analyst at an e-commerce startup. Weekly revenue dropped 18% last month despite stable site traffic. You are given table Orders(order_id, user_id, created_at, amount, status) with duplicate rows and null amounts.",
        taskDescription: "Deliver: (1) Three data-cleaning checks before aggregating revenue, (2) A SQL query computing monthly revenue for 'completed' orders excluding null/negative amounts, and (3) Three hypotheses & metrics you would inspect to explain the 18% drop.",
        expectedDeliverable: "Structured response with Cleaning Checks, SQL Query, and Diagnostic Hypotheses.",
        requiredSkills: ["SQL", "Data Cleaning", "Statistics", "Excel / BI"],
        evaluationCriteria: [
            "Identifies duplicates, status filtering ('completed'), and null/outlier handling",
            "Writes syntactically valid SQL with GROUP BY and WHERE filters",
            "Connects traffic-vs-revenue drop to conversion rate, AOV, or churn cohorts"
        ],
        starterTemplate: "### 1. Data Cleaning Checks\n- \n\n### 2. SQL Query\n```sql\nSELECT ...\n```\n\n### 3. Diagnostic Hypotheses\n- "
    },
    {
        id: "sim-data-scientist",
        role: "Data Scientist",
        title: "Customer Churn Model with 94% Class Imbalance",
        difficulty: "Intermediate",
        estimatedMinutes: 30,
        scenario: "Your team trained a churn classifier where only 6% of customers churn. A colleague celebrates 94% accuracy on the test set, but the model misses almost every churning user.",
        taskDescription: "Explain why 94% accuracy is misleading, choose better evaluation metrics, describe how to handle class imbalance without data leakage, and propose two engineered features.",
        expectedDeliverable: "Model Evaluation & Feature Engineering Critique.",
        requiredSkills: ["Python", "Statistics", "Scikit-learn", "Machine Learning"],
        evaluationCriteria: [
            "Explains accuracy paradox under 94/6 imbalance",
            "Recommends Precision, Recall, F1, PR-AUC or ROC-AUC",
            "Applies resampling/class_weight strictly inside training folds (preventing leakage)"
        ],
        starterTemplate: "### 1. Why 94% Accuracy Fails\n\n### 2. Better Metrics\n\n### 3. Leakage-Free Imbalance Handling\n\n### 4. Feature Engineering Ideas\n"
    },
    {
        id: "sim-software-developer",
        role: "Software Developer",
        title: "Fix Duplicate Order Bug & Design Paginated Search API",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        scenario: "Users tapping 'Pay Now' twice on slow mobile networks trigger duplicate orders. Meanwhile, GET /api/orders?page=1000 uses OFFSET and times out at 500k rows.",
        taskDescription: "Design: (1) An idempotency-key mechanism to stop duplicate order creation, (2) Cursor-based pagination replacing OFFSET, and (3) Key edge cases you would unit-test.",
        expectedDeliverable: "Backend Bug Fix & API Design Plan.",
        requiredSkills: ["Data Structures", "REST API", "SQL", "System Design"],
        evaluationCriteria: [
            "Uses idempotency keys + unique DB constraint / atomic transaction",
            "Replaces OFFSET with indexed keyset/cursor pagination (WHERE id > last_id LIMIT N)",
            "Lists concrete concurrency, retry, and boundary test cases"
        ],
        starterTemplate: "### 1. Preventing Duplicate Orders (Idempotency)\n\n### 2. Cursor Pagination Design\n\n### 3. Edge Cases & Tests\n"
    },
    {
        id: "sim-full-stack",
        role: "Full Stack Developer",
        title: "Build Secure Saved-Jobs Feature Across React, Express & DB",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        scenario: "Product wants users to bookmark jobs. Currently, bookmarks are stored only in localStorage and vanish across devices, and a naive POST /bookmark endpoint allows spamming duplicate entries.",
        taskDescription: "Specify: (1) Database schema with unique constraint, (2) Authenticated REST endpoints (GET/POST/DELETE) with validation and status codes, and (3) Optimistic UI update + error rollback in the frontend.",
        expectedDeliverable: "End-to-End Full Stack Feature Spec.",
        requiredSkills: ["React", "Node.js", "Express", "SQL / MongoDB", "REST API"],
        evaluationCriteria: [
            "Defines user-scoped schema with composite unique key (userId, jobId)",
            "Specifies proper HTTP status codes (201, 200, 401, 409) and auth checks",
            "Handles optimistic UI state and rollback on network/API failure"
        ],
        starterTemplate: "### 1. Database Schema\n\n### 2. API Endpoints & Auth\n\n### 3. Frontend Optimistic UI & Error Handling\n"
    },
    {
        id: "sim-frontend",
        role: "Frontend Developer",
        title: "Fix Search Typeahead Race Condition & Accessibility",
        difficulty: "Intermediate",
        estimatedMinutes: 20,
        scenario: "A search bar fires fetch('/search?q=...') on every keystroke. Slow earlier responses overwrite newer results, and keyboard/screen-reader users cannot navigate the dropdown.",
        taskDescription: "Write the fix strategy (or code snippet) covering: debouncing, AbortController cancellation for stale requests, and ARIA attributes + keyboard navigation.",
        expectedDeliverable: "Frontend Race-Condition & A11y Fix.",
        requiredSkills: ["JavaScript", "HTML", "CSS", "React"],
        evaluationCriteria: [
            "Implements debounce and AbortController (or request sequence ID) to discard stale responses",
            "Includes ARIA roles (combobox/listbox/option, aria-expanded, aria-activedescendant)",
            "Supports ArrowUp/ArrowDown/Enter/Escape keyboard controls"
        ],
        starterTemplate: "### 1. Debounce & Stale Request Cancellation\n\n### 2. Accessibility (ARIA & Keyboard Navigation)\n"
    },
    {
        id: "sim-backend",
        role: "Backend Developer",
        title: "Resolve N+1 Query Bottleneck & Add Sliding Rate Limiter",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        scenario: "GET /api/feed executes 1 query for 50 posts and 50 separate queries for author profiles (taking 1.8s). Also, unauthenticated bots are scraping the endpoint.",
        taskDescription: "Explain how to eliminate the N+1 query using JOIN/batching, design a per-IP/user rate limiter returning HTTP 429 + Retry-After, and describe caching trade-offs.",
        expectedDeliverable: "Backend Performance & Reliability Remediation.",
        requiredSkills: ["Node.js / Python / Java", "SQL", "REST API", "Caching"],
        evaluationCriteria: [
            "Replaces N+1 loop with SQL JOIN or IN-clause batch lookup",
            "Implements token-bucket/sliding-window rate limiter with 429 status",
            "Identifies cache invalidation and TTL considerations"
        ],
        starterTemplate: "### 1. Eliminating N+1 Queries\n\n### 2. Rate Limiter Design\n\n### 3. Caching Strategy\n"
    },
    {
        id: "sim-ai-ml",
        role: "AI / ML Engineer",
        title: "Diagnose Overfitting & Deploy Resume-Skill Classifier",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        scenario: "Your text classifier gets 98% training accuracy on 2,000 labeled resumes but only 63% validation accuracy. Inference latency is also 900ms per request.",
        taskDescription: "Propose: (1) Three concrete steps to reduce overfitting, (2) Data pipeline checks (leakage/duplicates/stratification), and (3) Two techniques to cut inference latency below 100ms.",
        expectedDeliverable: "ML Debugging & Production Optimization Plan.",
        requiredSkills: ["Python", "Machine Learning", "NLP", "Deep Learning"],
        evaluationCriteria: [
            "Addresses regularization, dropout/early stopping, data augmentation or simpler baseline",
            "Checks duplicate texts across train/val splits and stratified sampling",
            "Covers quantization, distillation, ONNX/batching, or embedding caching"
        ],
        starterTemplate: "### 1. Reducing Overfitting\n\n### 2. Pipeline & Split Integrity\n\n### 3. Latency Optimization\n"
    },
    {
        id: "sim-cloud",
        role: "Cloud Engineer",
        title: "Zero-Downtime Containerized API Deployment & IAM Hardening",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        scenario: "A Node.js API currently runs via SSH on a single VM with root DB credentials in git and downtime during every deploy.",
        taskDescription: "Outline: (1) Secure secrets management & least-privilege IAM, (2) Multi-stage Dockerfile + /health readiness probe, and (3) Rolling/blue-green CI/CD deployment with rollback.",
        expectedDeliverable: "Cloud Architecture & CI/CD Hardening Plan.",
        requiredSkills: ["Linux", "Docker", "AWS / Cloud", "CI/CD", "Networking"],
        evaluationCriteria: [
            "Removes secrets from git using secret manager/env injection and least-privilege roles",
            "Includes health/readiness endpoints and non-root container user",
            "Defines automated test -> build -> rolling deploy -> health check -> rollback"
        ],
        starterTemplate: "### 1. Secrets & Least-Privilege Security\n\n### 2. Container & Healthcheck Setup\n\n### 3. Zero-Downtime CI/CD Flow\n"
    },
    {
        id: "sim-cybersecurity",
        role: "Cybersecurity Analyst",
        title: "Triage Suspicious Auth Logs & Remediate SQL Injection",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        scenario: "WAF logs show 4,200 POST /login requests in 3 minutes from 12 IPs followed by a GET /products?id=1%20OR%201=1 returning 500 Internal Server Error.",
        taskDescription: "Provide: (1) Attack classification for both patterns, (2) Immediate containment actions, and (3) Long-term code-level remediations (parameterized queries, rate limiting, lockout/MFA).",
        expectedDeliverable: "Incident Triage & Remediation Report.",
        requiredSkills: ["Cyber Security", "Networking", "SQL", "Linux"],
        evaluationCriteria: [
            "Correctly identifies credential stuffing / brute-force and SQL injection probing",
            "Proposes immediate containment (IP throttling, log preservation, secret/session check)",
            "Mandates parameterized queries/prepared statements and auth rate-limiting"
        ],
        starterTemplate: "### 1. Threat Classification\n\n### 2. Immediate Containment\n\n### 3. Root-Cause Remediation\n"
    },
    {
        id: "sim-business-analyst",
        role: "Business Analyst",
        title: "Onboarding Funnel Drop-Off & Requirement Specification",
        difficulty: "Beginner",
        estimatedMinutes: 20,
        scenario: "A SaaS product has 10,000 weekly signups, 4,500 email verifications, and only 900 users completing their first project within 7 days.",
        taskDescription: "Define: (1) North-star & stage-by-stage conversion KPIs, (2) Three qualitative/quantitative research steps to diagnose the drop between verification and first project, and (3) Two crisp user stories with acceptance criteria.",
        expectedDeliverable: "KPI Breakdown & Product Requirements Spec.",
        requiredSkills: ["Business Analysis", "Excel", "SQL", "Communication"],
        evaluationCriteria: [
            "Calculates funnel conversion rates accurately (45% verify, 20% activation)",
            "Combines analytics (time-to-first-value, drop step) with user interviews/session replays",
            "Writes testable user stories with clear Given/When/Then acceptance criteria"
        ],
        starterTemplate: "### 1. Funnel Metrics & KPIs\n\n### 2. Root-Cause Investigation\n\n### 3. User Stories & Acceptance Criteria\n"
    },
    {
        id: "sim-qa",
        role: "QA Engineer",
        title: "Checkout Coupon Test Matrix & Reproducible Bug Report",
        difficulty: "Beginner",
        estimatedMinutes: 20,
        scenario: "A promo code 'SAVE20' gives 20% off orders >= $50, capped at $30, single use per account. QA noticed users can apply it twice by opening two tabs.",
        taskDescription: "Deliver: (1) Boundary-value and negative test cases (at least 6), (2) Automation assertion plan for API & UI, and (3) A structured bug report for the double-redemption race condition.",
        expectedDeliverable: "QA Test Plan & Bug Report.",
        requiredSkills: ["Manual Testing", "Automation Testing", "REST API", "SQL"],
        evaluationCriteria: [
            "Covers boundary values ($49.99, $50.00, cap at $150+, expired/invalid codes)",
            "Includes concurrency/race-condition test across parallel requests",
            "Bug report contains Title, Environment, Steps to Reproduce, Expected vs Actual, Severity"
        ],
        starterTemplate: "### 1. Boundary & Negative Test Cases\n\n### 2. Automation Plan\n\n### 3. Bug Report (Double Redemption)\n"
    }
];

async function evaluateSimulationSubmission(simulationId, submissionText) {
    const sim = CAREER_SIMULATIONS.find((s) => s.id === simulationId);
    if (!sim) throw new Error("Simulation not found.");
    const text = String(submissionText || "").trim();
    if (text.length < 30) {
        throw new Error("Please write a more complete deliverable (at least 30 characters) before submitting.");
    }

    // Deterministic baseline check against keywords/criteria
    const words = text.split(/\s+/).length;
    const lower = text.toLowerCase();
    const skillHits = sim.requiredSkills.filter((sk) => {
        const token = sk.toLowerCase().split(/[ /\-]+/)[0];
        return lower.includes(token);
    });

    let fallbackScore = Math.min(82, 35 + Math.min(25, Math.floor(words / 6)) + skillHits.length * 6);
    if (words < 45) fallbackScore = Math.min(fallbackScore, 52);

    const fallbackEval = {
        disclaimer: SIMULATION_DISCLAIMER,
        score: fallbackScore,
        verdict: fallbackScore >= 75 ? "Strong Deliverable" : fallbackScore >= 55 ? "Developing Deliverable" : "Needs More Depth",
        criteriaBreakdown: sim.evaluationCriteria.map((c, idx) => ({
            criterion: c,
            met: idx === 0 ? words >= 40 : skillHits.length > idx,
            feedback: words >= 60 ? "Addressed in submission; verify edge cases and concrete details." : "Expand this section with specific technical steps."
        })),
        strengths: [
            `Submitted ${words} words addressing ${sim.title}.`,
            ...(skillHits.length ? [`Referenced relevant concepts: ${skillHits.join(", ")}.`] : [])
        ],
        gapsAndImprovements: [
            "Include concrete edge cases, constraints, or exact code/queries for each requirement.",
            "Tie recommendations back to measurable outcomes."
        ],
        aiEnhanced: false
    };

    if (!process.env.GEMINI_API_KEY) return fallbackEval;

    try {
        const prompt = `You are a Senior Hiring Manager reviewing a candidate's practice career simulation deliverable.
Evaluate genuinely and strictly — do NOT give high scores for vague, empty, or off-topic submissions.

Role: ${sim.role}
Scenario: ${sim.scenario}
Task: ${sim.taskDescription}
Evaluation Criteria:
${sim.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

Candidate Deliverable:
${text.slice(0, 5000)}

Return ONLY valid JSON:
{
  "score": 75,
  "verdict": "Strong Deliverable|Developing Deliverable|Needs Improvement",
  "criteriaBreakdown": [
    { "criterion": "", "met": true, "feedback": "" }
  ],
  "strengths": [""],
  "gapsAndImprovements": [""]
}
Scoring scale: "score" MUST be an integer from 0 to 100 (e.g. 0-40 weak/incomplete, 41-70 partial, 71-100 strong).`;

        const raw = await askGemini(prompt, { timeoutMs: 28000, thinkingLevel: "low" });
        const ai = parseAIJson(raw);
        const score = typeof ai.score === "number" ? Math.max(0, Math.min(100, Math.round(ai.score))) : fallbackScore;
        return {
            disclaimer: SIMULATION_DISCLAIMER,
            score,
            verdict: ai.verdict || (score >= 75 ? "Strong Deliverable" : score >= 55 ? "Developing Deliverable" : "Needs Improvement"),
            criteriaBreakdown: Array.isArray(ai.criteriaBreakdown) && ai.criteriaBreakdown.length
                ? ai.criteriaBreakdown
                : fallbackEval.criteriaBreakdown,
            strengths: Array.isArray(ai.strengths) && ai.strengths.length ? ai.strengths : fallbackEval.strengths,
            gapsAndImprovements: Array.isArray(ai.gapsAndImprovements) && ai.gapsAndImprovements.length
                ? ai.gapsAndImprovements
                : fallbackEval.gapsAndImprovements,
            aiEnhanced: true
        };
    } catch {
        return fallbackEval;
    }
}

// ============================================================
// SHORTLISTING GAP ANALYZER
// ============================================================

async function analyzeShortlistingGaps({ profile = {}, resumeText = "", targetCareer = "", jobDescription = "", codingProgress = null }) {
    const resolved = resolveTargetCareer(targetCareer || profile.targetCareer || "Software Developer", profile);
    const role = resolved.career || targetCareer || "Software Developer";
    const gap = calculateDetailedSkillGap(profile, role);

    const skills = Array.isArray(profile.currentSkills) ? profile.currentSkills : [];
    const projects = Array.isArray(profile.projects) ? profile.projects : [];
    const experience = Array.isArray(profile.experience) ? profile.experience : [];
    const text = String(resumeText || "");
    const barriers = [];

    if (gap.matchPercentage < 65) {
        barriers.push({
            id: "skill-mismatch",
            category: "Skill Match",
            problem: `Only ${gap.matchedSkills.length} of ${gap.requiredSkills.length} core ${role} skills detected (${gap.matchPercentage}%)`,
            evidence: gap.missingSkills.length ? `Missing core skills: ${gap.missingSkills.slice(0, 6).join(", ")}` : "Limited skill overlap with role benchmark.",
            whyItMatters: "Recruiters and ATS filters screen for core stack keywords first before reading project details.",
            priority: "High",
            suggestedAction: `Prioritize learning and building small proof projects with ${gap.missingSkills.slice(0, 3).join(", ")}.`,
            beforeExample: `Skills: MS Office, C, HTML`,
            afterExample: `Skills: ${[...gap.matchedSkills.slice(0, 2), ...gap.missingSkills.slice(0, 3)].join(", ")}`
        });
    }

    if (projects.length < 2) {
        barriers.push({
            id: "insufficient-projects",
            category: "Projects & Evidence",
            problem: projects.length === 0 ? "No technical projects detected" : "Only 1 project listed",
            evidence: `Detected ${projects.length} project(s) in your profile.`,
            whyItMatters: "For students and early-career applicants, 2–3 focused projects are the primary proof of engineering capability.",
            priority: "High",
            suggestedAction: `Build 2 end-to-end projects targeting ${role} with live links and GitHub READMEs.`,
            beforeExample: `Project: Student Management System using database.`,
            afterExample: `Project: Role-Based Student Portal (React, Node.js, PostgreSQL) — Implemented JWT auth and indexed search, reducing query latency by 40% across 5,000 test records.`
        });
    }

    const metricCount = (JSON.stringify(projects) + JSON.stringify(experience) + text).match(/\d+(?:\.\d+)?\s*(?:%|x|\+|ms|users|records)/gi)?.length || 0;
    if (metricCount < 2) {
        barriers.push({
            id: "unclear-achievements",
            category: "Weak Descriptions",
            problem: "Project and experience bullets lack measurable impact",
            evidence: `Found ${metricCount} quantified outcome metric(s) across projects/experience.`,
            whyItMatters: "Bullets describing only responsibilities fail to differentiate you from hundreds of peers with similar class projects.",
            priority: "Medium",
            suggestedAction: "Rewrite bullets using Action + Tech Stack + Measurable Result.",
            beforeExample: `Worked on an e-commerce website backend.`,
            afterExample: `Engineered REST API for 12+ endpoints in Express & MongoDB with Redis caching, cutting average response time from 420ms to 110ms.`
        });
    }

    if (experience.length === 0) {
        barriers.push({
            id: "no-experience",
            category: "Experience",
            problem: "No internships, freelance work, or open-source experience listed",
            evidence: "0 experience entries detected in resume profile.",
            whyItMatters: "Practical exposure signals ability to work in real codebases and deadlines.",
            priority: "Medium",
            suggestedAction: "Complete a role simulation, open-source PR, or virtual/campus technical role and document your deliverable.",
            beforeExample: `(Experience section omitted)`,
            afterExample: `Open-Source / Campus Tech Contributor — Resolved 4 backend validation issues in Node.js and added automated integration tests.`
        });
    }

    if (text && (!/github\.com/i.test(text) || !/linkedin\.com/i.test(text))) {
        barriers.push({
            id: "incomplete-portfolio",
            category: "Portfolio Links",
            problem: "Missing GitHub or LinkedIn portfolio links",
            evidence: `GitHub present: ${/github\.com/i.test(text)}, LinkedIn present: ${/linkedin\.com/i.test(text)}.`,
            whyItMatters: "Hiring engineers click GitHub links to verify code quality and commit history.",
            priority: "Medium",
            suggestedAction: "Add clean LinkedIn and GitHub URLs in your resume header and pin your top 3 repositories.",
            beforeExample: `john.doe@email.com | +91-98XXXXXX`,
            afterExample: `john.doe@email.com | +91-98XXXXXX | github.com/johndoe | linkedin.com/in/johndoe`
        });
    }

    if (codingProgress && codingProgress.solvedCount < 5 && /software|developer|engineer|stack|python|java/i.test(role)) {
        barriers.push({
            id: "technical-prep",
            category: "Technical & Coding Prep",
            problem: "Low verified coding practice volume on platform",
            evidence: `${codingProgress.solvedCount} coding problems solved in Career Bridge Arena.`,
            whyItMatters: "Online coding assessments filter out 70%+ of applicants before interviews even begin.",
            priority: "Medium",
            suggestedAction: "Solve at least 15 Easy/Medium problems across Arrays, Hashing, Strings, Two Pointers, and SQL.",
            beforeExample: `Occasional syntax reading without timed test-case runs.`,
            afterExample: `Consistent daily problem solving with >= 75% acceptance across core DSA & SQL patterns.`
        });
    }

    if (jobDescription && jobDescription.trim().length > 30) {
        const jdLower = jobDescription.toLowerCase();
        const missingFromJd = gap.requiredSkills.filter((sk) => jdLower.includes(sk.toLowerCase()) && !gap.matchedSkills.map((m) => m.toLowerCase()).includes(sk.toLowerCase()));
        if (missingFromJd.length) {
            barriers.unshift({
                id: "jd-keyword-gap",
                category: "Job Description Alignment",
                problem: `Resume is missing key requirements explicitly requested in the Job Description`,
                evidence: `JD mentions ${missingFromJd.join(", ")}, which were not detected in your profile.`,
                whyItMatters: "Tailoring your resume to reflect the exact terminology of the JD improves both human and ATS screening.",
                priority: "High",
                suggestedAction: `Build hands-on proficiency in ${missingFromJd.slice(0, 3).join(", ")} and reflect real projects using them.`,
                beforeExample: `Generic resume submitted unchanged to every posting.`,
                afterExample: `Tailored summary and project bullets highlighting ${missingFromJd.slice(0, 2).join(" and ")} where actually practiced.`
            });
        }
    }

    const readinessScore = Math.max(15, Math.min(96, Math.round(gap.matchPercentage * 0.65 + Math.min(20, projects.length * 10) + (experience.length > 0 ? 15 : 0))));

    const actionPlan = barriers
        .slice()
        .sort((a, b) => (a.priority === "High" ? -1 : b.priority === "High" ? 1 : 0))
        .map((b, idx) => ({ step: idx + 1, priority: b.priority, category: b.category, action: b.suggestedAction }));

    return {
        disclaimer: SHORTLIST_DISCLAIMER,
        targetCareer: role,
        estimatedReadiness: readinessScore,
        barriers,
        actionPlan,
        matchedSkills: gap.matchedSkills,
        missingSkills: gap.missingSkills
    };
}

// ============================================================
// WHAT SHOULD I LEARN NEXT? (Dynamic Recommendation Engine)
// ============================================================

const OPEN_RESOURCE_CATALOG = {
    "python": {
        effort: "2–3 weeks",
        resources: [
            { title: "Official Python Tutorial", url: "https://docs.python.org/3/tutorial/" },
            { title: "CS50P OpenCourseWare", url: "https://cs50.harvard.edu/python/" }
        ],
        practiceTask: "Solve 10 Easy/Medium Python problems in Career Bridge Coding Arena.",
        projectIdea: "Build a CLI log analyzer or expense tracker with unit tests."
    },
    "sql": {
        effort: "1–2 weeks",
        resources: [
            { title: "SQLite Documentation & Reference", url: "https://www.sqlite.org/docs.html" },
            { title: "SQLBolt Interactive Lessons", url: "https://sqlbolt.com/" }
        ],
        practiceTask: "Complete all 6 SQL problems in Career Bridge SQL Studio.",
        projectIdea: "Design a normalized 5-table e-commerce schema and write analytical cohort queries."
    },
    "data structures": {
        effort: "3–4 weeks",
        resources: [
            { title: "VisuAlgo Data Structure Visualizations", url: "https://visualgo.net/" },
            { title: "Open Data Structures (Free Textbook)", url: "https://opendatastructures.org/" }
        ],
        practiceTask: "Solve Arrays, Hashing, Stacks, Trees, and Graphs problems in Coding Arena.",
        projectIdea: "Implement an LRU cache and a trie-based autocomplete CLI."
    },
    "algorithms": {
        effort: "3–4 weeks",
        resources: [
            { title: "CP-Algorithms (Open Reference)", url: "https://cp-algorithms.com/" },
            { title: "MIT 6.006 OpenCourseWare", url: "https://ocw.mit.edu/" }
        ],
        practiceTask: "Master Binary Search, Sliding Window, BFS/DFS, and Dynamic Programming in Coding Arena.",
        projectIdea: "Build a shortest-path route finder visualizer on a weighted grid."
    },
    "javascript": {
        effort: "2–3 weeks",
        resources: [
            { title: "MDN JavaScript Guide", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
            { title: "JavaScript.info", url: "https://javascript.info/" }
        ],
        practiceTask: "Solve 8 problems in JavaScript inside Career Bridge Coding Arena.",
        projectIdea: "Build an offline-capable task board using Fetch, async/await, and localStorage."
    },
    "react": {
        effort: "2–3 weeks",
        resources: [
            { title: "Official React Docs (react.dev)", url: "https://react.dev/learn" }
        ],
        practiceTask: "Complete the Frontend Developer Career Simulation.",
        projectIdea: "Build a filterable job board with debounced search and AbortController."
    },
    "node": {
        effort: "2 weeks",
        resources: [
            { title: "Node.js Official Learn Guides", url: "https://nodejs.org/en/learn" },
            { title: "Express.js Guide", url: "https://expressjs.com/en/guide/routing.html" }
        ],
        practiceTask: "Complete the Backend Developer Career Simulation.",
        projectIdea: "Build a rate-limited REST API with JWT authentication and SQLite/PostgreSQL."
    },
    "machine learning": {
        effort: "4 weeks",
        resources: [
            { title: "Scikit-learn User Guide", url: "https://scikit-learn.org/stable/user_guide.html" },
            { title: "Google Machine Learning Crash Course", url: "https://developers.google.com/machine-learning/crash-course" }
        ],
        practiceTask: "Complete the AI/ML & Data Scientist Career Simulations.",
        projectIdea: "Train and compare Logistic Regression vs Random Forest on an imbalanced dataset using PR-AUC."
    },
    "docker": {
        effort: "1–2 weeks",
        resources: [
            { title: "Docker Official Get Started", url: "https://docs.docker.com/get-started/" }
        ],
        practiceTask: "Complete the Cloud Engineer Career Simulation.",
        projectIdea: "Containerize a full-stack app with multi-stage Dockerfile and Docker Compose."
    },
    "git": {
        effort: "3–5 days",
        resources: [
            { title: "Pro Git (Free Book)", url: "https://git-scm.com/book/en/v2" }
        ],
        practiceTask: "Practice branching, rebasing, and resolving merge conflicts cleanly.",
        projectIdea: "Publish 2 well-documented repositories with README, architecture diagram, and tests."
    }
};

function buildWhatToLearnNext({ profile = {}, targetCareer = "", codingProgress = null, completedSteps = [], aptitudeHistory = [] }) {
    const resolved = resolveTargetCareer(targetCareer || profile.targetCareer || "Software Developer", profile);
    const role = resolved.career || targetCareer || "Software Developer";
    const gap = calculateDetailedSkillGap(profile, role);
    const completedSet = new Set(completedSteps || []);

    const solvedCount = codingProgress?.solvedCount || 0;
    const topicProgress = codingProgress?.topicProgress || {};

    // Order missing skills + weak matched skills dynamically
    const candidates = [];

    for (const row of (gap.comparisonRows || [])) {
        const key = normalizeSkillToken(row.skill);
        if (row.gapStatus === "Missing" || row.gapStatus === "Needs Improvement" || row.gapStatus === "Insufficient Information") {
            let currentProficiency = row.currentStatus || "Not detected";
            let priorityScore = row.importance === "Essential" ? 100 : row.importance === "Important" ? 70 : 40;
            if (row.gapStatus === "Missing") priorityScore += 20;

            // Adapt using coding arena performance
            if (key === "sql" && topicProgress.SQL && topicProgress.SQL.solved >= 3) {
                currentProficiency = `Practiced (${topicProgress.SQL.solved}/${topicProgress.SQL.total} SQL problems solved)`;
                priorityScore -= 15;
            }
            if ((key === "data structures" || key === "algorithms") && solvedCount >= 10) {
                currentProficiency = `Active (${solvedCount} coding problems solved)`;
                priorityScore -= 10;
            }

            const cat = OPEN_RESOURCE_CATALOG[key] || {
                effort: "1–2 weeks",
                resources: [
                    { title: "freeCodeCamp Curriculum", url: "https://www.freecodecamp.org/learn/" },
                    { title: "MDN Web Docs / Official Docs", url: "https://developer.mozilla.org/" }
                ],
                practiceTask: `Practice ${row.skill} fundamentals and solve related exercises.`,
                projectIdea: `Build a focused mini-project applying ${row.skill} for ${role}.`
            };

            candidates.push({
                id: `learn-${key.replace(/[^a-z0-9]+/g, "-")}`,
                skill: row.skill,
                importance: row.importance,
                gapStatus: row.gapStatus,
                currentProficiency,
                priority: priorityScore >= 95 ? "High" : priorityScore >= 65 ? "Medium" : "Low",
                priorityScore,
                whyItMatters: `${row.importance} requirement for ${role}. ${row.evidenceNote || ""}`.trim(),
                estimatedEffort: cat.effort,
                freeResources: cat.resources,
                practiceTasks: [cat.practiceTask],
                projectIdeas: [cat.projectIdea],
                completed: completedSet.has(`learn-${key.replace(/[^a-z0-9]+/g, "-")}`)
            });
        }
    }

    candidates.sort((a, b) => b.priorityScore - a.priorityScore);

    return {
        targetCareer: role,
        currentReadiness: gap.matchPercentage,
        signalsUsed: {
            resumeSkillsCount: Array.isArray(profile.currentSkills) ? profile.currentSkills.length : 0,
            projectsCount: Array.isArray(profile.projects) ? profile.projects.length : 0,
            codingSolvedCount: solvedCount,
            aptitudeAttempts: aptitudeHistory.length
        },
        sequence: candidates.map((c, idx) => ({ step: idx + 1, ...c }))
    };
}

// ============================================================
// APTITUDE & CS FUNDAMENTALS ASSESSMENT BANK
// ============================================================

const APTITUDE_QUESTIONS = [
    { id: "apt-1", category: "Quantitative", question: "A train 150m long passes a pole in 15 seconds. What is its speed in km/h?", options: ["32 km/h", "36 km/h", "40 km/h", "45 km/h"], answerIndex: 1, explanation: "Speed = 150/15 = 10 m/s = 10 * (18/5) = 36 km/h." },
    { id: "apt-2", category: "Quantitative", question: "If a server processes 240 requests in 40 seconds, how many requests will it process in 2.5 minutes at the same rate?", options: ["720", "840", "900", "960"], answerIndex: 2, explanation: "Rate = 6 req/s. In 150 seconds: 6 * 150 = 900 requests." },
    { id: "apt-3", category: "Logical Reasoning", question: "Find the next number in the series: 2, 6, 12, 20, 30, ?", options: ["38", "40", "42", "44"], answerIndex: 2, explanation: "Differences are +4, +6, +8, +10, +12 => 30 + 12 = 42." },
    { id: "apt-4", category: "Logical Reasoning", question: "If all Developers write Tests and some Testers write Scripts, which conclusion is definitely true?", options: ["All Developers write Scripts", "Some Developers may not write Scripts", "No Tester is a Developer", "All Scripts are written by Developers"], answerIndex: 1, explanation: "Only 'Some Developers may not write Scripts' is consistent without unwarranted assumptions." },
    { id: "apt-5", category: "CS Fundamentals", question: "What is the worst-case time complexity of searching for a key in a balanced Binary Search Tree (AVL) with n nodes?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answerIndex: 1, explanation: "A balanced BST guarantees height O(log n), so search takes O(log n) worst-case." },
    { id: "apt-6", category: "CS Fundamentals", question: "Which SQL clause filters groups AFTER aggregation (COUNT, AVG, SUM)?", options: ["WHERE", "GROUP BY", "HAVING", "ORDER BY"], answerIndex: 2, explanation: "WHERE filters individual rows before grouping; HAVING filters aggregated groups." },
    { id: "apt-7", category: "CS Fundamentals", question: "Which HTTP status code best indicates a valid request that failed because the resource already exists (duplicate)?", options: ["400 Bad Request", "401 Unauthorized", "404 Not Found", "409 Conflict"], answerIndex: 3, explanation: "409 Conflict indicates a request conflict with the current state of the target resource." },
    { id: "apt-8", category: "CS Fundamentals", question: "In Operating Systems, which condition is NOT one of Coffman's four deadlock conditions?", options: ["Mutual Exclusion", "Hold and Wait", "Preemption", "Circular Wait"], answerIndex: 2, explanation: "Deadlock requires NO Preemption (not Preemption)." },
    { id: "apt-9", category: "CS Fundamentals", question: "Which transport protocol is connectionless and does not guarantee packet delivery order?", options: ["TCP", "UDP", "HTTP/2", "TLS"], answerIndex: 1, explanation: "UDP is connectionless and offers best-effort delivery without ordering guarantees." },
    { id: "apt-10", category: "Quantitative", question: "An API latency dropped from 250ms to 175ms. What is the percentage reduction?", options: ["25%", "30%", "35%", "40%"], answerIndex: 1, explanation: "(250 - 175) / 250 = 75 / 250 = 30%." }
];

// ============================================================
// COMPANY-WISE INTERVIEW PREPARATION GUIDE
// ============================================================

const COMPANY_PREP_TRACKS = [
    {
        id: "product-mnc",
        name: "Product MNCs (Amazon, Microsoft, Google, Adobe)",
        focus: ["Data Structures & Algorithms", "System Design Basics", "OS & DBMS", "Leadership / Behavioral STAR"],
        rounds: ["Online Coding Assessment (2–3 Medium/Hard DSA)", "2 Technical DSA + Problem Solving Rounds", "Design + Project Deep-Dive + Behavioral Round"],
        recommendedProblems: ["two-sum", "longest-unique-substr", "merge-intervals", "koko-eating-bananas", "bst-validate", "coin-change-min", "edit-distance"]
    },
    {
        id: "campus-service",
        name: "Campus & Enterprise Recruiters (TCS, Infosys, Accenture, Wipro)",
        focus: ["Programming Fundamentals", "Programming Aptitude", "SQL Queries", "OOP & Resume Projects"],
        rounds: ["Aptitude + Logical Reasoning + Basic Coding", "Technical Interview (Resume, SQL, OOP, Basics)", "HR / Behavioral Fit"],
        recommendedProblems: ["sum-two", "leap-digit-sum", "gcd-lcm", "reverse-string", "palindrome-check", "ap-gp-aptitude", "sql-high-earners"]
    },
    {
        id: "high-growth-startups",
        name: "Product Startups & Fintech (Razorpay, Swiggy, Atlassian, Stripe)",
        focus: ["Practical Coding & Debugging", "REST APIs & Concurrency", "SQL Analytics", "End-to-End Ownership"],
        rounds: ["Machine Coding / Practical Task", "DSA + Real-World Design (Rate Limiter, Pagination)", "Culture & Past Project Ownership"],
        recommendedProblems: ["rate-limiter-window", "subarray-sum-k", "next-greater-element", "balanced-brackets", "sql-running-total", "sql-top-per-dept"]
    },
    {
        id: "data-ai-teams",
        name: "Data & AI Engineering Teams (Analytics, ML, BI Roles)",
        focus: ["SQL Window Functions & Joins", "Data Cleaning & Statistics", "ML Evaluation Metrics", "Python Problem Solving"],
        rounds: ["SQL + Python Screening", "Case Study / Dataset Investigation", "ML Concepts + Project Trade-offs"],
        recommendedProblems: ["sql-high-earners", "sql-dept-avg", "sql-customers-no-orders", "sql-second-highest", "sql-top-per-dept", "sql-running-total", "max-window-sum"]
    }
];

async function evaluateInterviewAnswer({ question, answer, role, category }) {
    const text = String(answer || "").trim();
    if (text.length < 15) {
        throw new Error("Please write a response of at least 15 characters for evaluation.");
    }
    const words = text.split(/\s+/).length;
    const baseScore = Math.min(80, 35 + Math.floor(words / 4));
    const fallback = {
        score: baseScore,
        clarity: words >= 35 ? "Good structure" : "Too brief",
        strengths: ["Directly attempted the question."],
        improvements: ["Include concrete technical examples, trade-offs, or STAR metrics (Situation, Task, Action, Result)."],
        sampleStrongOutline: "State the core definition or approach first, explain how you applied it in a real project or trade-off, and close with the measurable outcome.",
        aiEnhanced: false
    };

    if (!process.env.GEMINI_API_KEY) return fallback;
    try {
        const prompt = `You are a Technical & HR Interview Coach evaluating a candidate's practice answer.
Target Role: ${role || "Software Developer"}
Category: ${category || "Technical"}
Question: ${question}
Candidate Answer: ${text.slice(0, 3000)}

Return ONLY valid JSON:
{
  "score": 78,
  "clarity": "",
  "strengths": [""],
  "improvements": [""],
  "sampleStrongOutline": ""
}
Scoring scale: "score" MUST be an integer from 0 to 100 (never 0-10).`;
        const raw = await askGemini(prompt, { timeoutMs: 22000, thinkingLevel: "low" });
        const ai = parseAIJson(raw);
        return {
            score: typeof ai.score === "number" ? Math.max(0, Math.min(100, Math.round(ai.score))) : baseScore,
            clarity: ai.clarity || fallback.clarity,
            strengths: Array.isArray(ai.strengths) && ai.strengths.length ? ai.strengths : fallback.strengths,
            improvements: Array.isArray(ai.improvements) && ai.improvements.length ? ai.improvements : fallback.improvements,
            sampleStrongOutline: ai.sampleStrongOutline || fallback.sampleStrongOutline,
            aiEnhanced: true
        };
    } catch {
        return fallback;
    }
}

module.exports = {
    SIMULATION_DISCLAIMER,
    SHORTLIST_DISCLAIMER,
    CAREER_SIMULATIONS,
    APTITUDE_QUESTIONS,
    COMPANY_PREP_TRACKS,
    evaluateSimulationSubmission,
    analyzeShortlistingGaps,
    buildWhatToLearnNext,
    evaluateInterviewAnswer
};
