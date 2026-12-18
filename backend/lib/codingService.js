// ============================================================
// Career Bridge — CODING PLATFORM SERVICE
// Problem library, daily challenge, submissions, streaks,
// topic breakdown, activity calendar & external coding profiles.
// ============================================================

const fs = require("fs");
const path = require("path");
const store = require("./store");

const PROBLEMS_PATH = path.join(__dirname, "..", "data", "problems.json");
let cachedProblems = null;

function loadProblems() {
    if (!cachedProblems) {
        const raw = fs.readFileSync(PROBLEMS_PATH, "utf8");
        cachedProblems = JSON.parse(raw);
    }
    return cachedProblems;
}

function getProblemById(id) {
    return loadProblems().find((p) => p.id === id) || null;
}

function toPublicProblem(p) {
    const { cases, ...rest } = p;
    return {
        ...rest,
        examples: (cases || []).slice(0, 2).map((c) => ({
            input: c.input || c.setupSql || "",
            expectedOutput: c.expectedOutput || ""
        })),
        totalCases: (cases || []).length,
        hiddenCases: Math.max(0, (cases || []).length - 2),
        isSql: p.topic === "SQL" || p.category === "SQL & Databases"
    };
}

function getDailyChallenge(dateStr = new Date().toISOString().slice(0, 10)) {
    const problems = loadProblems();
    // Deterministic hash of YYYY-MM-DD
    let hash = 0;
    for (let i = 0; i < dateStr.length; i++) {
        hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
    }
    const chosen = problems[hash % problems.length];
    return {
        date: dateStr,
        problem: toPublicProblem(chosen)
    };
}

