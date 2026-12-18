/* ==========================================================================
   Career Bridge — Product Information Architecture & Centralized Navigation
   5 Primary Categories -> Grouped Features -> Focused Workspaces
   Centralized History Stack + Reusable Back Button Component (CareerBridgeNav)
   ========================================================================== */

(function () {
    "use strict";

    const CATEGORIES = {
        "career-intelligence": {
            id: "career-intelligence",
            name: "Career Intelligence",
            icon: "skills",
            shortDesc: "Understand your career direction and discover what to improve next.",
            groups: [
                {
                    title: "Career Direction",
                    items: [
                        { id: "career-analysis", feature: "career-analysis", title: "Career Analysis", desc: "Map your academic background and domain goals into a practical plan.", icon: "roadmap", href: "career-analysis.html" },
                        { id: "career-paths", feature: "jobs", title: "Career Path Recommendations", desc: "Compare your skill profile against industry role requirements.", icon: "jobs", href: "feature.html?feature=jobs&cat=career-intelligence" },
                        { id: "career-sim", feature: "simulation", title: "Career Simulation", desc: "Complete realistic role deliverables with rubric feedback.", icon: "simulation", href: "feature.html?feature=simulation&cat=career-intelligence" }
                    ]
                },
                {
                    title: "Career Improvement",
                    items: [
                        { id: "skill-gap", feature: "skills", title: "Skill Gap Analysis", desc: "Identify missing technical skills and priority learning areas.", icon: "skills", href: "feature.html?feature=skills&cat=career-intelligence" },
                        { id: "next-skill", feature: "nextskill", title: "What Should I Learn Next?", desc: "Get a dynamic learning sequence tailored to your current level.", icon: "nextskill", href: "feature.html?feature=nextskill&cat=career-intelligence" }
                    ]
                },
                {
                    title: "Recruitment Insights",
                    items: [
                        { id: "shortlist-gap", feature: "shortlist", title: "Shortlisting Gap Analyzer", desc: "Diagnose resume and skill barriers with before-and-after fixes.", icon: "shortlist", href: "feature.html?feature=shortlist&cat=career-intelligence" }
                    ]
                }
            ]
        },
        "resume-profile": {
            id: "resume-profile",
            name: "Resume & Profile",
            icon: "resume",
            shortDesc: "Build a stronger professional profile and improve your resume.",
            groups: [
                {
                    title: "Resume Analysis",
                    items: [
                        { id: "resume-ai", feature: "resume", title: "AI Resume Analyzer", desc: "Extract skills, projects, and education from PDF or DOCX resumes.", icon: "resume", href: "feature.html?feature=resume&cat=resume-profile" },
                        { id: "ats-analyzer", feature: "ats", title: "ATS Resume Friendliness Analyzer", desc: "Audit resume structure, readability, and job description keyword match.", icon: "ats", href: "feature.html?feature=ats&cat=resume-profile" }
                    ]
                },
                {
                    title: "Resume Quality",
                    items: [
                        { id: "truth-checker", feature: "truth", title: "Resume Truth Checker", desc: "Review unsupported or unclear claims and prepare interview defenses.", icon: "truth", href: "feature.html?feature=truth&cat=resume-profile" }
                    ]
                },
                {
                    title: "Resume Creation",
                    items: [
                        { id: "resume-builder", feature: "resumeBuilder", title: "Resume Builder", desc: "Create and export a clean, print-ready resume step by step.", icon: "resumeBuilder", href: "feature.html?feature=resumeBuilder&cat=resume-profile" }
                    ]
                },
                {
                    title: "Profile Management",
                    items: [
                        { id: "profile-mgmt", feature: "profile", title: "Resume Profile Management", desc: "Manage your personal details, education, and default target role.", icon: "profile", href: "profile.html" }
                    ]
                }
            ]
        },
        "learning-practice": {
            id: "learning-practice",
            name: "Learning & Practice",
            icon: "practice",
            shortDesc: "Build practical skills through structured learning and hands-on practice.",
            groups: [
                {
                    title: "Learning",
                    items: [
                        { id: "roadmap", feature: "roadmap", title: "Personalized Learning Roadmap", desc: "Follow a stage-by-stage study plan built around your skill gaps.", icon: "roadmap", href: "feature.html?feature=roadmap&cat=learning-practice" },
                        { id: "resources", feature: "nextskill", title: "Skill Development Resources", desc: "Curated free learning resources, practice tasks, and project ideas.", icon: "nextskill", href: "feature.html?feature=nextskill&cat=learning-practice" }
                    ]
                },
                {
                    title: "Programming Practice",
                    items: [
                        { id: "coding-practice", feature: "practice", title: "Coding & DSA Practice", desc: "Master programming, data structures and algorithms with Monaco Editor and real execution.", icon: "practice", href: "feature.html?feature=practice&cat=learning-practice" }
                    ]
                },
                {
                    title: "Data Skills",
                    items: [
                        { id: "sql-practice", feature: "sqlStudio", title: "SQL Practice", desc: "Solve database query challenges and test SQLite schemas live.", icon: "database", href: "feature.html?feature=sqlStudio&cat=learning-practice" }
                    ]
                },
                {
                    title: "Assessment",
                    items: [
                        { id: "aptitude", feature: "aptitude", title: "Aptitude Practice", desc: "Practice quantitative, logical, and CS fundamentals one question at a time.", icon: "trophy", href: "feature.html?feature=aptitude&cat=learning-practice" },
                        { id: "tech-prep", feature: "companyPrep", title: "Technical Interview Preparation", desc: "Follow company-aligned coding and CS preparation tracks.", icon: "building", href: "feature.html?feature=companyPrep&cat=learning-practice" }
                    ]
                }
            ]
        },
        "opportunities": {
            id: "opportunities",
            name: "Opportunities",
            icon: "jobs",
            shortDesc: "Discover opportunities that align with your skills and career goals.",
            groups: [
                {
                    title: "Jobs",
                    items: [
                        { id: "job-match", feature: "jobs", title: "Smart Job Matching", desc: "Evaluate how well your resume matches target job roles.", icon: "jobs", href: "feature.html?feature=jobs&cat=opportunities" },
                        { id: "job-recs", feature: "jobs", title: "Job Recommendations", desc: "See role recommendations prioritized by your strongest skill matches.", icon: "sparkles", href: "feature.html?feature=jobs&cat=opportunities&view=recommendations" }
                    ]
                },
                {
                    title: "Internships",
                    items: [
                        { id: "intern-match", feature: "internships", title: "Internship Matcher", desc: "Assess internship readiness and gaps before applying.", icon: "internships", href: "feature.html?feature=internships&cat=opportunities" },
                        { id: "intern-recs", feature: "internships", title: "Internship Recommendations", desc: "Explore entry-level internship paths suited to your profile.", icon: "internships", href: "feature.html?feature=internships&cat=opportunities&view=recommendations" }
                    ]
                },
                {
                    title: "Discover",
                    items: [
                        { id: "saved-opps", feature: "tracker", title: "Relevant Opportunities & Tracker", desc: "Save target roles and track application stages cleanly.", icon: "bookmark", href: "feature.html?feature=tracker&cat=opportunities" }
                    ]
                }
            ]
        },
        "interview-readiness": {
            id: "interview-readiness",
            name: "Interview & Career Readiness",
            icon: "interview",
            shortDesc: "Prepare confidently for interviews and real-world recruitment.",
            groups: [
                {
                    title: "Interview Practice",
                    items: [
                        { id: "ai-coach", feature: "interview", title: "AI Interview Coach", desc: "Guided one-question-at-a-time interview session with answer feedback.", icon: "interview", href: "feature.html?feature=interview&cat=interview-readiness" },
                        { id: "tech-interview", feature: "interview", title: "Technical Interview Preparation", desc: "Practice DSA, DBMS, OS, networking, and project questions.", icon: "practice", href: "feature.html?feature=interview&cat=interview-readiness&mode=technical" },
                        { id: "hr-interview", feature: "interview", title: "HR Interview Practice", desc: "Practice behavioral and STAR-format communication responses.", icon: "profile", href: "feature.html?feature=interview&cat=interview-readiness&mode=hr" }
                    ]
                },
                {
                    title: "Performance",
                    items: [
                        { id: "interview-feedback", feature: "assistant", title: "Interview Feedback & AI Mentor", desc: "Review interview readiness advice and ask targeted follow-up questions.", icon: "sparkles", href: "feature.html?feature=assistant&cat=interview-readiness" },
                        { id: "interview-readiness", feature: "companyPrep", title: "Interview Readiness Assessment", desc: "Benchmark readiness across rounds and company prep tracks.", icon: "trophy", href: "feature.html?feature=companyPrep&cat=interview-readiness" }
                    ]
                },
                {
                    title: "Career Preparation",
                    items: [
                        { id: "ir-simulation", feature: "simulation", title: "Career Simulation", desc: "Practice real workplace deliverables before technical interviews.", icon: "simulation", href: "feature.html?feature=simulation&cat=interview-readiness" }
                    ]
                }
            ]
        }
    };

    const CATEGORY_ORDER = [
        "career-intelligence",
        "resume-profile",
        "learning-practice",
        "opportunities",
        "interview-readiness"
    ];

    const FEATURE_DEFAULT_CATEGORY = {
        "career-analysis": "career-intelligence",
        dashboard: "career-intelligence",
        skills: "career-intelligence",
        nextskill: "career-intelligence",
        shortlist: "career-intelligence",
        simulation: "career-intelligence",
        resume: "resume-profile",
        ats: "resume-profile",
        truth: "resume-profile",
        resumeBuilder: "resume-profile",
        profile: "resume-profile",
        roadmap: "learning-practice",
        practice: "learning-practice",
        codingArena: "learning-practice",
        sqlStudio: "learning-practice",
        aptitude: "learning-practice",
        companyPrep: "learning-practice",
        jobs: "opportunities",
        internships: "opportunities",
        tracker: "opportunities",
        interview: "interview-readiness",
        assistant: "interview-readiness"
    };

    const FEATURE_LABELS = {
        "career-analysis": "Career Analysis",
        dashboard: "Career Dashboard",
        skills: "Skill Gap Analysis",
        nextskill: "What Should I Learn Next?",
        shortlist: "Shortlisting Gap Analyzer",
        simulation: "Career Simulation",
        resume: "AI Resume Analyzer",
        ats: "ATS Resume Friendliness Analyzer",
        truth: "Resume Truth Checker",
        resumeBuilder: "Resume Builder",
        roadmap: "Personalized Learning Roadmap",
        practice: "Coding & DSA Practice",
        codingArena: "Coding & SQL Arena",
        sqlStudio: "SQL Practice",
        aptitude: "Aptitude Practice",
        companyPrep: "Technical Interview Preparation",
        jobs: "Smart Job Matching",
        internships: "Internship Matcher",
        tracker: "Opportunities Tracker",
        interview: "AI Interview Coach",
        assistant: "AI Career Assistant"
    };

    function resolveCategoryForFeature(feature, requestedCat) {
        if (requestedCat && CATEGORIES[requestedCat]) return CATEGORIES[requestedCat];
        const fallbackId = FEATURE_DEFAULT_CATEGORY[feature] || "career-intelligence";
        return CATEGORIES[fallbackId];
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function renderBreadcrumb(items) {
        return `
            <nav class="cb-breadcrumb" aria-label="Breadcrumb">
                <ol>
                    ${items.map((item, idx) => {
                        const isLast = idx === items.length - 1;
                        return `<li>${isLast || !item.href
                            ? `<span aria-current="page">${escapeHtml(item.label)}</span>`
                            : `<a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`
                        }</li>`;
                    }).join("")}
                </ol>
            </nav>
        `;
    }

    window.CareerBridgeIA = {
        CATEGORIES,
        CATEGORY_ORDER,
        FEATURE_LABELS,
        resolveCategoryForFeature,
        renderBreadcrumb
    };

    /* ======================================================================
       Centralized Navigation History & Reusable Back Button (CareerBridgeNav)
       ====================================================================== */

    const STORAGE_KEY = "cb_nav_history_v2";
    const REPLACE_FLAG_KEY = "cb_nav_replace_flag";
    const MAX_STACK = 80;
    const PROTECTED_PATHS = new Set(["/profile.html", "/settings.html"]);
    const stateChangeListeners = new Set();

    let navState = { stack: [], index: -1 };
    let initialized = false;
    let isHandlingPopState = false;

    function genId() {
        return "cbn_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    }

    function canonicalUrl(rawUrl) {
        try {
            const u = new URL(rawUrl || window.location.href, window.location.origin);
            let pathname = u.pathname || "/index.html";
            if (pathname === "/" || pathname === "") pathname = "/index.html";
            return pathname + u.search + u.hash;
        } catch {
            return "/index.html";
        }
    }

    function getPathOnly(url) {
        try {
            const u = new URL(url, window.location.origin);
            let pathname = u.pathname || "/index.html";
            if (pathname === "/" || pathname === "") pathname = "/index.html";
            return pathname;
        } catch {
            return "/index.html";
        }
    }

    function isAuthenticated() {
        try {
            return localStorage.getItem("careerBridgeLoggedIn") === "true" &&
                Boolean(localStorage.getItem("careerBridgeCurrentUser"));
        } catch {
            return false;
        }
    }

    function isProtectedUrl(url) {
        return PROTECTED_PATHS.has(getPathOnly(url));
    }

    function getSameOriginReferrer() {
        try {
            if (!document.referrer) return null;
            const ref = new URL(document.referrer);
            if (ref.origin !== window.location.origin) return null;
            return canonicalUrl(ref.href);
        } catch {
            return null;
        }
    }

    function inferPageLabel(url) {
        try {
            const u = new URL(url, window.location.origin);
            const path = getPathOnly(url);
            const params = u.searchParams;
            if (path === "/index.html") return "Dashboard";
            if (path === "/explore.html") return "Explore";
            if (path === "/progress.html") return "My Progress";
            if (path === "/profile.html") return "Profile";
            if (path === "/settings.html") {
                if (u.hash === "#section-career") return "Career Preferences";
                if (u.hash === "#section-appearance") return "Appearance";
                if (u.hash === "#section-notifications") return "Notifications";
                if (u.hash === "#section-account") return "Account";
                return "Settings";
            }
            if (path === "/login.html") return "Sign in";
            if (path === "/signup.html") return "Create account";
            if (path === "/career-analysis.html") return "Career Analysis";
            if (path === "/category.html") {
                const catId = params.get("cat") || "career-intelligence";
                return (CATEGORIES[catId] && CATEGORIES[catId].name) || "Category";
            }
            if (path === "/feature.html") {
                const f = params.get("feature") || "resume";
                return FEATURE_LABELS[f] || "Workspace";
            }
        } catch {
            // fallback below
        }
        return document.title ? document.title.split("|")[0].trim() : "Previous page";
    }

    function readStoredNav() {
        try {
            const raw = sessionStorage.getItem(STORAGE_KEY);
            if (!raw) return { stack: [], index: -1 };
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.stack) && typeof parsed.index === "number") {
                return {
                    stack: parsed.stack.slice(-MAX_STACK),
                    index: Math.min(parsed.index, parsed.stack.length - 1)
                };
            }
        } catch {
            // ignore storage errors
        }
        return { stack: [], index: -1 };
    }

    function persistNav() {
        try {
            if (navState.stack.length > MAX_STACK) {
                const trim = navState.stack.length - MAX_STACK;
                navState.stack = navState.stack.slice(trim);
                navState.index = Math.max(0, navState.index - trim);
            }
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(navState));
        } catch {
            // ignore storage errors
        }
    }

    function consumeReplaceFlag() {
        try {
            const v = sessionStorage.getItem(REPLACE_FLAG_KEY);
            if (v) sessionStorage.removeItem(REPLACE_FLAG_KEY);
            return v === "1";
        } catch {
            return false;
        }
    }

    function init() {
        if (initialized) return;
        initialized = true;

        const currentUrl = canonicalUrl(window.location.href);
        const currentLabel = inferPageLabel(currentUrl);
        const hState = window.history.state || {};
        const stored = readStoredNav();
        const wasReplaced = consumeReplaceFlag();
        const refUrl = getSameOriginReferrer();

        if (hState.cbNavId) {
            // Refresh OR Browser Back / Forward across MPA pages
            const foundIdx = stored.stack.findIndex((item) => item && item.id === hState.cbNavId);
            if (foundIdx !== -1) {
                navState = stored;
                navState.index = foundIdx;
                navState.stack[foundIdx].url = currentUrl;
                persistNav();
                return;
            }
            // Stack missing (e.g. duplicated tab); rebuild clean entry keeping id
            navState = {
                stack: [{
                    id: hState.cbNavId,
                    url: currentUrl,
                    label: currentLabel,
                    isSubState: Boolean(hState.cbSubKey),
                    subKey: hState.cbSubKey || null,
                    subData: hState.cbSubData || null
                }],
                index: 0
            };
            persistNav();
            return;
        }

        // Brand new entry (no cbNavId in history.state)
        const id = genId();
        const entry = {
            id,
            url: currentUrl,
            label: currentLabel,
            isSubState: false,
            subKey: null,
            subData: null
        };

        if (wasReplaced) {
            // Replace current slot (e.g. auth redirect) without keeping gated entry
            navState = stored;
            if (navState.index >= 0 && navState.stack[navState.index]) {
                navState.stack[navState.index] = entry;
            } else {
                navState = { stack: [entry], index: 0 };
            }
        } else if (!refUrl) {
            // Direct URL access (address bar, bookmark, external site)
            navState = { stack: [entry], index: 0 };
        } else if (stored.stack.length === 0 && window.history.length <= 1) {
            // Opened in a brand new tab from a same-origin link
            navState = {
                stack: [
                    { id: genId(), url: refUrl, label: inferPageLabel(refUrl), virtual: true },
                    entry
                ],
                index: 1
            };
        } else {
            // Normal in-app link / redirect navigation
            navState = stored;
            const head = navState.index >= 0 ? navState.stack.slice(0, navState.index + 1) : [];
            const last = head[head.length - 1];
            if (last && last.url === currentUrl) {
                // Avoid duplicate consecutive entries
                entry.id = last.id;
                head[head.length - 1] = entry;
                navState = { stack: head, index: head.length - 1 };
            } else {
                // If stack was empty but referrer exists and browser history > 1
                if (head.length === 0 && refUrl !== currentUrl) {
                    head.push({ id: genId(), url: refUrl, label: inferPageLabel(refUrl), virtual: true });
                }
                head.push(entry);
                navState = { stack: head, index: head.length - 1 };
            }
        }

        persistNav();
        try {
            window.history.replaceState(
                { ...(window.history.state || {}), cbNavId: entry.id, cbIdx: navState.index },
                "",
                window.location.href
            );
        } catch {
            // ignore history API errors in restricted contexts
        }
    }

    function getCurrentEntry() {
        init();
        return navState.stack[navState.index] || null;
    }

    function pushSubState(subKey, subData, targetUrl, label) {
        init();
        const nextUrl = canonicalUrl(targetUrl || window.location.href);
        const cur = getCurrentEntry();
        if (cur && cur.subKey === subKey && cur.url === nextUrl &&
            JSON.stringify(cur.subData || null) === JSON.stringify(subData || null)) {
            return false;
        }

        const id = genId();
        const head = navState.index >= 0 ? navState.stack.slice(0, navState.index + 1) : [];
        const entry = {
            id,
            url: nextUrl,
            label: label || inferPageLabel(nextUrl),
            isSubState: true,
            subKey: subKey || null,
            subData: subData || null
        };
        head.push(entry);
        navState = { stack: head, index: head.length - 1 };
        persistNav();

        try {
            window.history.pushState(
                { cbNavId: id, cbIdx: navState.index, cbSubKey: entry.subKey, cbSubData: entry.subData },
                "",
                nextUrl
            );
        } catch {
            // ignore
        }
        updateAllBackButtons();
        return true;
    }

    function replaceSubState(subKey, subData, targetUrl, label) {
        init();
        const nextUrl = canonicalUrl(targetUrl || window.location.href);
        const cur = getCurrentEntry();
        const id = (cur && cur.id) || genId();
        const entry = {
            id,
            url: nextUrl,
            label: label || (cur && cur.label) || inferPageLabel(nextUrl),
            isSubState: Boolean(subKey),
            subKey: subKey || null,
            subData: subData || null
        };
        if (navState.index >= 0) {
            navState.stack[navState.index] = entry;
        } else {
            navState = { stack: [entry], index: 0 };
        }
        persistNav();

        try {
            window.history.replaceState(
                { cbNavId: id, cbIdx: navState.index, cbSubKey: entry.subKey, cbSubData: entry.subData },
                "",
                nextUrl
            );
        } catch {
            // ignore
        }
        updateAllBackButtons();
    }

    function getPreviousEntry() {
        init();
        const cur = getCurrentEntry();
        const curUrl = cur ? cur.url : canonicalUrl(window.location.href);
        const authed = isAuthenticated();

        for (let i = navState.index - 1; i >= 0; i--) {
            const candidate = navState.stack[i];
            if (!candidate) continue;
            if (!authed && isProtectedUrl(candidate.url)) continue;
            // Allow sub-state -> parent state even if same path (URL or subKey differs)
            if (candidate.url === curUrl &&
                (candidate.subKey || null) === (cur ? cur.subKey || null : null) &&
                JSON.stringify(candidate.subData || null) === JSON.stringify(cur ? cur.subData || null : null)) {
                continue;
            }
            return { entry: candidate, index: i };
        }
        return null;
    }

    function getFallbackDestination() {
        const curUrl = canonicalUrl(window.location.href);
        const path = getPathOnly(curUrl);
        let u;
        try {
            u = new URL(curUrl, window.location.origin);
        } catch {
            return null;
        }
        const params = u.searchParams;

        if (path === "/index.html") {
            return null;
        }
        if (path === "/explore.html" || path === "/progress.html" || path === "/profile.html" || path === "/category.html") {
            return { url: "index.html", label: "Dashboard" };
        }
        if (path === "/settings.html") {
            if (u.hash) {
                return { url: "settings.html", label: "Settings", isHashReset: true };
            }
            return isAuthenticated()
                ? { url: "profile.html", label: "Profile" }
                : { url: "index.html", label: "Dashboard" };
        }
        if (path === "/career-analysis.html") {
            const step = params.get("step");
            if (step && step !== "1") {
                return { url: "career-analysis.html", label: "Career Analysis", isSubReset: true };
            }
            return { url: "category.html?cat=career-intelligence", label: "Career Intelligence" };
        }
        if (path === "/feature.html") {
            const f = params.get("feature") || "resume";
            const cat = resolveCategoryForFeature(f, params.get("cat") || "");
            const problem = params.get("problem");
            const subtab = params.get("subtab");
            const view = params.get("view");
            const tab = params.get("tab");

            // Nested problem subtab (e.g. My Submissions) -> Problem statement
            if (problem && subtab && subtab !== "statement") {
                const next = new URLSearchParams(params);
                next.delete("subtab");
                return { url: "feature.html?" + next.toString(), label: "Problem" };
            }
            // Nested problem results -> Individual Problem
            if (problem && view === "results") {
                const next = new URLSearchParams(params);
                next.delete("view");
                return { url: "feature.html?" + next.toString(), label: "Individual Problem" };
            }
            // Directly opened Individual Problem -> Coding Practice list
            if (problem) {
                const next = new URLSearchParams();
                next.set("feature", f);
                next.set("cat", cat.id);
                return { url: "feature.html?" + next.toString(), label: FEATURE_LABELS[f] || "Coding Practice" };
            }
            // Directly opened report view (except jobs/internships ?view=recommendations from category)
            if (view === "report" || (tab && (f === "practice" || f === "codingArena") && tab !== "problems")) {
                const next = new URLSearchParams();
                next.set("feature", f);
                next.set("cat", cat.id);
                return { url: "feature.html?" + next.toString(), label: FEATURE_LABELS[f] || "Workspace" };
            }
            return { url: "category.html?cat=" + encodeURIComponent(cat.id), label: cat.name };
        }
        if (path === "/login.html" || path === "/signup.html") {
            return { url: "index.html", label: "Dashboard" };
        }
        return { url: "index.html", label: "Dashboard" };
    }

    function getBackTargetInfo() {
        const prev = getPreviousEntry();
        if (prev) {
            return {
                disabled: false,
                hasHistory: true,
                targetUrl: prev.entry.url,
                targetLabel: prev.entry.label || inferPageLabel(prev.entry.url),
                isDirectStep: prev.index === navState.index - 1 && !prev.entry.virtual
            };
        }
        const fallback = getFallbackDestination();
        if (fallback) {
            return {
                disabled: false,
                hasHistory: false,
                targetUrl: fallback.url,
                targetLabel: fallback.label,
                isDirectStep: false,
                fallback
            };
        }
        return {
            disabled: true,
            hasHistory: false,
            targetUrl: null,
            targetLabel: "Dashboard",
            isDirectStep: false
        };
    }

    function back() {
        init();
        const prev = getPreviousEntry();
        if (prev) {
            const canUseNativeHistoryBack =
                prev.index === navState.index - 1 &&
                !prev.entry.virtual &&
                window.history.length > 1;

            if (canUseNativeHistoryBack) {
                window.history.back();
                return;
            }
            navState.index = prev.index;
            persistNav();
            window.location.href = prev.entry.url.replace(/^\//, "");
            return;
        }

        const fallback = getFallbackDestination();
        if (!fallback) return;

        if (fallback.isHashReset) {
            window.location.hash = "";
            notifyStateChange(null, null, canonicalUrl(window.location.href), window.history.state);
            updateAllBackButtons();
            return;
        }

        window.location.href = fallback.url;
    }

    function replaceWith(url) {
        try {
            sessionStorage.setItem(REPLACE_FLAG_KEY, "1");
        } catch {
            // ignore
        }
        window.location.replace(url);
    }

    function onStateChange(fn) {
        if (typeof fn === "function") {
            stateChangeListeners.add(fn);
        }
        return function unsubscribe() {
            stateChangeListeners.delete(fn);
        };
    }

    function notifyStateChange(subKey, subData, url, rawState) {
        stateChangeListeners.forEach((fn) => {
            try {
                fn({ subKey, subData, url, state: rawState });
            } catch (err) {
                console.error("CareerBridgeNav state listener error:", err);
            }
        });
    }

    function getArrowLeftSvg() {
        if (window.CareerBridgeIcons && typeof window.CareerBridgeIcons.get === "function") {
            return window.CareerBridgeIcons.get("arrowLeft", 16);
        }
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>';
    }

    function renderBackButtonHTML(options = {}) {
        const info = getBackTargetInfo();
        const extraClass = options.className ? " " + escapeHtml(options.className) : "";
        const ariaLabel = info.disabled
            ? "Back (at Dashboard)"
            : "Back to " + info.targetLabel;
        const title = info.disabled
            ? "You are at the Dashboard"
            : "Back to " + info.targetLabel;

        return `
            <button
                type="button"
                class="cb-back-btn${extraClass}"
                data-cb-back
                aria-label="${escapeHtml(ariaLabel)}"
                title="${escapeHtml(title)}"
                ${info.disabled ? 'disabled aria-disabled="true"' : ""}
            >
                <span class="cb-back-icon" aria-hidden="true">${getArrowLeftSvg()}</span>
                <span class="cb-back-label">Back</span>
            </button>
        `;
    }

    function wireBackButtons(scope) {
        const root = scope || document;
        root.querySelectorAll("[data-cb-back], [data-cb-back-action]").forEach((btn) => {
            if (btn.dataset.cbBackWired === "1") return;
            btn.dataset.cbBackWired = "1";
            btn.addEventListener("click", function (e) {
                e.preventDefault();
                if (btn.disabled || btn.getAttribute("aria-disabled") === "true") return;
                back();
            });
        });
        updateAllBackButtons();
    }

    function updateAllBackButtons() {
        const info = getBackTargetInfo();
        document.querySelectorAll("[data-cb-back]").forEach((btn) => {
            if (info.disabled) {
                btn.disabled = true;
                btn.setAttribute("aria-disabled", "true");
                btn.setAttribute("aria-label", "Back (at Dashboard)");
                btn.setAttribute("title", "You are at the Dashboard");
            } else {
                btn.disabled = false;
                btn.removeAttribute("aria-disabled");
                btn.setAttribute("aria-label", "Back to " + info.targetLabel);
                btn.setAttribute("title", "Back to " + info.targetLabel);
            }
        });
    }

    function resolveContainer(target) {
        if (!target) return null;
        if (typeof target === "string") return document.querySelector(target);
        return target;
    }

    function mountBackButton(target, options = {}) {
        const el = resolveContainer(target);
        if (!el) return null;
        el.innerHTML = renderBackButtonHTML(options);
        wireBackButtons(el);
        return el.querySelector("[data-cb-back]");
    }

    function mountPageNav(target, breadcrumbItems, options = {}) {
        const el = resolveContainer(target);
        if (!el) return null;
        const bcHtml = Array.isArray(breadcrumbItems) && breadcrumbItems.length
            ? renderBreadcrumb(breadcrumbItems)
            : "";
        el.innerHTML = `
            <div class="cb-page-nav${options.className ? " " + escapeHtml(options.className) : ""}">
                ${renderBackButtonHTML(options)}
                ${bcHtml}
            </div>
        `;
        wireBackButtons(el);
        return el;
    }

    window.addEventListener("popstate", function (event) {
        if (isHandlingPopState) return;
        isHandlingPopState = true;
        try {
            init();
            const st = event.state || {};
            const currentUrl = canonicalUrl(window.location.href);

            if (st.cbNavId) {
                const idx = navState.stack.findIndex((item) => item && item.id === st.cbNavId);
                if (idx !== -1) {
                    navState.index = idx;
                    persistNav();
                }
                updateAllBackButtons();
                notifyStateChange(st.cbSubKey || null, st.cbSubData || null, currentUrl, st);
            } else {
                // e.g. native hash navigation with null state
                const id = genId();
                const head = navState.index >= 0 ? navState.stack.slice(0, navState.index + 1) : [];
                const last = head[head.length - 1];
                if (!last || last.url !== currentUrl) {
                    const entry = {
                        id,
                        url: currentUrl,
                        label: inferPageLabel(currentUrl),
                        isSubState: Boolean(window.location.hash),
                        subKey: window.location.hash ? "hash" : null,
                        subData: window.location.hash ? { hash: window.location.hash } : null
                    };
                    head.push(entry);
                    navState = { stack: head, index: head.length - 1 };
                    persistNav();
                    try {
                        window.history.replaceState(
                            { cbNavId: id, cbIdx: navState.index, cbSubKey: entry.subKey, cbSubData: entry.subData },
                            "",
                            window.location.href
                        );
                    } catch {
                        // ignore
                    }
                }
                updateAllBackButtons();
                notifyStateChange(
                    window.location.hash ? "hash" : null,
                    window.location.hash ? { hash: window.location.hash } : null,
                    currentUrl,
                    window.history.state
                );
            }
        } finally {
            isHandlingPopState = false;
        }
    });

    window.addEventListener("pageshow", function (event) {
        if (event.persisted) {
            const st = window.history.state || {};
            const stored = readStoredNav();
            if (st.cbNavId) {
                const idx = stored.stack.findIndex((item) => item && item.id === st.cbNavId);
                if (idx !== -1) {
                    navState = stored;
                    navState.index = idx;
                    persistNav();
                }
            }
            updateAllBackButtons();
        }
    });

    // Initialize immediately on script execution
    init();

    document.addEventListener("DOMContentLoaded", function () {
        wireBackButtons(document);
    });

    window.CareerBridgeNav = {
        init,
        back,
        replaceWith,
        pushSubState,
        replaceSubState,
        onStateChange,
        getPreviousEntry,
        getFallbackDestination,
        getBackTargetInfo,
        canGoBack: function () { return !getBackTargetInfo().disabled; },
        renderBackButtonHTML,
        mountBackButton,
        mountPageNav,
        wireBackButtons,
        updateAllBackButtons,
        canonicalUrl
    };
})();
