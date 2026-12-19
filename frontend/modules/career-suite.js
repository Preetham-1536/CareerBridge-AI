/* ==========================================================================
   Career Bridge — Career Intelligence Suite
   - Role-Based Career Simulations
   - Shortlisting Gap Analyzer ("Why Am I Not Getting Shortlisted?")
   - Personalized Learning Planner ("What Should I Learn Next?")
   - Unified Career Dashboard (Real User Data Only)
   - Aptitude Practice, Company Prep, Application Tracker, AI Assistant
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

    function getLocalProfile() {
        try {
            return JSON.parse(localStorage.getItem("careerBridgeProfile") || "null");
        } catch {
            return null;
        }
    }

    // ------------------------------------------------------------------
    // 1. ROLE-BASED CAREER SIMULATIONS
    // ------------------------------------------------------------------
    async function renderSimulation(container) {
        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <span class="result-label">Practical Role Exercises</span>
                    <h1>Career Simulation Studio</h1>
                    <p>Practice realistic workplace deliverables across 11 engineering, data, cloud, security, and product roles with structured rubric evaluation.</p>
                </div>
                <div class="alert alert-warning">
                    <span>Practice exercise only: simulations build practical skills and judgment, and are not official company assessments.</span>
                </div>
                <div id="simBody"><div class="analysis-loading"><p class="loading-note">Loading role simulations...</p></div></div>
            </div>
        `;

        const body = container.querySelector("#simBody");
        try {
            const res = await api("/api/simulations");
            const data = await res.json();
            const sims = data.simulations || [];
            let history = data.history || [];
            let selected = sims[0];
            const simDrafts = new Map();

            function draw() {
                const draftVal = simDrafts.has(selected.id)
                    ? simDrafts.get(selected.id)
                    : (selected.starterTemplate || "");
                body.innerHTML = `
                    <div class="card">
                        <div class="form-field">
                            <label for="simRoleSelect">Choose Role Simulation (${sims.length} roles)</label>
                            <select id="simRoleSelect" class="select">
                                ${sims.map((s) => `<option value="${esc(s.id)}" ${s.id === selected.id ? "selected" : ""}>${esc(s.role)} — ${esc(s.title)} (${esc(s.difficulty)})</option>`).join("")}
                            </select>
                        </div>

                        <div class="split-layout insight-note">
                            <div class="split-pane">
                                <div class="cb-tags-row">
                                    <span class="chip chip-accent">${esc(selected.role)}</span>
                                    <span class="chip">${esc(selected.difficulty)}</span>
                                    <span class="chip">~${selected.estimatedMinutes} min</span>
                                </div>
                                <h2 style="margin-top:10px;">${esc(selected.title)}</h2>
                                <p><strong>Scenario:</strong> ${esc(selected.scenario)}</p>
                                <p><strong>Task Description:</strong> ${esc(selected.taskDescription)}</p>
                                <p><strong>Expected Deliverable:</strong> ${esc(selected.expectedDeliverable)}</p>
                                <div class="cb-meta-block">
                                    <h4>Required Skills</h4>
                                    <div class="skills-container">${(selected.requiredSkills || []).map((sk) => `<span class="skill-tag">${esc(sk)}</span>`).join("")}</div>
                                </div>
                                <div class="cb-meta-block">
                                    <h4>Evaluation Criteria</h4>
                                    <ul class="learning-list">${(selected.evaluationCriteria || []).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
                                </div>
                            </div>

                            <div class="split-pane">
                                <label for="simDeliverable"><strong>Your Deliverable Submission</strong></label>
                                <textarea id="simDeliverable" class="code-editor" rows="13" spellcheck="true">${esc(draftVal)}</textarea>
                                <div class="workspace-submit-row">
                                    <button type="button" id="simSubmitBtn" class="btn btn-primary">Submit for Evaluation</button>
                                    <button type="button" id="simResetBtn" class="btn btn-secondary">Reset Template</button>
                                </div>
                                <div id="simEvalResult" class="insight-note" aria-live="polite"></div>
                            </div>
                        </div>
                    </div>

                    <div class="card insight-note">
                        <h3>Your Simulation History (${history.length})</h3>
                        ${history.length
                            ? `<div class="cb-sub-list">${history.slice(0, 6).map((h) => `
                                <div class="cb-sub-row">
                                    <div><strong>${esc(h.role)}</strong> — ${esc(h.title)}</div>
                                    <div><span class="chip ${h.score >= 75 ? "chip-success" : "chip-warning"}">${h.score}% · ${esc(h.verdict)}</span></div>
                                </div>
                            `).join("")}</div>`
                            : `<p class="insight-muted">No simulations submitted yet.</p>`}
                    </div>
                `;

                const sel = body.querySelector("#simRoleSelect");
                const ta = body.querySelector("#simDeliverable");
                const resBox = body.querySelector("#simEvalResult");
                const subBtn = body.querySelector("#simSubmitBtn");

                ta.addEventListener("input", () => {
                    simDrafts.set(selected.id, ta.value);
                });

                sel.addEventListener("change", () => {
                    simDrafts.set(selected.id, ta.value);
                    selected = sims.find((s) => s.id === sel.value) || sims[0];
                    draw();
                });

                body.querySelector("#simResetBtn").addEventListener("click", () => {
                    ta.value = selected.starterTemplate || "";
                    simDrafts.set(selected.id, ta.value);
                });

                subBtn.addEventListener("click", async () => {
                    subBtn.disabled = true;
                    resBox.innerHTML = `<div class="analysis-loading"><p class="loading-note">Evaluating your deliverable against role criteria...</p></div>`;
                    try {
                        const r = await api("/api/simulations/evaluate", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ simulationId: selected.id, submission: ta.value })
                        });
                        const j = await r.json();
                        if (!r.ok || !j.success) throw new Error(j.message || "Evaluation failed.");
                        const ev = j.data;
                        if (j.record) history = [j.record, ...history];

                        resBox.innerHTML = `
                            <div class="sg-detail-card">
                                <div class="sg-detail-card-head">
                                    <h4>${esc(ev.verdict)}</h4>
                                    <span class="chip ${ev.score >= 75 ? "chip-success" : ev.score >= 55 ? "chip-warning" : "chip-danger"}">${ev.score} / 100</span>
                                </div>
                                <p class="insight-muted">${esc(ev.disclaimer)}</p>
                                <h5 style="margin-top:10px;">Criteria Breakdown</h5>
                                <ul class="learning-list">
                                    ${(ev.criteriaBreakdown || []).map((c) => `<li><strong>${c.met ? "✓" : "○"} ${esc(c.criterion)}:</strong> ${esc(c.feedback)}</li>`).join("")}
                                </ul>
                                <h5 style="margin-top:10px;">Strengths</h5>
                                <ul class="learning-list">${(ev.strengths || []).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
                                <h5 style="margin-top:10px;">Improvement Recommendations</h5>
                                <ul class="learning-list">${(ev.gapsAndImprovements || []).map((g) => `<li>${esc(g)}</li>`).join("")}</ul>
                            </div>
                        `;
                    } catch (err) {
                        resBox.innerHTML = `<div class="error-box"><p>${esc(err.message)}</p></div>`;
                    } finally {
                        subBtn.disabled = false;
                    }
                });
            }

            draw();
        } catch (err) {
            body.innerHTML = `<div class="error-box"><h3>Failed to load simulations</h3><p>${esc(err.message)}</p></div>`;
        }
    }

    // ------------------------------------------------------------------
    // 2. SHORTLISTING GAP ANALYZER
    // ------------------------------------------------------------------
    async function renderShortlist(container) {
        const saved = getLocalProfile() || {};
        let roles = ["Software Developer", "Full Stack Web Developer", "Data Analyst", "Data Scientist", "AI / ML Engineer", "Cloud Engineer", "Cyber Security Analyst"];
        try {
            const catRes = await api("/api/career-requirements");
            const catJson = await catRes.json();
            if (catJson.data?.careers) roles = Object.keys(catJson.data.careers).sort();
        } catch {
            // fallback list
        }

        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <span class="result-label">Shortlisting Diagnostics</span>
                    <h1>Why Am I Not Getting Shortlisted?</h1>
                    <p>Diagnose potential barriers across structure, keywords, projects, evidence, portfolio links, and technical prep — with concrete before/after fixes.</p>
                </div>

                <div class="alert alert-info">
                    <span>Diagnostic guidance only: these items highlight potential gaps against target role expectations and are not confirmed reasons for any specific employer rejection.</span>
                </div>

                <div class="card">
                    <div class="profile-form-grid">
                        <div class="form-field">
                            <label for="slRole">Target Role</label>
                            <select id="slRole" class="select">
                                ${roles.map((r) => `<option value="${esc(r)}" ${r === saved.targetCareer ? "selected" : ""}>${esc(r)}</option>`).join("")}
                            </select>
                        </div>
                        <div class="form-field">
                            <label for="slSkills">Your Current Skills (comma-separated)</label>
                            <input id="slSkills" class="input" value="${esc((saved.currentSkills || []).join(", "))}" placeholder="e.g. Python, SQL, React, Git">
                        </div>
                    </div>
                    <div class="form-field insight-note">
                        <label for="slJd">Optional Job Description</label>
                        <textarea id="slJd" class="textarea" rows="4" placeholder="Paste a job description to diagnose role/keyword mismatches..."></textarea>
                    </div>
                    <div class="insight-actions">
                        <button type="button" id="slRunBtn" class="btn btn-primary">Diagnose Shortlisting Gaps</button>
                    </div>
                </div>

                <div id="slResult" class="resume-result" aria-live="polite"></div>
            </div>
        `;

        const resEl = container.querySelector("#slResult");
        const runBtn = container.querySelector("#slRunBtn");
        let lastSlHtml = "";

        function buildSlUrl(view) {
            const sp = new URLSearchParams(window.location.search);
            if (view) sp.set("view", view);
            else sp.delete("view");
            return "feature.html?" + sp.toString();
        }

        async function run(pushHistory = false) {
            const role = container.querySelector("#slRole").value;
            const skillsRaw = container.querySelector("#slSkills").value;
            const jd = container.querySelector("#slJd").value.trim();
            const customSkills = skillsRaw.split(",").map((s) => s.trim()).filter(Boolean);

            runBtn.disabled = true;
            resEl.innerHTML = `<div class="analysis-loading"><p class="loading-note">Running diagnostic checks...</p></div>`;

            try {
                const res = await api("/api/shortlist-analysis", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        targetCareer: role,
                        jobDescription: jd,
                        profile: { ...saved, currentSkills: customSkills.length ? customSkills : (saved.currentSkills || []) }
                    })
                });
                const json = await res.json();
                if (!res.ok || !json.success) throw new Error(json.message || "Diagnostic failed.");
                const d = json.data;

                resEl.innerHTML = `
                    <div class="resume-analysis-result">
                        <div class="result-header">
                            <div class="result-header-top">
                                <div>
                                    <span class="result-label">Diagnostic Readiness</span>
                                    <h2>${d.estimatedReadiness}% Estimated Alignment for ${esc(d.targetCareer)}</h2>
                                    <p>${esc(d.disclaimer)}</p>
                                </div>
                                <span class="chip">${(d.barriers || []).length} factor(s) found</span>
                            </div>
                            <div class="score-bar"><span class="score-bar-fill" style="transform:scaleX(${(d.estimatedReadiness / 100).toFixed(4)})"></span></div>
                        </div>

                        <div class="analysis-section">
                            <h3>Potential Barriers &amp; Before/After Fixes</h3>
                            ${(d.barriers || []).length ? d.barriers.map((b) => `
                                <div class="sg-detail-card" style="margin-bottom:14px;">
                                    <div class="sg-detail-card-head">
                                        <div>
                                            <span class="chip chip-neutral">${esc(b.category)}</span>
                                            <strong style="margin-left:8px;">${esc(b.problem)}</strong>
                                        </div>
                                        <span class="chip ${b.priority === "High" ? "chip-danger" : "chip-warning"}">${esc(b.priority)} Priority</span>
                                    </div>
                                    <p><strong>Evidence from your input:</strong> ${esc(b.evidence)}</p>
                                    <p><strong>Why it matters:</strong> ${esc(b.whyItMatters)}</p>
                                    <p><strong>Suggested action:</strong> ${esc(b.suggestedAction)}</p>
                                    <div class="insight-two insight-note">
                                        <div class="cb-before-box"><small>Before</small><p>${esc(b.beforeExample)}</p></div>
                                        <div class="cb-after-box"><small>After</small><p>${esc(b.afterExample)}</p></div>
                                    </div>
                                </div>
                            `).join("") : `<div class="alert alert-success"><span>No major structural or skill barriers detected for ${esc(d.targetCareer)}.</span></div>`}
                        </div>

                        ${(d.actionPlan || []).length ? `
                            <div class="analysis-section">
                                <h3>Prioritized Action Plan</h3>
                                <ol class="learning-list">
                                    ${d.actionPlan.map((a) => `<li><strong>[${esc(a.priority)}] ${esc(a.category)}:</strong> ${esc(a.action)}</li>`).join("")}
                                </ol>
                            </div>
                        ` : ""}
                    </div>
                `;
                resEl.style.display = "block";
                lastSlHtml = resEl.innerHTML;
                if (pushHistory && window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState("shortlist-report", { view: "report" }, buildSlUrl("report"), "Diagnostic Report");
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([{ label: "Diagnostic Report" }]);
                    }
                }
            } catch (err) {
                resEl.innerHTML = `<div class="error-box"><p>${esc(err.message)}</p></div>`;
            } finally {
                runBtn.disabled = false;
            }
        }

        runBtn.addEventListener("click", () => run(true));
        if (window.CareerBridgeNav) {
            window.CareerBridgeNav.onStateChange((evt) => {
                if (!container.isConnected) return;
                if (evt.subKey === "shortlist-report" && lastSlHtml) {
                    resEl.innerHTML = lastSlHtml;
                    resEl.style.display = "block";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([{ label: "Diagnostic Report" }]);
                    }
                } else {
                    resEl.style.display = "none";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([]);
                    }
                }
            });
        }
        run(false);
    }

    // ------------------------------------------------------------------
    // 3. WHAT SHOULD I LEARN NEXT?
    // ------------------------------------------------------------------
    async function renderNextSkill(container) {
        const saved = getLocalProfile() || {};
        let roles = ["Software Developer", "Full Stack Web Developer", "Data Analyst", "AI / ML Engineer", "Cloud Engineer"];
        try {
            const catRes = await api("/api/career-requirements");
            const catJson = await catRes.json();
            if (catJson.data?.careers) roles = Object.keys(catJson.data.careers).sort();
        } catch {
            // fallback
        }

        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <span class="result-label">Personalized Learning Sequence</span>
                    <h1>What Should I Learn Next?</h1>
                    <p>Adapts dynamically to your resume, target role, coding arena performance, and completed milestones.</p>
                </div>
                <div class="card">
                    <div class="profile-form-grid">
                        <div class="form-field">
                            <label for="nsRole">Target Career</label>
                            <select id="nsRole" class="select">
                                ${roles.map((r) => `<option value="${esc(r)}" ${r === saved.targetCareer ? "selected" : ""}>${esc(r)}</option>`).join("")}
                            </select>
                        </div>
                        <div class="form-field" style="display:flex;align-items:flex-end;">
                            <button type="button" id="nsRefreshBtn" class="btn btn-primary">Refresh Recommendations</button>
                        </div>
                    </div>
                </div>
                <div id="nsResult" class="resume-result" aria-live="polite"></div>
            </div>
        `;

        const roleSel = container.querySelector("#nsRole");
        const resEl = container.querySelector("#nsResult");

        async function loadPlan() {
            resEl.innerHTML = `<div class="analysis-loading"><p class="loading-note">Computing personalized learning sequence...</p></div>`;
            try {
                const res = await api("/api/next-skills", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ targetCareer: roleSel.value, profile: saved })
                });
                const json = await res.json();
                if (!res.ok || !json.success) throw new Error(json.message || "Failed to load learning plan.");
                const d = json.data;
                const sig = d.signalsUsed || {};
                const completedCount = (d.sequence || []).filter((s) => s.completed).length;

                resEl.innerHTML = `
                    <div class="resume-analysis-result">
                        <div class="result-header">
                            <div class="result-header-top">
                                <div>
                                    <span class="result-label">${esc(d.targetCareer)}</span>
                                    <h2>${d.sequence?.length ? `Start with ${esc(d.sequence[0].skill)}` : "All benchmark skills covered!"}</h2>
                                    <p>Signals used: ${sig.resumeSkillsCount} resume skills · ${sig.projectsCount} projects · ${sig.codingSolvedCount} coding problems solved · ${sig.aptitudeAttempts} aptitude attempts</p>
                                </div>
                                <span class="chip chip-accent">${completedCount} / ${(d.sequence || []).length} Completed</span>
                            </div>
                        </div>

                        <div class="analysis-section">
                            ${(d.sequence || []).length ? d.sequence.map((item) => `
                                <div class="sg-detail-card" style="margin-bottom:14px;">
                                    <div class="sg-detail-card-head">
                                        <div>
                                            <span class="chip">${item.step}. ${esc(item.priority)} Priority</span>
                                            <strong style="margin-left:8px;font-size:16px;">${esc(item.skill)}</strong>
                                        </div>
                                        <label class="insight-check" style="margin:0;padding:4px 8px;">
                                            <input type="checkbox" data-ns-step="${esc(item.id)}" ${item.completed ? "checked" : ""}>
                                            <span>Done</span>
                                        </label>
                                    </div>
                                    <p><strong>Current Proficiency:</strong> ${esc(item.currentProficiency)} · <strong>Estimated Effort:</strong> ${esc(item.estimatedEffort)}</p>
                                    <p><strong>Why it matters:</strong> ${esc(item.whyItMatters)}</p>
                                    <p><strong>Practice task:</strong> ${esc((item.practiceTasks || [])[0] || "")}</p>
                                    <p><strong>Project idea:</strong> ${esc((item.projectIdeas || [])[0] || "")}</p>
                                    <div class="cb-tags-row" style="margin-top:8px;">
                                        ${(item.freeResources || []).map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">${esc(r.title)} ↗</a>`).join("")}
                                    </div>
                                </div>
                            `).join("") : `<div class="alert alert-success"><span>You cover every benchmark skill for ${esc(d.targetCareer)}. Deepen your mastery through Coding Arena and Career Simulations.</span></div>`}
                        </div>
                    </div>
                `;

                resEl.querySelectorAll("[data-ns-step]").forEach((cb) => {
                    cb.addEventListener("change", async () => {
                        await api("/api/roadmap/progress", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ stepId: cb.getAttribute("data-ns-step"), completed: cb.checked })
                        });
                    });
                });
            } catch (err) {
                resEl.innerHTML = `<div class="error-box"><p>${esc(err.message)}</p></div>`;
            }
        }

        container.querySelector("#nsRefreshBtn").addEventListener("click", loadPlan);
        roleSel.addEventListener("change", loadPlan);
        loadPlan();
    }

    // ------------------------------------------------------------------
    // 4. UNIFIED CAREER DASHBOARD (Real User Data Only)
    // ------------------------------------------------------------------
    async function renderDashboard(container) {
        container.innerHTML = `<div class="resume-feature"><div class="analysis-loading"><p class="loading-note">Loading your live Career Bridge dashboard...</p></div></div>`;
        try {
            const res = await api("/api/dashboard");
            const json = await res.json();
            if (!res.ok || !json.success) throw new Error(json.message || "Dashboard unavailable.");
            const d = json.data;
            const fmtMetric = (v, suffix = "%") => (v === null || v === undefined ? "Not assessed" : `${v}${suffix}`);

            container.innerHTML = `
                <div class="resume-feature">
                    <div class="resume-header">
                        <span class="result-label">Unified Career Hub</span>
                        <h1>${d.user?.name ? `Welcome back, ${esc(d.user.name)}` : "Your Career Dashboard"}</h1>
                        <p>${d.targetCareer ? `Target Role: ${esc(d.targetCareer)}` : "All metrics below come directly from your real Career Bridge activity — zero simulated numbers."}</p>
                    </div>

                    ${d.recommendedNextAction ? `
                        <div class="card cb-daily-banner">
                            <div>
                                <span class="chip chip-accent">Recommended Next Action</span>
                                <h3>${esc(d.recommendedNextAction.title)}</h3>
                                <p class="insight-muted">${esc(d.recommendedNextAction.reason)}</p>
                            </div>
                            <a href="${esc(d.recommendedNextAction.route)}" class="btn btn-primary">Open Tool</a>
                        </div>
                    ` : ""}

                    <div class="sg-summary-stats">
                        <div class="sg-stat-tile"><span>Career Readiness</span><strong>${fmtMetric(d.careerReadiness)}</strong></div>
                        <div class="sg-stat-tile"><span>Resume Health</span><strong>${fmtMetric(d.resumeHealth)}</strong></div>
                        <div class="sg-stat-tile"><span>ATS Compatibility</span><strong>${fmtMetric(d.atsCompatibility)}</strong></div>
                        <div class="sg-stat-tile"><span>Truth Credibility</span><strong>${fmtMetric(d.truthCredibility)}</strong></div>
                    </div>

                    <div class="sg-summary-stats insight-note">
                        <div class="sg-stat-tile"><span>Coding Solved</span><strong>${d.coding.solvedCount} / ${d.coding.totalProblems}</strong></div>
                        <div class="sg-stat-tile"><span>Coding Streak</span><strong>${d.coding.currentStreak} day(s)</strong></div>
                        <div class="sg-stat-tile"><span>Simulations Avg</span><strong>${fmtMetric(d.simulations.averageScore)}</strong></div>
                        <div class="sg-stat-tile"><span>Applications Tracked</span><strong>${d.applications.total}</strong></div>
                    </div>

                    <div class="insight-two insight-note">
                        <div class="card">
                            <span class="result-label">Daily Coding Challenge · ${esc(d.dailyChallenge?.date || "")}</span>
                            <h3>${esc(d.dailyChallenge?.problem?.title || "Coding Challenge")}</h3>
                            <p class="insight-muted">${esc(d.dailyChallenge?.problem?.difficulty || "")} · ${esc(d.dailyChallenge?.problem?.topic || "")}</p>
                            <a href="feature.html?feature=practice&problem=${encodeURIComponent(d.dailyChallenge?.problem?.id || "")}" class="btn btn-secondary btn-sm">Solve Today's Problem</a>
                        </div>

                        <div class="card">
                            <span class="result-label">Recent Activity</span>
                            <h3>Latest Actions</h3>
                            ${(d.recentActivity || []).length
                                ? `<ul class="learning-list">${d.recentActivity.map((a) => `<li><strong>${esc(a.type)}:</strong> ${esc(a.label)}</li>`).join("")}</ul>`
                                : `<p class="insight-muted">No recent activity yet. Upload a resume or solve a coding problem to see live updates.</p>`}
                        </div>
                    </div>

                    <div class="card insight-note">
                        <h3>Quick Navigation</h3>
                        <div class="cb-tags-row">
                            <a href="feature.html?feature=resume" class="btn btn-secondary btn-sm">Resume Analyzer</a>
                            <a href="feature.html?feature=ats" class="btn btn-secondary btn-sm">ATS &amp; JD Match</a>
                            <a href="feature.html?feature=truth" class="btn btn-secondary btn-sm">Truth Checker</a>
                            <a href="feature.html?feature=practice" class="btn btn-secondary btn-sm">Coding Arena</a>
                            <a href="feature.html?feature=sqlStudio" class="btn btn-secondary btn-sm">SQL Studio</a>
                            <a href="feature.html?feature=simulation" class="btn btn-secondary btn-sm">Career Simulations</a>
                            <a href="feature.html?feature=nextskill" class="btn btn-secondary btn-sm">What to Learn Next</a>
                            <a href="feature.html?feature=shortlist" class="btn btn-secondary btn-sm">Shortlist Gap</a>
                            <a href="feature.html?feature=aptitude" class="btn btn-secondary btn-sm">Aptitude Test</a>
                            <a href="feature.html?feature=companyPrep" class="btn btn-secondary btn-sm">Company Prep</a>
                            <a href="feature.html?feature=tracker" class="btn btn-secondary btn-sm">Job Tracker</a>
                            <a href="feature.html?feature=assistant" class="btn btn-secondary btn-sm">AI Assistant</a>
                        </div>
                    </div>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<div class="resume-feature"><div class="error-box"><h3>Dashboard Error</h3><p>${esc(err.message)}</p></div></div>`;
        }
    }

    // ------------------------------------------------------------------
    // 5. APTITUDE & CS FUNDAMENTALS ASSESSMENT (Progressive Disclosure)
    // ------------------------------------------------------------------
    async function renderAptitude(container) {
        container.innerHTML = `<div class="resume-feature"><div class="resume-header"><span class="result-label">Assessment Practice</span><h1>Aptitude Practice</h1><p>Practice quantitative reasoning, logical puzzles, and CS fundamentals one question at a time.</p></div><div id="aptBody"><p class="loading-note">Loading assessment bank...</p></div></div>`;
        const body = container.querySelector("#aptBody");
        const res = await api("/api/aptitude/questions");
        const data = await res.json();
        const allQuestions = data.questions || [];
        const categories = data.categories || [];

        let activeQuestions = [];
        let currentIndex = 0;
        let lastSummaryHtml = "";
        const answers = {};

        function buildAptUrl(stepVal) {
            const sp = new URLSearchParams(window.location.search);
            if (stepVal) sp.set("step", stepVal);
            else sp.delete("step");
            return "feature.html?" + sp.toString();
        }

        function renderSetup() {
            if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                window.cbUpdateFeatureBreadcrumb([]);
            }
            body.innerHTML = `
                <div class="cb-step-stage">
                    <h2>Choose a Practice Topic</h2>
                    <p class="insight-muted">Questions are presented one at a time so you can stay focused.</p>
                    <div class="form-field insight-note" style="max-width:340px;">
                        <label for="aptCatSelect">Topic</label>
                        <select id="aptCatSelect" class="select">
                            <option value="">All Topics (${allQuestions.length} questions)</option>
                            ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
                        </select>
                    </div>
                    <div class="insight-actions">
                        <button type="button" id="aptStartBtn" class="btn btn-primary">Start Practice</button>
                    </div>
                </div>
            `;

            body.querySelector("#aptStartBtn").addEventListener("click", () => {
                const chosenCat = body.querySelector("#aptCatSelect").value;
                activeQuestions = chosenCat ? allQuestions.filter((q) => q.category === chosenCat) : allQuestions.slice();
                currentIndex = 0;
                for (const k of Object.keys(answers)) delete answers[k];
                if (activeQuestions.length) {
                    if (window.CareerBridgeNav) {
                        window.CareerBridgeNav.pushSubState("apt-step", { stage: "question", qIdx: 0 }, buildAptUrl("q1"), "Question 1");
                    }
                    renderQuestion();
                }
            });
        }

        function renderQuestion() {
            const q = activeQuestions[currentIndex];
            const total = activeQuestions.length;
            const savedVal = answers[q.id];
            if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                window.cbUpdateFeatureBreadcrumb([{ label: `Question ${currentIndex + 1} of ${total}` }]);
            }

            body.innerHTML = `
                <div class="cb-step-stage">
                    <div class="result-header-top">
                        <span class="chip">${esc(q.category)}</span>
                        <span class="insight-muted">Question ${currentIndex + 1} of ${total}</span>
                    </div>
                    <h2 style="margin:14px 0 18px;font-size:1.25rem;">${esc(q.question)}</h2>
                    <div class="cb-apt-opts" style="grid-template-columns:1fr;">
                        ${q.options.map((opt, oi) => `
                            <label class="insight-check">
                                <input type="radio" name="apt_opt" value="${oi}" ${savedVal === oi ? "checked" : ""}>
                                <span>${esc(opt)}</span>
                            </label>
                        `).join("")}
                    </div>
                    <div class="insight-actions" style="justify-content:space-between;margin-top:20px;">
                        <div>
                            <button type="button" id="aptBackSetup" class="btn btn-ghost btn-sm">Change topic</button>
                            ${currentIndex > 0 ? `<button type="button" id="aptPrev" class="btn btn-secondary btn-sm">Previous</button>` : ""}
                        </div>
                        <div>
                            ${currentIndex < total - 1
                                ? `<button type="button" id="aptNext" class="btn btn-primary">Next Question</button>`
                                : `<button type="button" id="aptFinish" class="btn btn-primary">Finish &amp; Review</button>`}
                        </div>
                    </div>
                </div>
            `;

            body.querySelectorAll('input[name="apt_opt"]').forEach((radio) => {
                radio.addEventListener("change", () => {
                    answers[q.id] = Number(radio.value);
                });
            });
            body.querySelector("#aptBackSetup").addEventListener("click", () => {
                if (window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState("apt-step", { stage: "setup" }, buildAptUrl(null), "Choose Topic");
                }
                renderSetup();
            });
            body.querySelector("#aptPrev")?.addEventListener("click", () => {
                currentIndex--;
                if (window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState("apt-step", { stage: "question", qIdx: currentIndex }, buildAptUrl("q" + (currentIndex + 1)), `Question ${currentIndex + 1}`);
                }
                renderQuestion();
            });
            body.querySelector("#aptNext")?.addEventListener("click", () => {
                currentIndex++;
                if (window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState("apt-step", { stage: "question", qIdx: currentIndex }, buildAptUrl("q" + (currentIndex + 1)), `Question ${currentIndex + 1}`);
                }
                renderQuestion();
            });
            body.querySelector("#aptFinish")?.addEventListener("click", submitSession);
        }

        async function submitSession() {
            const payload = {};
            activeQuestions.forEach((q) => {
                payload[q.id] = answers[q.id] !== undefined ? answers[q.id] : -1;
            });
            body.innerHTML = `<div class="analysis-loading"><p class="loading-note">Grading your responses...</p></div>`;
            const r = await api("/api/aptitude/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ answers: payload })
            });
            const j = await r.json();
            if (!j.success) return renderSetup();
            const d = j.data;
            body.innerHTML = `
                <div class="cb-step-stage">
                    <div class="result-header-top">
                        <div>
                            <span class="result-label">Performance Summary</span>
                            <h2>${d.score} / ${d.total} Correct (${d.percentage}%)</h2>
                        </div>
                        <button type="button" id="aptRestart" class="btn btn-primary btn-sm">Practice Again</button>
                    </div>
                    <div class="insight-note">
                        ${(d.details || []).map((dt, idx) => `
                            <div class="insight-reason ${dt.isCorrect ? "insight-low" : "insight-high"}">
                                <strong>${idx + 1}. ${esc(dt.question)}</strong>
                                <p>${dt.isCorrect ? "Correct." : "Incorrect."} ${esc(dt.explanation)}</p>
                            </div>
                        `).join("")}
                    </div>
                </div>
            `;
            lastSummaryHtml = body.innerHTML;
            if (window.CareerBridgeNav) {
                window.CareerBridgeNav.pushSubState("apt-step", { stage: "summary" }, buildAptUrl("summary"), "Performance Summary");
            }
            if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                window.cbUpdateFeatureBreadcrumb([{ label: "Performance Summary" }]);
            }
            body.querySelector("#aptRestart").addEventListener("click", () => {
                if (window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState("apt-step", { stage: "setup" }, buildAptUrl(null), "Choose Topic");
                }
                renderSetup();
            });
        }

        if (window.CareerBridgeNav) {
            window.CareerBridgeNav.onStateChange((evt) => {
                if (!container.isConnected) return;
                if (evt.subKey === "apt-step" && evt.subData) {
                    if (evt.subData.stage === "summary" && lastSummaryHtml) {
                        body.innerHTML = lastSummaryHtml;
                        body.querySelector("#aptRestart")?.addEventListener("click", renderSetup);
                        if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                            window.cbUpdateFeatureBreadcrumb([{ label: "Performance Summary" }]);
                        }
                        return;
                    }
                    if (evt.subData.stage === "question" && activeQuestions.length) {
                        currentIndex = Math.max(0, Math.min(activeQuestions.length - 1, Number(evt.subData.qIdx) || 0));
                        renderQuestion();
                        return;
                    }
                }
                renderSetup();
            });
        }

        renderSetup();
    }

    // ------------------------------------------------------------------
    // 6. COMPANY-WISE INTERVIEW PREP
    // ------------------------------------------------------------------
    async function renderCompanyPrep(container) {
        container.innerHTML = `<div class="resume-feature"><div class="resume-header"><span class="result-label">Interview Tracks</span><h1>Company-Wise Interview Preparation</h1><p>Structured preparation tracks mapped directly to Career Bridge coding &amp; SQL challenges.</p></div><div id="cpBody"><p class="loading-note">Loading tracks...</p></div></div>`;
        const body = container.querySelector("#cpBody");
        const res = await api("/api/company-prep");
        const json = await res.json();
        const tracks = json.tracks || [];

        body.innerHTML = `<div class="sg-cards-grid">${tracks.map((t) => `
            <div class="sg-detail-card">
                <h3>${esc(t.name)}</h3>
                <h4 class="insight-sub">Key Focus Areas</h4>
                <div class="skills-container">${(t.focus || []).map((f) => `<span class="skill-tag">${esc(f)}</span>`).join("")}</div>
                <h4 class="insight-sub">Typical Rounds</h4>
                <ol class="learning-list">${(t.rounds || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ol>
                <h4 class="insight-sub">Recommended Coding Problems</h4>
                <div class="cb-tags-row">
                    ${(t.problems || []).map((p) => `<a href="feature.html?feature=practice&cat=learning-practice&problem=${encodeURIComponent(p.id)}" class="btn btn-secondary btn-sm">${esc(p.title)} (${esc(p.difficulty)})</a>`).join("")}
                </div>
            </div>
        `).join("")}</div>`;
    }

    // ------------------------------------------------------------------
    // 7. JOB & INTERNSHIP APPLICATION TRACKER
    // ------------------------------------------------------------------
    async function renderTracker(container) {
        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <span class="result-label">Saved Opportunities</span>
                    <h1>Opportunities Tracker</h1>
                    <p>Save target roles and track your application stages. Career Bridge does not display fabricated live job listings; add external opportunities you are applying to below.</p>
                </div>
                <div class="card">
                    <form id="appAddForm" class="profile-form-grid">
                        <div class="form-field"><label for="appCompany">Company</label><input id="appCompany" class="input" required placeholder="e.g. Acme Corp"></div>
                        <div class="form-field"><label for="appRole">Role</label><input id="appRole" class="input" required placeholder="e.g. Software Engineer Intern"></div>
                        <div class="form-field">
                            <label for="appStatus">Status</label>
                            <select id="appStatus" class="select">
                                <option>Saved</option><option>Applied</option><option>Online Test</option><option>Interview</option><option>Offer</option><option>Rejected</option>
                            </select>
                        </div>
                        <div class="form-field"><label for="appLink">Job Link (Optional)</label><input id="appLink" class="input" placeholder="https://..."></div>
                        <div class="form-field full-width"><label for="appNotes">Notes</label><input id="appNotes" class="input" placeholder="Referral, deadline, or key requirements"></div>
                        <div class="full-width"><button type="submit" class="btn btn-primary">Add Application</button></div>
                    </form>
                </div>
                <div id="appList" class="card insight-note"><p class="loading-note">Loading applications...</p></div>
            </div>
        `;

        const listEl = container.querySelector("#appList");

        async function loadApps() {
            const res = await api("/api/applications");
            const data = await res.json();
            const apps = data.applications || [];
            if (!apps.length) {
                listEl.innerHTML = `<p class="insight-muted">No applications tracked yet. Add your first target role above.</p>`;
                return;
            }
            listEl.innerHTML = `
                <div class="sg-table-wrap">
                    <table class="sg-table">
                        <thead><tr><th>Company</th><th>Role</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${apps.map((a) => `
                                <tr>
                                    <td><strong>${esc(a.company)}</strong>${a.notes ? `<br><small class="insight-muted">${esc(a.notes)}</small>` : ""}</td>
                                    <td>${esc(a.role)}</td>
                                    <td>
                                        <select class="select" data-app-status="${esc(a.id)}">
                                            ${["Saved", "Applied", "Online Test", "Interview", "Offer", "Rejected"].map((st) => `<option ${st === a.status ? "selected" : ""}>${st}</option>`).join("")}
                                        </select>
                                    </td>
                                    <td>${esc(a.appliedDate || "")}</td>
                                    <td><button type="button" class="btn btn-ghost btn-sm" data-app-del="${esc(a.id)}">Delete</button></td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            `;

            listEl.querySelectorAll("[data-app-status]").forEach((sel) => {
                sel.addEventListener("change", async () => {
                    await api(`/api/applications/${encodeURIComponent(sel.getAttribute("data-app-status"))}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: sel.value })
                    });
                });
            });

            listEl.querySelectorAll("[data-app-del]").forEach((btn) => {
                btn.addEventListener("click", async () => {
                    await api(`/api/applications/${encodeURIComponent(btn.getAttribute("data-app-del"))}`, { method: "DELETE" });
                    loadApps();
                });
            });
        }

        container.querySelector("#appAddForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            await api("/api/applications", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    company: container.querySelector("#appCompany").value,
                    role: container.querySelector("#appRole").value,
                    status: container.querySelector("#appStatus").value,
                    link: container.querySelector("#appLink").value,
                    notes: container.querySelector("#appNotes").value
                })
            });
            e.target.reset();
            loadApps();
        });

        loadApps();
    }

    // ------------------------------------------------------------------
    // 8. AI CAREER ASSISTANT
    // ------------------------------------------------------------------
    function renderAssistant(container) {
        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <span class="result-label">AI Guidance</span>
                    <h1>AI Career Assistant</h1>
                    <p>Ask questions about your resume, skill gaps, coding prep, interviews, or career direction — grounded in your real Career Bridgefile.</p>
                </div>
                <div class="card">
                    <div id="chatMessages" class="cb-chat-box">
                        <div class="cb-chat-msg is-ai"><strong>Career Bridge AI:</strong> Ask me what to focus on next, how to improve a project bullet, or how to prepare for an upcoming technical interview.</div>
                    </div>
                    <form id="chatForm" class="cb-chat-form">
                        <input id="chatInput" class="input" placeholder="e.g. What should I prioritize this week based on my resume and coding progress?" required>
                        <button type="submit" id="chatSendBtn" class="btn btn-primary">Send</button>
                    </form>
                </div>
            </div>
        `;

        const box = container.querySelector("#chatMessages");
        const input = container.querySelector("#chatInput");
        const btn = container.querySelector("#chatSendBtn");

        container.querySelector("#chatForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            const q = input.value.trim();
            if (!q) return;
            box.insertAdjacentHTML("beforeend", `<div class="cb-chat-msg is-user"><strong>You:</strong> ${esc(q)}</div>`);
            input.value = "";
            btn.disabled = true;
            try {
                const res = await api("/api/assistant/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ message: q })
                });
                const json = await res.json();
                const link = json.suggestedNextRoute
                    ? `<div style="margin-top:6px;"><a href="${esc(json.suggestedNextRoute)}" class="btn btn-secondary btn-sm">Open Suggested Tool</a></div>`
                    : "";
                box.insertAdjacentHTML("beforeend", `<div class="cb-chat-msg is-ai"><strong>Career Bridge AI:</strong> ${esc(json.reply || "Unable to respond right now.")}${link}</div>`);
                box.scrollTop = box.scrollHeight;
            } finally {
                btn.disabled = false;
            }
        });
    }

    window.CareerCareerSuite = {
        renderSimulation,
        renderShortlist,
        renderNextSkill,
        renderDashboard,
        renderAptitude,
        renderCompanyPrep,
        renderTracker,
        renderAssistant
    };
})();