function computeStreaks(activityCalendar) {
    const dates = Object.keys(activityCalendar || {})
        .filter((d) => Number(activityCalendar[d]) > 0)
        .sort();
    if (!dates.length) return { currentStreak: 0, longestStreak: 0 };

    const toDayNum = (iso) => Math.floor(new Date(`${iso}T00:00:00Z`).getTime() / 86400000);
    let longest = 1;
    let run = 1;
    for (let i = 1; i < dates.length; i++) {
        if (toDayNum(dates[i]) - toDayNum(dates[i - 1]) === 1) {
            run++;
            if (run > longest) longest = run;
        } else {
            run = 1;
        }
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const todayNum = toDayNum(todayIso);
    const lastNum = toDayNum(dates[dates.length - 1]);
    let current = 0;
    if (todayNum - lastNum <= 1) {
        current = 1;
        for (let i = dates.length - 2; i >= 0; i--) {
            if (toDayNum(dates[i + 1]) - toDayNum(dates[i]) === 1) {
                current++;
            } else {
                break;
            }
        }
    }
    return { currentStreak: current, longestStreak: longest };
}

async function getUserCodingProgress(userId) {
    const uid = userId || "guest";
    const doc = (await store.getDoc("codingProgress", uid)) || {
        userId: uid,
        solvedIds: [],
        attemptedIds: [],
        bookmarks: [],
        activityCalendar: {},
        totalSubmissions: 0,
        acceptedSubmissions: 0,
        recentAttempts: []
    };

    const problems = loadProblems();
    const byId = new Map(problems.map((p) => [p.id, p]));
    const solvedSet = new Set(doc.solvedIds || []);

    const difficulty = { Easy: 0, Medium: 0, Hard: 0 };
    const topicProgress = {};
    for (const p of problems) {
        if (!topicProgress[p.topic]) {
            topicProgress[p.topic] = { total: 0, solved: 0 };
        }
        topicProgress[p.topic].total++;
        if (solvedSet.has(p.id)) {
            difficulty[p.difficulty] = (difficulty[p.difficulty] || 0) + 1;
            topicProgress[p.topic].solved++;
        }
    }

    const totalSubs = Number(doc.totalSubmissions || 0);
    const acceptedSubs = Number(doc.acceptedSubmissions || 0);
    const acceptanceRate = totalSubs > 0 ? Math.round((acceptedSubs / totalSubs) * 100) : 0;
    const streaks = computeStreaks(doc.activityCalendar || {});

    const recentProblems = (doc.recentAttempts || [])
        .map((id) => byId.get(id))
        .filter(Boolean)
        .slice(0, 8)
        .map((p) => ({ id: p.id, title: p.title, difficulty: p.difficulty, topic: p.topic, solved: solvedSet.has(p.id) }));

    return {
        totalProblems: problems.length,
        solvedCount: solvedSet.size,
        attemptedCount: (doc.attemptedIds || []).length,
        solvedIds: [...solvedSet],
        attemptedIds: doc.attemptedIds || [],
        bookmarks: doc.bookmarks || [],
        difficultyBreakdown: difficulty,
        topicProgress,
        totalSubmissions: totalSubs,
        acceptedSubmissions: acceptedSubs,
        acceptanceRate,
        currentStreak: streaks.currentStreak,
        longestStreak: streaks.longestStreak,
        activityCalendar: doc.activityCalendar || {},
        recentProblems
    };
}

async function recordSubmission({ userId, problemId, language, code, verdict, passedCount, totalCases, time, memory }) {
    const uid = userId || "guest";
    const today = new Date().toISOString().slice(0, 10);

    const sub = await store.addDoc("codingSubmissions", {
        userId: uid,
        problemId,
        language,
        code: String(code || "").slice(0, 20000),
        verdict,
        passedCount,
        totalCases,
        time: time || null,
        memory: memory || null
    });

    const existing = (await store.getDoc("codingProgress", uid)) || {
        userId: uid,
        solvedIds: [],
        attemptedIds: [],
        bookmarks: [],
        activityCalendar: {},
        totalSubmissions: 0,
        acceptedSubmissions: 0,
        recentAttempts: []
    };

    const solvedSet = new Set(existing.solvedIds || []);
    const attemptedSet = new Set(existing.attemptedIds || []);
    attemptedSet.add(problemId);
    if (verdict === "Accepted") {
        solvedSet.add(problemId);
    }

    const cal = { ...(existing.activityCalendar || {}) };
    cal[today] = (Number(cal[today]) || 0) + 1;

    const recent = [problemId, ...(existing.recentAttempts || []).filter((id) => id !== problemId)].slice(0, 15);

    await store.setDoc("codingProgress", uid, {
        userId: uid,
        solvedIds: [...solvedSet],
        attemptedIds: [...attemptedSet],
        bookmarks: existing.bookmarks || [],
        activityCalendar: cal,
        totalSubmissions: Number(existing.totalSubmissions || 0) + 1,
        acceptedSubmissions: Number(existing.acceptedSubmissions || 0) + (verdict === "Accepted" ? 1 : 0),
        recentAttempts: recent
    });

    return sub;
}

async function toggleBookmark(userId, problemId) {
    const uid = userId || "guest";
    const existing = (await store.getDoc("codingProgress", uid)) || {
        userId: uid,
        solvedIds: [],
        attemptedIds: [],
        bookmarks: [],
        activityCalendar: {},
        totalSubmissions: 0,
        acceptedSubmissions: 0,
        recentAttempts: []
    };
    const set = new Set(existing.bookmarks || []);
    let bookmarked = false;
    if (set.has(problemId)) {
        set.delete(problemId);
    } else {
        set.add(problemId);
        bookmarked = true;
    }
    await store.setDoc("codingProgress", uid, { bookmarks: [...set] });
    return { bookmarked, bookmarks: [...set] };
}

async function getUserSubmissions(userId, problemId = "") {
    const uid = userId || "guest";
    const list = await store.listByUser("codingSubmissions", uid, 100);
    return problemId ? list.filter((s) => s.problemId === problemId) : list;
}

// ============================================================
// EXTERNAL CODING PROFILES (keyless public stats + manual fallback)
// ============================================================

async function fetchLeetCodePublicStats(username) {
    const clean = String(username || "").trim().replace(/^https?:\/\/(www\.)?leetcode\.com\/(u\/)?/i, "").replace(/\/+$/, "");
    if (!clean) return null;
    try {
        const res = await fetch("https://leetcode.com/graphql", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Referer": "https://leetcode.com"
            },
            body: JSON.stringify({
                query: `query getUserProfile($username: String!) {
                    matchedUser(username: $username) {
                        username
                        profile { ranking reputation }
                        submitStatsGlobal { acSubmissionNum { difficulty count } }
                    }
                }`,
                variables: { username: clean }
            }),
            signal: AbortSignal.timeout(8000)
        });
        if (!res.ok) return { username: clean, url: `https://leetcode.com/u/${clean}/`, status: "unreachable" };
        const json = await res.json();
        const user = json?.data?.matchedUser;
        if (!user) return { username: clean, url: `https://leetcode.com/u/${clean}/`, status: "not_found" };
        const counts = {};
        for (const item of user.submitStatsGlobal?.acSubmissionNum || []) {
            counts[item.difficulty] = item.count;
        }
        return {
            username: user.username,
            url: `https://leetcode.com/u/${user.username}/`,
            status: "synced",
            source: "LeetCode public GraphQL",
            ranking: user.profile?.ranking || null,
            solvedTotal: counts.All ?? null,
            easy: counts.Easy ?? null,
            medium: counts.Medium ?? null,
            hard: counts.Hard ?? null,
            syncedAt: new Date().toISOString()
        };
    } catch (err) {
        return { username: clean, url: `https://leetcode.com/u/${clean}/`, status: "manual_fallback", error: err.message };
    }
}

