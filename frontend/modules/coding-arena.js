/* ==========================================================================
   Career Bridge — Coding & DSA Practice Platform & SQL Practice Studio
   Supports Python, JavaScript, C, C++, Java, and SQL (SQLite WASM)
   ========================================================================== */

(function () {
    "use strict";

    const esc = (v) =>
        String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    const api = (url, opts) =>
        typeof window.cbApiFetch === "function" ? window.cbApiFetch(url, opts) : window.cbTransportFetch(url, opts);

    const STARTERS = {
        python: "# Write your Python 3 solution here\nimport sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    # ...\n\nif __name__ == '__main__':\n    solve()\n",
        javascript: "// Write your JavaScript (Node.js) solution here\nconst fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n// console.log(...);\n",
        c: "#include <stdio.h>\n\nint main(void) {\n    // Write your C solution here\n    return 0;\n}\n",
        cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // Write your C++ solution here\n    return 0;\n}\n",
        java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java solution here\n    }\n}\n",
        sql: "-- Write your SQLite query here\nSELECT * FROM Employees;\n"
    };

    const SQL_STUDIO_PRESETS = {
        employees: {
            label: "Employees & Departments",
            schema:
                "CREATE TABLE Departments (id INTEGER PRIMARY KEY, dept_name TEXT, budget INTEGER);\n" +
                "CREATE TABLE Employees (id INTEGER PRIMARY KEY, name TEXT, dept_id INTEGER, salary INTEGER, hired_year INTEGER);\n" +
                "INSERT INTO Departments VALUES (1,'Engineering',500000),(2,'Data',350000),(3,'Product',250000);\n" +
                "INSERT INTO Employees VALUES (1,'Aarav',1,98000,2023),(2,'Diya',2,92000,2022),(3,'Kabir',1,84000,2024),(4,'Meera',2,105000,2021),(5,'Rohan',3,76000,2024);",
            sampleQuery:
                "SELECT d.dept_name, COUNT(e.id) AS staff, ROUND(AVG(e.salary)) AS avg_salary\nFROM Departments d\nLEFT JOIN Employees e ON e.dept_id = d.id\nGROUP BY d.id\nORDER BY avg_salary DESC;"
        },
        ecommerce: {
            label: "E-Commerce Customers & Orders",
            schema:
                "CREATE TABLE Customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);\n" +
                "CREATE TABLE Orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER, status TEXT, order_date TEXT);\n" +
                "INSERT INTO Customers VALUES (1,'Ananya','Bengaluru'),(2,'Vikram','Hyderabad'),(3,'Sana','Pune'),(4,'Dev','Chennai');\n" +
                "INSERT INTO Orders VALUES (101,1,1200,'completed','2026-01-05'),(102,1,850,'completed','2026-01-14'),(103,2,499,'cancelled','2026-01-16'),(104,3,2300,'completed','2026-02-01');",
            sampleQuery:
                "SELECT c.name, c.city, COALESCE(SUM(CASE WHEN o.status='completed' THEN o.amount ELSE 0 END), 0) AS total_spent\nFROM Customers c\nLEFT JOIN Orders o ON c.id = o.customer_id\nGROUP BY c.id\nORDER BY total_spent DESC;"
        }
    };

    let monacoLoader = null;
    function loadMonaco() {
        if (monacoLoader) return monacoLoader;
        monacoLoader = new Promise((resolve, reject) => {
            if (window.monaco) return resolve(window.monaco);
            const script = document.createElement("script");
            script.src = "./coding-monaco/loader.js";
            script.onerror = reject;
            script.onload = () => {
                window.require.config({ paths: { vs: "./coding-monaco" } });
                window.require(["vs/editor/editor.main"], () => resolve(window.monaco), reject);
            };
            document.head.appendChild(script);
        });
        return monacoLoader;
    }

    function monacoLang(lang) {
        if (lang === "cpp" || lang === "c") return "cpp";
        if (lang === "java") return "java";
        if (lang === "javascript") return "javascript";
        if (lang === "sql") return "sql";
        return "python";
    }

    function render(container, opts = {}) {
        const initialParams = new URLSearchParams(window.location.search);
        const initialTabParam = initialParams.get("tab");
        const defaultTab = opts.tab || "problems";
        const resolvedInitialTab = initialTabParam && ["problems", "sql", "progress", "profiles"].includes(initialTabParam)
            ? initialTabParam
            : defaultTab;

        const state = {
            tab: resolvedInitialTab,
            defaultTab,
            problems: [],
            filtered: [],
            facets: { topics: [], categories: [], companies: [] },
            daily: null,
            progress: null,
            selected: null,
            language: "python",
            drafts: new Map(),
            customInputs: new Map(),
            lastConsoleHtml: new Map(),
            sqlDrafts: new Map(),
            sqlMode: initialParams.get("sqlMode") === "sandbox" ? "sandbox" : "challenges",
            editor: null,
            bookmarksOnly: false,
            leftSubTab: initialParams.get("subtab") === "submissions" ? "submissions" : "statement",
            activeView: initialParams.get("view") === "results" ? "results" : null
        };

        const DEFAULT_CONSOLE_HTML = '<p class="insight-muted">Write code and click <strong>Run Code</strong> to test custom input, or <strong>Submit</strong> to evaluate sample &amp; hidden test cases.</p>';

        function buildArenaUrl(overrides = {}) {
            const sp = new URLSearchParams(window.location.search);
            const t = overrides.tab !== undefined ? overrides.tab : state.tab;
            if (t && t !== state.defaultTab) sp.set("tab", t);
            else sp.delete("tab");

            const prob = overrides.problem !== undefined ? overrides.problem : (state.selected ? state.selected.id : null);
            if (prob && t === "problems") sp.set("problem", prob);
            else sp.delete("problem");

            const subtab = overrides.subtab !== undefined ? overrides.subtab : state.leftSubTab;
            if (prob && t === "problems" && subtab && subtab !== "statement") sp.set("subtab", subtab);
            else sp.delete("subtab");

            const view = overrides.view !== undefined ? overrides.view : state.activeView;
            if (prob && t === "problems" && view === "results") sp.set("view", "results");
            else sp.delete("view");

            const sqlM = overrides.sqlMode !== undefined ? overrides.sqlMode : state.sqlMode;
            if (t === "sql" && sqlM && sqlM !== "challenges") sp.set("sqlMode", sqlM);
            else sp.delete("sqlMode");

            return "feature.html?" + sp.toString();
        }

        function syncArenaBreadcrumb() {
            if (typeof window.cbUpdateFeatureBreadcrumb !== "function") return;
            if (state.tab === "problems" && state.selected) {
                const probHref = buildArenaUrl({ tab: "problems", problem: state.selected.id, subtab: "statement", view: null });
                if (state.activeView === "results") {
                    window.cbUpdateFeatureBreadcrumb([
                        { label: state.selected.title, href: probHref },
                        { label: "Submission Results" }
                    ]);
                } else if (state.leftSubTab === "submissions") {
                    window.cbUpdateFeatureBreadcrumb([
                        { label: state.selected.title, href: probHref },
                        { label: "My Submissions" }
                    ]);
                } else {
                    window.cbUpdateFeatureBreadcrumb([{ label: state.selected.title }]);
                }
                return;
            }
            const tabLabels = {
                problems: null,
                sql: state.defaultTab === "sql" ? null : "SQL Studio",
                progress: "Progress & Streak",
                profiles: "External Profiles"
            };
            const extra = tabLabels[state.tab];
            window.cbUpdateFeatureBreadcrumb(extra ? [{ label: extra }] : []);
        }

        container.innerHTML = `
            <div class="resume-feature cb-arena-shell">
                <div class="resume-header cb-arena-header">
                    <div>
                        <span class="result-label">Coding & DSA Practice Platform</span>
                        <h1>Coding &amp; SQL Arena</h1>
                        <p>Solve DSA, programming fundamentals, company-oriented challenges, and real SQL queries with genuine execution.</p>
                    </div>
                    <div class="cb-arena-tabs" role="tablist" aria-label="Coding platform sections">
                        <button type="button" class="btn btn-sm ${state.tab === "problems" ? "btn-primary" : "btn-secondary"}" data-arena-tab="problems">Problems</button>
                        <button type="button" class="btn btn-sm ${state.tab === "sql" ? "btn-primary" : "btn-secondary"}" data-arena-tab="sql">SQL Studio</button>
                        <button type="button" class="btn btn-sm ${state.tab === "progress" ? "btn-primary" : "btn-secondary"}" data-arena-tab="progress">Progress &amp; Streak</button>
                        <button type="button" class="btn btn-sm ${state.tab === "profiles" ? "btn-primary" : "btn-secondary"}" data-arena-tab="profiles">External Profiles</button>
                    </div>
                </div>
                <div id="cbArenaBody">
                    <div class="analysis-loading"><p class="loading-note">Loading coding problems and progress...</p></div>
                </div>
            </div>
        `;

        const bodyEl = container.querySelector("#cbArenaBody");
        const tabButtons = container.querySelectorAll("[data-arena-tab]");

        function setTab(tab, tabOpts = {}) {
            const prevTab = state.tab;
            if (state.selected && prevTab === "problems" && tab !== "problems") {
                state.drafts.set(`${state.selected.id}:${state.language}`, getEditorValue());
            }
            if (tab !== "problems") {
                state.selected = null;
                state.activeView = null;
            }
            if (tab === "sql" && prevTab !== "sql" && tabOpts.pushHistory) {
                state.sqlMode = "challenges";
            }
            state.tab = tab;
            tabButtons.forEach((b) => {
                const active = b.getAttribute("data-arena-tab") === tab;
                b.classList.toggle("btn-primary", active);
                b.classList.toggle("btn-secondary", !active);
            });
            if (state.editor && tab !== "problems") {
                state.editor.dispose();
                state.editor = null;
            }
            if (tabOpts.pushHistory && window.CareerBridgeNav && prevTab !== tab) {
                const tabTitleMap = {
                    problems: "Problems",
                    sql: "SQL Studio",
                    progress: "Progress & Streak",
                    profiles: "External Profiles"
                };
                window.CareerBridgeNav.pushSubState(
                    "arena-tab",
                    { tab, sqlMode: tab === "sql" ? state.sqlMode : undefined },
                    buildArenaUrl({ tab, problem: null, subtab: null, view: null, sqlMode: tab === "sql" ? state.sqlMode : null }),
                    tabTitleMap[tab] || "Coding & DSA Practice"
                );
            }
            syncArenaBreadcrumb();
            if (tab === "problems") renderProblemsView();
            else if (tab === "sql") renderSqlStudioView();
            else if (tab === "progress") renderProgressView();
            else if (tab === "profiles") renderExternalProfilesView();
        }

        tabButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                const nextTab = btn.getAttribute("data-arena-tab");
                if (nextTab === state.tab && !(nextTab === "problems" && state.selected)) return;
                if (nextTab === "problems" && state.selected) {
                    state.drafts.set(`${state.selected.id}:${state.language}`, getEditorValue());
                    state.selected = null;
                    state.activeView = null;
                    if (window.CareerBridgeNav) {
                        window.CareerBridgeNav.pushSubState(
                            "arena-tab",
                            { tab: "problems" },
                            buildArenaUrl({ tab: "problems", problem: null, subtab: null, view: null }),
                            "Problems"
                        );
                    }
                    syncArenaBreadcrumb();
                    renderProblemsExplorer();
                    return;
                }
                setTab(nextTab, { pushHistory: true });
            });
        });

        async function loadInitialData() {
            try {
                const [probRes, dailyRes, progRes] = await Promise.all([
                    api("/api/coding/problems"),
                    api("/api/coding/daily"),
                    api("/api/coding/progress")
                ]);
                const probData = await probRes.json();
                const dailyData = await dailyRes.json();
                const progData = await progRes.json();

                state.problems = probData.problems || [];
                state.facets = probData.facets || { topics: [], categories: [], companies: [] };
                state.daily = dailyData.problem ? dailyData : null;
                state.progress = progData.data || null;

                const requestedId = new URLSearchParams(window.location.search).get("problem");
                if (requestedId) {
                    state.selected = state.problems.find((p) => p.id === requestedId) || null;
                } else {
                    state.selected = null;
                }
                const track = new URLSearchParams(window.location.search).get("track");
                if (track === "dsa") {
                    state.activeCategoryFilter = "Data Structures & Algorithms";
                }
                setTab(state.tab, { pushHistory: false });
            } catch (err) {
                bodyEl.innerHTML = `<div class="error-box"><h3>Unable to load Coding Arena</h3><p>${esc(err.message)}</p></div>`;
            }
        }

        function getEditorValue() {
            if (state.editor) return state.editor.getValue();
            const ta = bodyEl.querySelector("#cbCodeFallback");
            return ta ? ta.value : "";
        }

        function setEditorValue(code, lang) {
            if (state.editor) {
                state.editor.setValue(code);
                if (window.monaco) {
                    window.monaco.editor.setModelLanguage(state.editor.getModel(), monacoLang(lang));
                }
            } else {
                const ta = bodyEl.querySelector("#cbCodeFallback");
                if (ta) ta.value = code;
            }
        }

        function renderProblemsView() {
            if (state.selected) {
                renderProblemWorkspace();
            } else {
                renderProblemsExplorer();
            }
        }

        function renderProblemsExplorer() {
            if (state.editor) {
                state.editor.dispose();
                state.editor = null;
            }
            const solvedSet = new Set(state.progress?.solvedIds || []);
            const bookmarkSet = new Set(state.progress?.bookmarks || []);
            const daily = state.daily;
            const activeTopic = state.activeTopic || "";
            const activeCat = state.activeCategoryFilter || "";

            bodyEl.innerHTML = `
                <div class="cb-category-context" style="margin-bottom:16px;">
                    <div><span>Solved:</span><strong>${solvedSet.size} / ${state.problems.length}</strong></div>
                    <div><span>Streak:</span><strong>${state.progress?.currentStreak || 0} day(s)</strong></div>
                    ${daily ? `<div><span>Daily Challenge:</span><button type="button" id="cbSolveDailyBtn" class="btn btn-ghost btn-sm" style="padding:2px 8px;">${esc(daily.problem.title)} →</button></div>` : ""}
                </div>

                <div class="cb-topic-pills" role="group" aria-label="Filter by topic">
                    <button type="button" class="cb-topic-pill ${!activeTopic && !activeCat ? "is-active" : ""}" data-topic-pill="">All Topics</button>
                    ${(state.facets.topics || []).map((t) => `
                        <button type="button" class="cb-topic-pill ${activeTopic === t ? "is-active" : ""}" data-topic-pill="${esc(t)}">${esc(t)}</button>
                    `).join("")}
                </div>

                <div class="card cb-filter-bar">
                    <input id="cbSearch" class="input" value="${esc(state.searchQuery || "")}" placeholder="Search problem title or company..." />
                    <select id="cbDifficulty" class="select">
                        <option value="">All Levels</option>
                        <option value="Easy" ${state.diffFilter === "Easy" ? "selected" : ""}>Easy</option>
                        <option value="Medium" ${state.diffFilter === "Medium" ? "selected" : ""}>Medium</option>
                        <option value="Hard" ${state.diffFilter === "Hard" ? "selected" : ""}>Hard</option>
                    </select>
                    <label class="cb-bookmark-filter">
                        <input type="checkbox" id="cbBookmarkFilter" ${state.bookmarksOnly ? "checked" : ""}>
                        <span>Bookmarks only</span>
                    </label>
                </div>

                <div class="card" style="padding:0;overflow:hidden;">
                    <div id="cbProblemRows"></div>
                </div>
            `;

            const searchEl = bodyEl.querySelector("#cbSearch");
            const diffEl = bodyEl.querySelector("#cbDifficulty");
            const bmEl = bodyEl.querySelector("#cbBookmarkFilter");
            const rowsEl = bodyEl.querySelector("#cbProblemRows");

            if (daily) {
                bodyEl.querySelector("#cbSolveDailyBtn")?.addEventListener("click", () => {
                    openProblem(daily.problem, { pushHistory: true });
                });
            }

            bodyEl.querySelectorAll("[data-topic-pill]").forEach((pill) => {
                pill.addEventListener("click", () => {
                    state.activeTopic = pill.getAttribute("data-topic-pill");
                    state.activeCategoryFilter = "";
                    renderProblemsExplorer();
                });
            });

            function drawRows() {
                state.searchQuery = searchEl.value.trim();
                state.diffFilter = diffEl.value;
                state.bookmarksOnly = bmEl.checked;
                const q = state.searchQuery.toLowerCase();

                const list = state.problems.filter((p) => {
                    if (state.activeCategoryFilter && p.category !== state.activeCategoryFilter) return false;
                    if (state.activeTopic && p.topic !== state.activeTopic) return false;
                    if (state.diffFilter && p.difficulty !== state.diffFilter) return false;
                    if (state.bookmarksOnly && !bookmarkSet.has(p.id)) return false;
                    if (q) {
                        const hay = `${p.title} ${p.topic} ${p.category} ${(p.companies || []).join(" ")}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                    }
                    return true;
                });

                if (!list.length) {
                    rowsEl.innerHTML = `<div style="padding:24px;"><p class="insight-muted">No problems match your filters.</p></div>`;
                    return;
                }

                rowsEl.innerHTML = list.map((p) => {
                    const solved = solvedSet.has(p.id);
                    const diffCls = p.difficulty === "Easy" ? "chip-success" : p.difficulty === "Medium" ? "chip-warning" : "chip-danger";
                    return `
                        <div class="cb-problem-table-row" data-open-prob="${esc(p.id)}" role="button" tabindex="0">
                            <div>
                                <strong>${solved ? "✓ " : ""}${esc(p.title)}</strong>
                                <div class="insight-muted" style="font-size:13px;">${esc(p.topic)}</div>
                            </div>
                            <div class="cb-tags-row">
                                <span class="chip ${diffCls}">${esc(p.difficulty)}</span>
                                <span class="insight-muted" style="font-size:13px;">Solve →</span>
                            </div>
                        </div>
                    `;
                }).join("");

                rowsEl.querySelectorAll("[data-open-prob]").forEach((row) => {
                    const open = () => {
                        const id = row.getAttribute("data-open-prob");
                        const prob = state.problems.find((x) => x.id === id) || null;
                        if (prob) openProblem(prob, { pushHistory: true });
                    };
                    row.addEventListener("click", open);
                    row.addEventListener("keydown", (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            open();
                        }
                    });
                });
            }

            searchEl.addEventListener("input", drawRows);
            diffEl.addEventListener("change", drawRows);
            bmEl.addEventListener("change", drawRows);
            drawRows();
        }

        function openProblem(prob, openOpts = {}) {
            if (!prob) return;
            if (state.selected && state.selected.id !== prob.id) {
                state.drafts.set(`${state.selected.id}:${state.language}`, getEditorValue());
            }
            state.selected = prob;
            state.leftSubTab = openOpts.subtab || "statement";
            state.activeView = openOpts.view || null;
            if (openOpts.pushHistory && window.CareerBridgeNav) {
                window.CareerBridgeNav.pushSubState(
                    "arena-problem",
                    { tab: "problems", problem: prob.id, subtab: state.leftSubTab },
                    buildArenaUrl({ tab: "problems", problem: prob.id, subtab: null, view: null }),
                    prob.title
                );
            }
            syncArenaBreadcrumb();
            renderProblemWorkspace();
        }

        function renderProblemWorkspace() {
            const p = state.selected;
            if (!p) return renderProblemsExplorer();

            if (p.isSql) state.language = "sql";
            else if (state.language === "sql") state.language = "python";

            bodyEl.innerHTML = `
                <div style="margin-bottom:12px;">
                    <button type="button" id="cbBackToList" class="btn btn-secondary btn-sm">← All Problems</button>
                </div>

                <div class="cb-workspace-grid">
                    <div class="card cb-left-pane">
                        <div class="cb-left-tabs">
                            <button type="button" class="btn btn-sm ${state.leftSubTab === "statement" ? "btn-primary" : "btn-ghost"}" data-left-tab="statement">Problem</button>
                            <button type="button" class="btn btn-sm ${state.leftSubTab === "submissions" ? "btn-primary" : "btn-ghost"}" data-left-tab="submissions">My Submissions</button>
                        </div>
                        <div id="cbProblemPanel"></div>
                    </div>

                    <div class="card cb-right-pane">
                        <div class="cb-editor-toolbar">
                            <div class="cb-lang-group">
                                <label for="cbLangSelect" class="sr-only">Language</label>
                                <select id="cbLangSelect" class="select">
                                    <option value="python">Python 3</option>
                                    <option value="javascript">JavaScript (Node)</option>
                                    <option value="c">C (GCC)</option>
                                    <option value="cpp">C++17</option>
                                    <option value="java">Java</option>
                                    <option value="sql">SQL (SQLite)</option>
                                </select>
                                <button type="button" id="cbResetCode" class="btn btn-ghost btn-sm">Reset</button>
                            </div>
                            <div class="cb-run-group">
                                <button type="button" id="cbRunBtn" class="btn btn-secondary btn-sm">Run Code</button>
                                <button type="button" id="cbSubmitBtn" class="btn btn-primary btn-sm">Submit</button>
                            </div>
                        </div>

                        <div id="cbMonacoHost" class="cb-monaco-host">
                            <textarea id="cbCodeFallback" class="code-editor" spellcheck="false"></textarea>
                        </div>

                        <div class="cb-io-section">
                            <label for="cbCustomInput">Custom Input (stdin)</label>
                            <textarea id="cbCustomInput" class="textarea" rows="2"></textarea>
                        </div>

                        <div id="cbConsole" class="cb-console" aria-live="polite">
                            <p class="insight-muted">Write code and click <strong>Run Code</strong> to test custom input, or <strong>Submit</strong> to evaluate sample &amp; hidden test cases.</p>
                        </div>
                    </div>
                </div>
            `;

            const langEl = bodyEl.querySelector("#cbLangSelect");
            const customInEl = bodyEl.querySelector("#cbCustomInput");
            const consoleEl = bodyEl.querySelector("#cbConsole");
            langEl.value = state.language;

            bodyEl.querySelector("#cbBackToList").addEventListener("click", () => {
                state.drafts.set(`${p.id}:${state.language}`, getEditorValue());
                state.customInputs.set(p.id, customInEl.value);
                if (window.CareerBridgeNav) {
                    const prev = window.CareerBridgeNav.getPreviousEntry();
                    if (prev && prev.entry && !prev.entry.subData?.problem &&
                        (!prev.entry.subData?.tab || prev.entry.subData.tab === "problems") &&
                        prev.entry.url.includes("feature.html")) {
                        window.CareerBridgeNav.back();
                        return;
                    }
                    state.selected = null;
                    state.activeView = null;
                    window.CareerBridgeNav.pushSubState(
                        "arena-tab",
                        { tab: "problems" },
                        buildArenaUrl({ tab: "problems", problem: null, subtab: null, view: null }),
                        "Coding & DSA Practice"
                    );
                } else {
                    state.selected = null;
                    state.activeView = null;
                }
                syncArenaBreadcrumb();
                renderProblemsExplorer();
            });

            bodyEl.querySelectorAll("[data-left-tab]").forEach((btn) => {
                btn.addEventListener("click", () => {
                    const nextSubTab = btn.getAttribute("data-left-tab");
                    if (nextSubTab === state.leftSubTab) return;
                    state.leftSubTab = nextSubTab;
                    bodyEl.querySelectorAll("[data-left-tab]").forEach((b) => {
                        const a = b.getAttribute("data-left-tab") === state.leftSubTab;
                        b.classList.toggle("btn-primary", a);
                        b.classList.toggle("btn-ghost", !a);
                    });
                    if (window.CareerBridgeNav) {
                        window.CareerBridgeNav.pushSubState(
                            "arena-subtab",
                            { tab: "problems", problem: p.id, subtab: state.leftSubTab },
                            buildArenaUrl({ tab: "problems", problem: p.id, subtab: state.leftSubTab, view: null }),
                            state.leftSubTab === "submissions" ? "My Submissions" : p.title
                        );
                    }
                    syncArenaBreadcrumb();
                    renderProblemDetails();
                });
            });

            function selectProblem(problemId) {
                const next = state.problems.find((x) => x.id === problemId);
                if (!next) return;
                openProblem(next, { pushHistory: true });
            }

            async function renderProblemDetails() {
                const panel = bodyEl.querySelector("#cbProblemPanel");
                const prob = state.selected;
                if (!prob) return;

                if (state.leftSubTab === "submissions") {
                    panel.innerHTML = `<p class="loading-note">Loading submissions...</p>`;
                    try {
                        const res = await api(`/api/coding/submissions?problemId=${encodeURIComponent(prob.id)}`);
                        const data = await res.json();
                        const subs = data.submissions || [];
                        panel.innerHTML = subs.length
                            ? `<div class="cb-sub-list">${subs.map((s) => `
                                <div class="cb-sub-row">
                                    <div>
                                        <span class="chip ${s.verdict === "Accepted" ? "chip-success" : "chip-danger"}">${esc(s.verdict)}</span>
                                        <strong>${esc(s.language.toUpperCase())}</strong>
                                        <span class="insight-muted">${s.passedCount}/${s.totalCases} cases</span>
                                    </div>
                                    <span class="insight-muted">${new Date(s.createdAt).toLocaleString()}</span>
                                </div>
                            `).join("")}</div>`
                            : `<p class="insight-muted">No submissions yet for this problem.</p>`;
                    } catch {
                        panel.innerHTML = `<p class="insight-muted">Unable to load submission history.</p>`;
                    }
                    return;
                }

                const isSolved = (state.progress?.solvedIds || []).includes(prob.id);
                const isBookmarked = (state.progress?.bookmarks || []).includes(prob.id);
                const diffClass = prob.difficulty === "Easy" ? "chip-success" : prob.difficulty === "Medium" ? "chip-warning" : "chip-danger";

                panel.innerHTML = `
                    <div class="cb-problem-head">
                        <div>
                            <div class="cb-tags-row">
                                <span class="chip ${diffClass}">${esc(prob.difficulty)}</span>
                                <span class="chip">${esc(prob.topic)}</span>
                                ${isSolved ? `<span class="chip chip-success">Solved</span>` : ""}
                            </div>
                            <h2>${esc(prob.title)}</h2>
                        </div>
                        <button type="button" id="cbBookmarkBtn" class="btn btn-sm ${isBookmarked ? "btn-primary" : "btn-secondary"}">
                            ${isBookmarked ? "Bookmarked" : "Bookmark"}
                        </button>
                    </div>

                    <p class="cb-problem-desc">${esc(prob.description)}</p>

                    ${prob.inputFormat ? `<div class="cb-meta-block"><h4>Input Format</h4><p>${esc(prob.inputFormat)}</p></div>` : ""}
                    ${prob.outputFormat ? `<div class="cb-meta-block"><h4>Output Format</h4><p>${esc(prob.outputFormat)}</p></div>` : ""}
                    ${prob.constraints ? `<div class="cb-meta-block"><h4>Constraints</h4><code>${esc(prob.constraints)}</code></div>` : ""}
                    ${prob.sqlSchema ? `<div class="cb-meta-block"><h4>Database Schema</h4><pre class="code-pre">${esc(prob.sqlSchema)}</pre></div>` : ""}

                    <div class="cb-meta-block">
                        <h4>Examples (${prob.examples?.length || 0} sample, ${prob.hiddenCases || 0} hidden test cases)</h4>
                        ${(prob.examples || []).map((ex, i) => `
                            <div class="cb-example-box">
                                <strong>Example ${i + 1}</strong>
                                <pre class="code-pre">Input:\n${esc(ex.input)}\n\nOutput:\n${esc(ex.expectedOutput)}</pre>
                            </div>
                        `).join("")}
                    </div>

                    ${(prob.hints || []).length ? `
                        <details class="cb-details">
                            <summary>Hints (${prob.hints.length})</summary>
                            <ul>${prob.hints.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
                        </details>
                    ` : ""}

                    ${(prob.relatedIds || []).length ? `
                        <div class="cb-meta-block">
                            <h4>Related Problems</h4>
                            <div class="cb-tags-row">
                                ${prob.relatedIds.map((rid) => {
                                    const rp = state.problems.find((x) => x.id === rid);
                                    return rp ? `<button type="button" class="btn btn-ghost btn-sm" data-rel-id="${esc(rid)}">${esc(rp.title)}</button>` : "";
                                }).join("")}
                            </div>
                        </div>
                    ` : ""}
                `;

                panel.querySelector("#cbBookmarkBtn").addEventListener("click", async () => {
                    const res = await api("/api/coding/bookmark", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ problemId: prob.id })
                    });
                    const d = await res.json();
                    if (d.success && state.progress) {
                        state.progress.bookmarks = d.data.bookmarks;
                        renderProblemDetails();
                    }
                });

                panel.querySelectorAll("[data-rel-id]").forEach((btn) => {
                    btn.addEventListener("click", () => selectProblem(btn.getAttribute("data-rel-id")));
                });
            }

            async function executeAction(mode) {
                const code = getEditorValue();
                const runBtn = bodyEl.querySelector("#cbRunBtn");
                const subBtn = bodyEl.querySelector("#cbSubmitBtn");
                runBtn.disabled = subBtn.disabled = true;
                consoleEl.innerHTML = `<div class="analysis-loading"><p class="loading-note">${mode === "submit" ? "Evaluating sample and hidden test cases..." : "Compiling and running your code..."}</p></div>`;

                try {
                    const res = await api("/api/coding/run", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            problemId: p.id,
                            language: state.language,
                            mode,
                            code,
                            input: customInEl.value
                        })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) throw new Error(data.message || "Execution failed.");

                    const badgeCls = data.allPassed ? "chip-success" : "chip-danger";
                    consoleEl.innerHTML = `
                        <div class="cb-console-head">
                            <strong>${esc(data.verdict)}</strong>
                            <span class="chip ${badgeCls}">${data.passedCount} / ${data.totalCases} Passed</span>
                        </div>
                        <div class="cb-case-list">
                            ${(data.results || []).map((r) => `
                                <div class="cb-case-card ${r.passed ? "is-pass" : "is-fail"}">
                                    <div class="cb-case-top">
                                        <span>Test Case ${r.testCase} ${r.hidden ? "(Hidden)" : ""}</span>
                                        <span class="chip ${r.passed ? "chip-success" : "chip-danger"}">${esc(r.status)}</span>
                                    </div>
                                    ${!r.hidden ? `
                                        ${r.compileOutput ? `<pre class="code-pre cb-err-pre">Compile Error:\n${esc(r.compileOutput)}</pre>` : ""}
                                        ${r.stderr ? `<pre class="code-pre cb-err-pre">Stderr:\n${esc(r.stderr)}</pre>` : ""}
                                        <pre class="code-pre">Output:\n${esc(r.output || "(empty)")}${mode === "submit" ? `\n\nExpected:\n${esc(r.expectedOutput || "")}` : ""}</pre>
                                    ` : `<p class="insight-muted">${r.passed ? "Hidden test case passed." : "Hidden test case did not match expected output."}</p>`}
                                    <div class="insight-muted" style="font-size:12px;">Engine: ${esc(r.engine || "sandbox")} · Time: ${esc(r.time ?? "N/A")}s${r.memory ? ` · Memory: ${esc(r.memory)} KB` : ""}</div>
                                </div>
                            `).join("")}
                        </div>
                    `;

                    if (mode === "submit") {
                        const progRes = await api("/api/coding/progress");
                        const progData = await progRes.json();
                        if (progData.success) {
                            state.progress = progData.data;
                            renderProblemDetails();
                        }
                    }

                    state.lastConsoleHtml.set(p.id, consoleEl.innerHTML);
                    state.activeView = "results";
                    if (window.CareerBridgeNav) {
                        window.CareerBridgeNav.pushSubState(
                            "arena-results",
                            { tab: "problems", problem: p.id, subtab: state.leftSubTab, view: "results" },
                            buildArenaUrl({ tab: "problems", problem: p.id, subtab: state.leftSubTab, view: "results" }),
                            "Submission Results"
                        );
                    }
                    syncArenaBreadcrumb();
                } catch (err) {
                    consoleEl.innerHTML = `<div class="error-box"><h4>Execution Error</h4><p>${esc(err.message)}</p></div>`;
                } finally {
                    runBtn.disabled = subBtn.disabled = false;
                }
            }

            langEl.addEventListener("change", () => {
                state.drafts.set(`${p.id}:${state.language}`, getEditorValue());
                state.language = langEl.value;
                const draftKey = `${p.id}:${state.language}`;
                setEditorValue(state.drafts.get(draftKey) ?? STARTERS[state.language], state.language);
            });

            bodyEl.querySelector("#cbResetCode").addEventListener("click", () => {
                setEditorValue(STARTERS[state.language], state.language);
            });
            bodyEl.querySelector("#cbRunBtn").addEventListener("click", () => executeAction("run"));
            bodyEl.querySelector("#cbSubmitBtn").addEventListener("click", () => executeAction("submit"));

            const draftKey = `${p.id}:${state.language}`;
            const starter = p.isSql && state.language === "sql"
                ? `-- Write your SQLite query for: ${p.title}\nSELECT `
                : STARTERS[state.language];
            const initialCode = state.drafts.get(draftKey) ?? starter;
            setEditorValue(initialCode, state.language);
            customInEl.value = state.customInputs.get(p.id) ?? (p.examples?.[0]?.input || "");
            customInEl.addEventListener("input", () => {
                state.customInputs.set(p.id, customInEl.value);
            });
            if (state.activeView === "results" && state.lastConsoleHtml.has(p.id)) {
                consoleEl.innerHTML = state.lastConsoleHtml.get(p.id);
            }
            renderProblemDetails();
            renderProblemWorkspace._rerenderDetails = renderProblemDetails;
            syncArenaBreadcrumb();

            const monacoHost = bodyEl.querySelector("#cbMonacoHost");
            loadMonaco()
                .then((m) => {
                    if (!monacoHost.isConnected || state.tab !== "problems" || state.selected?.id !== p.id) return;
                    const currentVal = getEditorValue();
                    monacoHost.replaceChildren();
                    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
                    state.editor = m.editor.create(monacoHost, {
                        value: currentVal,
                        language: monacoLang(state.language),
                        theme: isDark ? "vs-dark" : "vs",
                        automaticLayout: true,
                        minimap: { enabled: false },
                        fontSize: 13.5,
                        scrollBeyondLastLine: false,
                        padding: { top: 10, bottom: 10 }
                    });
                })
                .catch(() => {
                    // Graceful fallback: textarea remains active
                });
        }

        function renderSqlStudioView() {
            const sqlProblems = (state.problems || []).filter((p) => p.isSql);
            let activeSqlMode = sqlProblems.length ? state.sqlMode : "sandbox";
            let activeSqlProblem = sqlProblems[0] || null;
            let presetKey = "employees";

            bodyEl.innerHTML = `
                <div class="card">
                    <div class="result-header-top">
                        <div>
                            <span class="result-label">Embedded SQLite Engine (sql.js)</span>
                            <h2>SQL Practice &amp; Challenge Studio</h2>
                            <p>Solve graded SQL challenges against real sample schemas or write freeform queries in the sandbox.</p>
                        </div>
                        <div class="cb-arena-tabs">
                            <button type="button" class="btn btn-sm ${activeSqlMode === "challenges" ? "btn-primary" : "btn-secondary"}" data-sql-mode="challenges">SQL Challenges (${sqlProblems.length})</button>
                            <button type="button" class="btn btn-sm ${activeSqlMode === "sandbox" ? "btn-primary" : "btn-secondary"}" data-sql-mode="sandbox">Freeform Sandbox</button>
                        </div>
                    </div>

                    <div id="sqlChallengePicker" style="margin-top:14px;display:${activeSqlMode === "challenges" ? "block" : "none"};">
                        <div class="cb-filter-row" style="margin-bottom:10px;">
                            <select id="sqlProblemSelect" class="select" aria-label="Select SQL challenge">
                                ${sqlProblems.map((p) => `<option value="${esc(p.id)}">${esc(p.title)} (${esc(p.difficulty)})</option>`).join("")}
                            </select>
                        </div>
                        <div id="sqlProblemPrompt" class="sg-detail-card"></div>
                    </div>

                    <div id="sqlSandboxPicker" style="margin-top:14px;display:${activeSqlMode === "sandbox" ? "flex" : "none"};justify-content:flex-end;">
                        <select id="sqlPresetSelect" class="select" style="max-width:260px;" aria-label="Select database preset">
                            <option value="employees">Employees &amp; Departments</option>
                            <option value="ecommerce">E-Commerce Customers &amp; Orders</option>
                        </select>
                    </div>

                    <div class="split-layout insight-note">
                        <div class="split-pane">
                            <label for="sqlSchemaInput"><strong>Database Schema &amp; Sample Rows</strong></label>
                            <textarea id="sqlSchemaInput" class="code-editor" rows="9" spellcheck="false"></textarea>
                        </div>
                        <div class="split-pane">
                            <label for="sqlQueryInput"><strong>Your SQL Query</strong></label>
                            <textarea id="sqlQueryInput" class="code-editor" rows="9" spellcheck="false"></textarea>
                            <div class="workspace-submit-row">
                                <button type="button" id="sqlRunBtn" class="btn btn-secondary">Run Query</button>
                                <button type="button" id="sqlSubmitBtn" class="btn btn-primary" style="display:${activeSqlMode === "challenges" ? "inline-flex" : "none"};">Submit &amp; Verify</button>
                            </div>
                        </div>
                    </div>

                    <div id="sqlStudioResult" class="insight-note"></div>
                </div>
            `;

            const modeBtns = bodyEl.querySelectorAll("[data-sql-mode]");
            const challengePicker = bodyEl.querySelector("#sqlChallengePicker");
            const sandboxPicker = bodyEl.querySelector("#sqlSandboxPicker");
            const sqlProblemSelect = bodyEl.querySelector("#sqlProblemSelect");
            const sqlProblemPrompt = bodyEl.querySelector("#sqlProblemPrompt");
            const presetSel = bodyEl.querySelector("#sqlPresetSelect");
            const schemaEl = bodyEl.querySelector("#sqlSchemaInput");
            const queryEl = bodyEl.querySelector("#sqlQueryInput");
            const submitBtn = bodyEl.querySelector("#sqlSubmitBtn");
            const resEl = bodyEl.querySelector("#sqlStudioResult");

            async function loadChallengeDetails(problemId) {
                if (!problemId) return;
                resEl.innerHTML = "";

                function applySqlProblem(probObj) {
                    if (!probObj) return;
                    activeSqlProblem = probObj;
                    const schemaSql = probObj.sqlSchema || probObj.setupSql || probObj.examples?.[0]?.input || SQL_STUDIO_PRESETS.employees.schema;
                    const firstTable = (schemaSql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z_][a-zA-Z0-9_]*)/i) || [])[1];
                    const expectedSample = probObj.examples?.[0]?.expectedOutput || probObj.examples?.[0]?.output || "";
                    const rawStarter = (probObj.starterCode?.sql || "").trim();
                    const starterHasQuery = rawStarter && rawStarter.split("\n").some((l) => l.trim() && !l.trim().startsWith("--"));
                    schemaEl.value = schemaSql;
                    schemaEl.readOnly = true;
                    const savedDraft = state.sqlDrafts.get("challenges:" + probObj.id);
                    queryEl.value = savedDraft !== undefined
                        ? savedDraft
                        : (starterHasQuery
                            ? rawStarter
                            : `${rawStarter ? rawStarter + "\n" : ""}${firstTable ? `SELECT * FROM ${firstTable} LIMIT 5;` : "SELECT 1;"}`);
                    sqlProblemPrompt.innerHTML = `
                        <div class="sg-detail-card-head">
                            <strong>${esc(probObj.title)}</strong>
                            <span class="chip">${esc(probObj.difficulty)} · ${esc(probObj.topic)}</span>
                        </div>
                        <p style="margin-top:8px;">${esc(probObj.description)}</p>
                        ${expectedSample ? `<p class="insight-muted"><strong>Expected Output Sample:</strong><br><code>${esc(expectedSample)}</code></p>` : ""}
                    `;
                }

                const cached = sqlProblems.find((x) => x.id === problemId);
                if (cached) applySqlProblem(cached);

                try {
                    const r = await api(`/api/coding/problems/${encodeURIComponent(problemId)}`);
                    const j = await r.json();
                    if (r.ok && j.success && (j.problem || j.data)) {
                        applySqlProblem(j.problem || j.data);
                    }
                } catch {
                    if (!cached) {
                        const p = SQL_STUDIO_PRESETS[presetKey];
                        schemaEl.value = p.schema;
                        queryEl.value = p.sampleQuery;
                    }
                }
            }

            function syncModeUI() {
                modeBtns.forEach((b) => {
                    const isAct = b.getAttribute("data-sql-mode") === activeSqlMode;
                    b.classList.toggle("btn-primary", isAct);
                    b.classList.toggle("btn-secondary", !isAct);
                });
                challengePicker.style.display = activeSqlMode === "challenges" ? "block" : "none";
                sandboxPicker.style.display = activeSqlMode === "sandbox" ? "flex" : "none";
                submitBtn.style.display = activeSqlMode === "challenges" ? "inline-flex" : "none";
                resEl.innerHTML = "";
                if (activeSqlMode === "challenges" && sqlProblems.length) {
                    loadChallengeDetails(sqlProblemSelect.value || sqlProblems[0].id);
                } else {
                    const p = SQL_STUDIO_PRESETS[presetKey];
                    schemaEl.readOnly = false;
                    schemaEl.value = p.schema;
                    const savedSandbox = state.sqlDrafts.get("sandbox:" + presetKey);
                    queryEl.value = savedSandbox !== undefined ? savedSandbox : p.sampleQuery;
                }
            }

            modeBtns.forEach((b) => b.addEventListener("click", () => {
                const nextMode = b.getAttribute("data-sql-mode");
                if (nextMode === activeSqlMode) return;
                // Save current query draft before switching
                state.sqlDrafts.set(activeSqlMode + ":" + (activeSqlProblem?.id || presetKey), queryEl.value);
                activeSqlMode = nextMode;
                state.sqlMode = activeSqlMode;
                if (window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState(
                        "sql-mode",
                        { tab: "sql", sqlMode: activeSqlMode },
                        buildArenaUrl({ tab: "sql", sqlMode: activeSqlMode }),
                        activeSqlMode === "sandbox" ? "Freeform Sandbox" : "SQL Challenges"
                    );
                }
                syncModeUI();
            }));

            if (sqlProblemSelect) {
                sqlProblemSelect.addEventListener("change", () => loadChallengeDetails(sqlProblemSelect.value));
            }

            presetSel.addEventListener("change", () => {
                presetKey = presetSel.value;
                const p = SQL_STUDIO_PRESETS[presetKey];
                if (p) {
                    schemaEl.value = p.schema;
                    queryEl.value = p.sampleQuery;
                    resEl.innerHTML = "";
                }
            });

            bodyEl.querySelector("#sqlRunBtn").addEventListener("click", async () => {
                resEl.innerHTML = `<p class="loading-note">Running SQLite query...</p>`;
                try {
                    const res = await api("/api/coding/sql-studio", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ schemaSql: schemaEl.value, query: queryEl.value })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) throw new Error(data.message || "Query error.");
                    if (!data.columns?.length) {
                        resEl.innerHTML = `<div class="alert alert-success"><span>Query executed in ${esc(data.time)}s (0 rows returned).</span></div>`;
                        return;
                    }
                    resEl.innerHTML = `
                        <p class="insight-muted">${data.rows.length} row(s) returned in ${esc(data.time)}s</p>
                        <div class="sg-table-wrap">
                            <table class="sg-table">
                                <thead><tr>${data.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
                                <tbody>
                                    ${data.rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell === null ? "NULL" : cell)}</td>`).join("")}</tr>`).join("")}
                                </tbody>
                            </table>
                        </div>
                    `;
                } catch (err) {
                    resEl.innerHTML = `<div class="error-box"><h4>SQL Error</h4><p>${esc(err.message)}</p></div>`;
                }
            });

            submitBtn.addEventListener("click", async () => {
                if (!activeSqlProblem) return;
                resEl.innerHTML = `<p class="loading-note">Evaluating against expected SQL outputs...</p>`;
                try {
                    const res = await api("/api/coding/run", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            problemId: activeSqlProblem.id,
                            language: "sql",
                            mode: "submit",
                            code: queryEl.value
                        })
                    });
                    const json = await res.json();
                    if (!res.ok || !json.success) throw new Error(json.message || "SQL submission failed.");
                    resEl.innerHTML = `
                        <div class="sg-detail-card">
                            <div class="sg-detail-card-head">
                                <strong>${esc(json.verdict)}</strong>
                                <span class="chip ${json.allPassed ? "chip-success" : "chip-warning"}">${json.passedCount}/${json.totalCases} tests passed</span>
                            </div>
                            ${(json.results || []).map((r) => `
                                <p class="insight-muted">Case ${r.testCase}: <strong>${esc(r.status)}</strong>${r.output ? ` · Output: <code>${esc(r.output)}</code>` : ""}${r.expectedOutput ? ` · Expected: <code>${esc(r.expectedOutput)}</code>` : ""}</p>
                            `).join("")}
                        </div>
                    `;
                } catch (err) {
                    resEl.innerHTML = `<div class="error-box"><h4>Submission Error</h4><p>${esc(err.message)}</p></div>`;
                }
            });

            syncModeUI();
        }

        async function renderProgressView() {
            bodyEl.innerHTML = `<div class="analysis-loading"><p class="loading-note">Loading your coding metrics...</p></div>`;
            const res = await api("/api/coding/progress");
            const json = await res.json();
            const p = json.data;

            // Build last 60 days calendar cells
            const today = new Date();
            const cells = [];
            for (let i = 59; i >= 0; i--) {
                const d = new Date(today.getTime() - i * 86400000);
                const iso = d.toISOString().slice(0, 10);
                const count = p.activityCalendar?.[iso] || 0;
                const lvl = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
                cells.push(`<span class="cb-cal-cell lvl-${lvl}" title="${iso}: ${count} submission(s)"></span>`);
            }

            const topics = Object.entries(p.topicProgress || {});

            bodyEl.innerHTML = `
                <div class="sg-summary-stats">
                    <div class="sg-stat-tile"><span>Problems Solved</span><strong>${p.solvedCount} / ${p.totalProblems}</strong></div>
                    <div class="sg-stat-tile"><span>Acceptance Rate</span><strong>${p.acceptanceRate}%</strong></div>
                    <div class="sg-stat-tile"><span>Current Streak</span><strong>${p.currentStreak} day(s)</strong></div>
                    <div class="sg-stat-tile"><span>Longest Streak</span><strong>${p.longestStreak} day(s)</strong></div>
                </div>

                <div class="insight-two insight-note">
                    <div class="card">
                        <h3>Difficulty Breakdown</h3>
                        <div class="cb-diff-bars">
                            <div><span>Easy</span><strong>${p.difficultyBreakdown.Easy || 0}</strong></div>
                            <div><span>Medium</span><strong>${p.difficultyBreakdown.Medium || 0}</strong></div>
                            <div><span>Hard</span><strong>${p.difficultyBreakdown.Hard || 0}</strong></div>
                        </div>
                    </div>
                    <div class="card">
                        <h3>60-Day Activity Calendar</h3>
                        <div class="cb-cal-grid">${cells.join("")}</div>
                        <p class="insight-muted" style="margin-top:8px;">Total submissions: ${p.totalSubmissions} · Accepted: ${p.acceptedSubmissions}</p>
                    </div>
                </div>

                <div class="card insight-note">
                    <h3>Topic-Wise Mastery</h3>
                    <div class="cb-topic-grid">
                        ${topics.map(([topic, stat]) => {
                            const pct = stat.total ? Math.round((stat.solved / stat.total) * 100) : 0;
                            return `
                                <div class="cb-topic-item">
                                    <div class="progress-label"><span>${esc(topic)}</span><span>${stat.solved}/${stat.total}</span></div>
                                    <div class="score-bar"><span class="score-bar-fill" style="transform:scaleX(${(pct / 100).toFixed(4)})"></span></div>
                                </div>
                            `;
                        }).join("")}
                    </div>
                </div>

                <div class="card insight-note">
                    <h3>Recently Attempted</h3>
                    ${p.recentProblems?.length
                        ? `<div class="cb-tags-row">${p.recentProblems.map((rp) => `<span class="chip ${rp.solved ? "chip-success" : "chip-warning"}">${esc(rp.title)} (${esc(rp.difficulty)})</span>`).join("")}</div>`
                        : `<p class="insight-muted">No problems attempted yet. Solve a problem in the Problems tab to track real progress.</p>`}
                </div>
            `;
        }

        async function renderExternalProfilesView() {
            bodyEl.innerHTML = `<div class="analysis-loading"><p class="loading-note">Loading connected profiles...</p></div>`;
            const res = await api("/api/coding/external-profiles");
            const data = await res.json();
            const prof = data.profiles || {};

            bodyEl.innerHTML = `
                <div class="card">
                    <span class="result-label">External Coding Profiles</span>
                    <h2>Connect Your Coding Handles</h2>
                    <p class="insight-muted">LeetCode and GitHub sync real public statistics via keyless public endpoints. CodeChef, GeeksforGeeks, HackerRank, and HackerEarth provide direct links and optional self-tracked counters (Career Bridge never fabricates external stats).</p>

                    <form id="extProfileForm" class="profile-form-grid insight-note">
                        <div class="form-field">
                            <label for="extLeetcode">LeetCode Username (Live Public Sync)</label>
                            <input id="extLeetcode" class="input" value="${esc(prof.leetcode?.username || "")}" placeholder="e.g. tourist">
                        </div>
                        <div class="form-field">
                            <label for="extGithub">GitHub Username (Live Public Sync)</label>
                            <input id="extGithub" class="input" value="${esc(prof.github?.username || "")}" placeholder="e.g. octocat">
                        </div>
                        <div class="form-field">
                            <label for="extCodechef">CodeChef Username</label>
                            <input id="extCodechef" class="input" value="${esc(prof.codechef?.username || "")}" placeholder="Username">
                        </div>
                        <div class="form-field">
                            <label for="extCodechefSolved">CodeChef Solved (Manual)</label>
                            <input id="extCodechefSolved" type="number" class="input" value="${esc(prof.codechef?.manualSolved ?? "")}" placeholder="Optional count">
                        </div>
                        <div class="form-field">
                            <label for="extGfg">GeeksforGeeks Username</label>
                            <input id="extGfg" class="input" value="${esc(prof.geeksforgeeks?.username || "")}" placeholder="Username">
                        </div>
                        <div class="form-field">
                            <label for="extGfgSolved">GeeksforGeeks Solved (Manual)</label>
                            <input id="extGfgSolved" type="number" class="input" value="${esc(prof.geeksforgeeks?.manualSolved ?? "")}" placeholder="Optional count">
                        </div>
                        <div class="form-field">
                            <label for="extHackerrank">HackerRank Username</label>
                            <input id="extHackerrank" class="input" value="${esc(prof.hackerrank?.username || "")}" placeholder="Username">
                        </div>
                        <div class="form-field">
                            <label for="extHackerearth">HackerEarth Username</label>
                            <input id="extHackerearth" class="input" value="${esc(prof.hackerearth?.username || "")}" placeholder="Username">
                        </div>
                        <div class="full-width">
                            <button type="submit" class="btn btn-primary" id="extSaveBtn">Save &amp; Sync Public Stats</button>
                        </div>
                    </form>

                    <div id="extProfileCards" class="sg-cards-grid insight-note">
                        ${renderExtCards(prof)}
                    </div>
                </div>
            `;

            bodyEl.querySelector("#extProfileForm").addEventListener("submit", async (e) => {
                e.preventDefault();
                const btn = bodyEl.querySelector("#extSaveBtn");
                btn.disabled = true;
                btn.textContent = "Syncing...";
                try {
                    const payload = {
                        leetcode: bodyEl.querySelector("#extLeetcode").value.trim(),
                        github: bodyEl.querySelector("#extGithub").value.trim(),
                        codechef: {
                            username: bodyEl.querySelector("#extCodechef").value.trim(),
                            manualSolved: bodyEl.querySelector("#extCodechefSolved").value.trim()
                        },
                        geeksforgeeks: {
                            username: bodyEl.querySelector("#extGfg").value.trim(),
                            manualSolved: bodyEl.querySelector("#extGfgSolved").value.trim()
                        },
                        hackerrank: { username: bodyEl.querySelector("#extHackerrank").value.trim() },
                        hackerearth: { username: bodyEl.querySelector("#extHackerearth").value.trim() }
                    };
                    const r = await api("/api/coding/external-profiles", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ profiles: payload })
                    });
                    const d = await r.json();
                    if (d.success) {
                        bodyEl.querySelector("#extProfileCards").innerHTML = renderExtCards(d.profiles || {});
                    }
                } finally {
                    btn.disabled = false;
                    btn.textContent = "Save & Sync Public Stats";
                }
            });
        }

        function renderExtCards(prof) {
            const entries = Object.entries(prof || {});
            if (!entries.length) {
                return `<p class="insight-muted">No external coding profiles connected yet.</p>`;
            }
            return entries.map(([plat, info]) => `
                <div class="sg-detail-card">
                    <div class="sg-detail-card-head">
                        <h4>${esc(plat.toUpperCase())} · ${esc(info.username)}</h4>
                        <span class="chip ${info.status === "synced" ? "chip-success" : "chip-neutral"}">${esc(info.status === "synced" ? "Synced" : "Direct Link")}</span>
                    </div>
                    ${plat === "leetcode" && info.solvedTotal !== undefined && info.solvedTotal !== null ? `
                        <p>Solved: <strong>${info.solvedTotal}</strong> (E: ${info.easy ?? 0} · M: ${info.medium ?? 0} · H: ${info.hard ?? 0})</p>
                        <p class="insight-muted">Global Ranking: ${info.ranking ?? "N/A"}</p>
                    ` : ""}
                    ${plat === "github" && info.publicRepos !== undefined ? `
                        <p>Public Repos: <strong>${info.publicRepos}</strong> · Followers: <strong>${info.followers}</strong></p>
                    ` : ""}
                    ${info.manualSolved !== undefined && info.manualSolved !== null ? `
                        <p>Self-tracked solved: <strong>${info.manualSolved}</strong></p>
                    ` : ""}
                    ${info.url ? `<a href="${esc(info.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Open Profile</a>` : ""}
                </div>
            `).join("");
        }

        if (window.CareerBridgeNav) {
            window.CareerBridgeNav.onStateChange((evt) => {
                if (!container.isConnected) return;
                const sk = evt.subKey;
                const sd = evt.subData || {};

                if (sk === "arena-results" && sd.problem) {
                    if (state.tab === "problems" && state.selected?.id === sd.problem) {
                        state.activeView = "results";
                        const consoleEl = bodyEl.querySelector("#cbConsole");
                        if (consoleEl && state.lastConsoleHtml.has(sd.problem)) {
                            consoleEl.innerHTML = state.lastConsoleHtml.get(sd.problem);
                        }
                        syncArenaBreadcrumb();
                        return;
                    }
                    const targetProb = state.problems.find((x) => x.id === sd.problem);
                    if (targetProb) {
                        state.tab = "problems";
                        tabButtons.forEach((b) => {
                            const active = b.getAttribute("data-arena-tab") === "problems";
                            b.classList.toggle("btn-primary", active);
                            b.classList.toggle("btn-secondary", !active);
                        });
                        openProblem(targetProb, { pushHistory: false, subtab: sd.subtab || "statement", view: "results" });
                    }
                    return;
                }

                if ((sk === "arena-problem" || sk === "arena-subtab") && sd.problem) {
                    const nextSubTab = sd.subtab || "statement";
                    if (state.tab === "problems" && state.selected?.id === sd.problem) {
                        // Stay inside same problem without recreating Monaco Editor!
                        state.activeView = null;
                        const consoleEl = bodyEl.querySelector("#cbConsole");
                        if (consoleEl) consoleEl.innerHTML = DEFAULT_CONSOLE_HTML;

                        if (state.leftSubTab !== nextSubTab) {
                            state.leftSubTab = nextSubTab;
                            bodyEl.querySelectorAll("[data-left-tab]").forEach((b) => {
                                const a = b.getAttribute("data-left-tab") === state.leftSubTab;
                                b.classList.toggle("btn-primary", a);
                                b.classList.toggle("btn-ghost", !a);
                            });
                            const panel = bodyEl.querySelector("#cbProblemPanel");
                            if (panel) {
                                // Trigger left-tab re-render cleanly
                                bodyEl.querySelector(`[data-left-tab="${nextSubTab}"]`)?.classList.add("btn-primary");
                            }
                            renderProblemWorkspace._rerenderDetails ? renderProblemWorkspace._rerenderDetails() : renderProblemWorkspace();
                        }
                        syncArenaBreadcrumb();
                        return;
                    }
                    const targetProb = state.problems.find((x) => x.id === sd.problem);
                    if (targetProb) {
                        state.tab = "problems";
                        tabButtons.forEach((b) => {
                            const active = b.getAttribute("data-arena-tab") === "problems";
                            b.classList.toggle("btn-primary", active);
                            b.classList.toggle("btn-secondary", !active);
                        });
                        openProblem(targetProb, { pushHistory: false, subtab: nextSubTab, view: null });
                    }
                    return;
                }

                if (sk === "sql-mode" && sd.sqlMode) {
                    state.sqlMode = sd.sqlMode;
                    setTab("sql", { pushHistory: false });
                    return;
                }

                if (sk === "arena-tab" && sd.tab) {
                    if (sd.tab === "problems" && state.selected) {
                        state.drafts.set(`${state.selected.id}:${state.language}`, getEditorValue());
                        state.selected = null;
                        state.activeView = null;
                    }
                    if (sd.tab === "sql") {
                        state.sqlMode = sd.sqlMode || "challenges";
                    }
                    setTab(sd.tab, { pushHistory: false });
                    return;
                }

                // Base page state (popped back to initial URL)
                const sp = new URLSearchParams(window.location.search);
                const urlProbId = sp.get("problem");
                const urlTab = sp.get("tab") || state.defaultTab;
                state.sqlMode = sp.get("sqlMode") === "sandbox" ? "sandbox" : "challenges";
                if (state.selected && !urlProbId) {
                    state.drafts.set(`${state.selected.id}:${state.language}`, getEditorValue());
                    state.selected = null;
                }
                state.activeView = null;
                state.leftSubTab = sp.get("subtab") === "submissions" ? "submissions" : "statement";
                if (urlProbId && urlTab === "problems") {
                    const targetProb = state.problems.find((x) => x.id === urlProbId);
                    if (targetProb) {
                        state.tab = "problems";
                        openProblem(targetProb, { pushHistory: false, subtab: state.leftSubTab, view: null });
                        return;
                    }
                }
                setTab(urlTab, { pushHistory: false });
            });
        }

        loadInitialData();
    }

    window.CareerCodingArena = { render };
})();