async function fetchGitHubPublicStats(username) {
    const clean = String(username || "").trim().replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/+$/, "");
    if (!clean) return null;
    try {
        const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`, {
            headers: { "User-Agent": "CareerBridgePro/1.0", Accept: "application/vnd.github+json" },
            signal: AbortSignal.timeout(7000)
        });
        if (!res.ok) return { username: clean, url: `https://github.com/${clean}`, status: res.status === 404 ? "not_found" : "manual_fallback" };
        const data = await res.json();
        return {
            username: data.login,
            url: data.html_url,
            status: "synced",
            source: "GitHub public REST API",
            publicRepos: data.public_repos,
            followers: data.followers,
            syncedAt: new Date().toISOString()
        };
    } catch (err) {
        return { username: clean, url: `https://github.com/${clean}`, status: "manual_fallback", error: err.message };
    }
}

function buildDirectProfileInfo(platform, username, manualSolved, manualRating) {
    const clean = String(username || "").trim().replace(/^https?:\/\/[^/]+\/(users\/|profile\/)?/i, "").replace(/\/+$/, "");
    if (!clean) return null;
    const urlTemplates = {
        codechef: `https://www.codechef.com/users/${clean}`,
        geeksforgeeks: `https://www.geeksforgeeks.org/user/${clean}/`,
        hackerrank: `https://www.hackerrank.com/profile/${clean}`,
        hackerearth: `https://www.hackerearth.com/@${clean}`
    };
    return {
        username: clean,
        url: urlTemplates[platform] || "",
        status: "manual_tracking",
        source: "Direct link + user-tracked stats (public keyless API unavailable)",
        manualSolved: manualSolved !== undefined && manualSolved !== "" ? Number(manualSolved) : null,
        manualRating: manualRating !== undefined && manualRating !== "" ? String(manualRating) : "",
        updatedAt: new Date().toISOString()
    };
}

module.exports = {
    loadProblems,
    getProblemById,
    toPublicProblem,
    getDailyChallenge,
    getUserCodingProgress,
    recordSubmission,
    toggleBookmark,
    getUserSubmissions,
    fetchLeetCodePublicStats,
    fetchGitHubPublicStats,
    buildDirectProfileInfo
};
