/* ==========================================================================
   Career Bridge — Resume Intelligence Suite
   1. ATS Resume Friendliness Analyzer & Job Description Matcher
   2. Resume Truth Checker (Credibility & Interview Defense)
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

    function renderATS(container) {
        const saved = getLocalProfile();
        const hasSaved = Boolean(saved && (saved.currentSkills?.length || saved.projects?.length || saved.degree));

        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <span class="result-label">ATS Compatibility &amp; JD Match</span>
                    <h1>ATS Resume Friendliness Analyzer</h1>
                    <p>Check structural readability, formatting, measurable achievements, and compare your PDF or DOCX resume against any Job Description.</p>
                </div>

                <div class="alert alert-info">
                    <span>Guidance indicator only: generated ATS scores estimate formatting and keyword alignment and do not guarantee shortlisting or replicate any proprietary employer ATS.</span>
                </div>

                <div class="card">
                    <div class="insight-source-grid">
                        <div class="form-field">
                            <label for="atsResumeFile">Upload Resume (PDF or DOCX)</label>
                            <input type="file" id="atsResumeFile" class="input" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
                            <p class="field-help">${hasSaved ? "Optional: leave empty to use your last analyzed resume profile." : "Upload a PDF or DOCX resume to evaluate."}</p>
                        </div>
                        <div class="form-field">
                            <label for="atsTargetCareer">Target Role (Benchmark)</label>
                            <input id="atsTargetCareer" class="input" value="${esc(saved?.targetCareer || "Software Developer")}" placeholder="e.g. Software Developer, Data Analyst">
                        </div>
                    </div>

                    <div class="form-field insight-note">
                        <label for="atsJdText">Job Description (Optional — Paste JD for Keyword &amp; Role Match)</label>
                        <textarea id="atsJdText" class="textarea" rows="5" placeholder="Paste the target job description here to analyze matching skills, missing keywords, project relevance, and experience alignment..."></textarea>
                    </div>

                    <div class="form-field insight-note">
                        <label for="atsJdFile">Or Upload Job Description (PDF / DOCX)</label>
                        <input type="file" id="atsJdFile" class="input" accept=".pdf,.docx">
                    </div>

                    <div class="insight-actions">
                        <button type="button" id="atsRunBtn" class="btn btn-primary">Run ATS &amp; JD Analysis</button>
                    </div>
                </div>

                <div id="atsResult" class="resume-result" aria-live="polite"></div>
            </div>
        `;

        const resEl = container.querySelector("#atsResult");
        const runBtn = container.querySelector("#atsRunBtn");
        let lastAtsHtml = "";

        function buildAtsUrl(view) {
            const sp = new URLSearchParams(window.location.search);
            if (view) sp.set("view", view);
            else sp.delete("view");
            return "feature.html?" + sp.toString();
        }

        async function run(useSavedOnly = false, pushHistory = false) {
            const file = container.querySelector("#atsResumeFile").files[0];
            const jdFile = container.querySelector("#atsJdFile").files[0];
            const jdText = container.querySelector("#atsJdText").value.trim();
            const targetCareer = container.querySelector("#atsTargetCareer").value.trim();

            if (!file && !hasSaved) {
                resEl.innerHTML = `<div class="error-box"><h3>Resume required</h3><p>Please upload a PDF or DOCX resume (or analyze your resume first).</p></div>`;
                return;
            }

            runBtn.disabled = true;
            resEl.innerHTML = `<div class="analysis-loading"><h3>Analyzing ATS compatibility...</h3><p class="loading-note">Evaluating structure, formatting, readability, and keywords...</p></div>`;

            try {
                const form = new FormData();
                if (file && !useSavedOnly) form.append("resume", file);
                if (jdFile) form.append("jdFile", jdFile);
                if (jdText) form.append("jobDescription", jdText);
                if (targetCareer) form.append("targetCareer", targetCareer);
                if (!file && saved) form.append("profile", JSON.stringify(saved));

                const response = await api("/api/resume/ats", { method: "POST", body: form });
                const json = await response.json();
                if (!response.ok || !json.success) throw new Error(json.message || "ATS analysis failed.");

                const d = json.data;
                const bandCls = d.atsScore >= 80 ? "chip-success" : d.atsScore >= 60 ? "chip-warning" : "chip-danger";

                resEl.innerHTML = `
                    <div class="resume-analysis-result">
                        <div class="result-header">
                            <div class="result-header-top">
                                <div>
                                    <span class="result-label">ATS Compatibility Assessment</span>
                                    <h2>${d.atsScore}% · ${esc(d.compatibilityBand)}</h2>
                                    <p>${esc(d.disclaimer)}</p>
                                </div>
                                <span class="chip ${bandCls}">${esc(d.fileFormat)} · ${d.atsScore}/100</span>
                            </div>
                            <div class="score-bar"><span class="score-bar-fill" style="transform:scaleX(${(d.atsScore / 100).toFixed(4)})"></span></div>
                            <div class="sg-summary-stats">
                                <div class="sg-stat-tile"><span>Word Count</span><strong>${d.stats?.wordCount ?? 0}</strong></div>
                                <div class="sg-stat-tile"><span>Action Verbs</span><strong>${d.stats?.actionVerbsFound ?? 0}</strong></div>
                                <div class="sg-stat-tile"><span>Quantified Metrics</span><strong>${d.stats?.measurableMetricsFound ?? 0}</strong></div>
                                <div class="sg-stat-tile"><span>Portfolio Links</span><strong>${(d.stats?.hasLinkedIn ? 1 : 0) + (d.stats?.hasGitHub ? 1 : 0)} / 2</strong></div>
                            </div>
                        </div>

                        ${d.jdMatch ? `
                            <div class="analysis-section">
                                <div class="result-header-top">
                                    <div>
                                        <h3>Job Description Match Breakdown</h3>
                                        <p>Explainable comparison across keywords, projects, and experience.</p>
                                    </div>
                                    <span class="chip chip-accent">${d.jdMatch.overallMatch}% Overall Match</span>
                                </div>
                                <div class="sg-cards-grid insight-note">
                                    ${(d.jdMatch.breakdown || []).map((b) => `
                                        <div class="sg-detail-card">
                                            <div class="sg-detail-card-head">
                                                <h4>${esc(b.factor)}</h4>
                                                <span class="chip">${b.score}%</span>
                                            </div>
                                            <p class="insight-muted">${esc(b.detail)}</p>
                                        </div>
                                    `).join("")}
                                </div>
                                <div class="insight-two insight-note">
                                    <div>
                                        <h4 class="insight-sub">Matching Skills &amp; Keywords</h4>
                                        <div class="skills-container">
                                            ${(d.jdMatch.matchedKeywords || []).length
                                                ? d.jdMatch.matchedKeywords.map((k) => `<span class="chip chip-success">${esc(k)}</span>`).join("")
                                                : `<p class="insight-muted">None detected.</p>`}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 class="insight-sub">Missing Skills &amp; Keyword Gaps</h4>
                                        <div class="skills-container">
                                            ${(d.jdMatch.missingKeywords || []).length
                                                ? d.jdMatch.missingKeywords.map((k) => `<span class="chip chip-warning">${esc(k)}</span>`).join("")
                                                : `<p class="insight-muted">No major keyword gaps found.</p>`}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ` : ""}

                        <div class="analysis-section">
                            <h3>Section-Wise Feedback</h3>
                            <div class="sg-table-wrap">
                                <table class="sg-table">
                                    <thead><tr><th>Section</th><th>Status</th><th>Feedback</th></tr></thead>
                                    <tbody>
                                        ${(d.sectionFeedback || []).map((s) => `
                                            <tr>
                                                <td><strong>${esc(s.section)}</strong></td>
                                                <td><span class="chip ${s.status === "Good" || s.status === "Present" ? "chip-success" : "chip-warning"}">${esc(s.status)}</span></td>
                                                <td>${esc(s.feedback)}</td>
                                            </tr>
                                        `).join("")}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div class="insight-two">
                            <div class="analysis-section">
                                <h3>Formatting &amp; Readability Checks</h3>
                                ${(d.formattingIssues || []).length
                                    ? d.formattingIssues.map((f) => `
                                        <div class="insight-reason insight-${f.severity}">
                                            <strong>${esc(f.issue)}</strong>
                                            <p>${esc(f.fix)}</p>
                                        </div>
                                    `).join("")
                                    : `<p class="insight-muted">No major ATS formatting issues detected.</p>`}
                            </div>

                            <div class="analysis-section">
                                <h3>Actionable Fixes &amp; AI Notes</h3>
                                ${d.readabilitySummary ? `<p><strong>Readability Summary:</strong> ${esc(d.readabilitySummary)}</p>` : ""}
                                <ul class="learning-list">
                                    ${(d.actionableFixes || []).map((fx) => `<li>${esc(fx)}</li>`).join("")}
                                    ${(d.grammarAndClarityNotes || []).map((g) => `<li>${esc(g)}</li>`).join("")}
                                </ul>
                            </div>
                        </div>
                    </div>
                `;
                resEl.style.display = "block";
                lastAtsHtml = resEl.innerHTML;
                if (pushHistory && window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState("ats-report", { view: "report" }, buildAtsUrl("report"), "ATS Report");
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([{ label: "ATS Report" }]);
                    }
                }
            } catch (err) {
                resEl.innerHTML = `<div class="error-box"><h3>ATS Analysis Failed</h3><p>${esc(err.message)}</p></div>`;
            } finally {
                runBtn.disabled = false;
            }
        }

        runBtn.addEventListener("click", () => run(false, true));
        if (window.CareerBridgeNav) {
            window.CareerBridgeNav.onStateChange((evt) => {
                if (!container.isConnected) return;
                if (evt.subKey === "ats-report" && lastAtsHtml) {
                    resEl.innerHTML = lastAtsHtml;
                    resEl.style.display = "block";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([{ label: "ATS Report" }]);
                    }
                } else {
                    resEl.style.display = "none";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([]);
                    }
                }
            });
        }
        if (hasSaved) run(true, false);
    }

    function renderTruth(container) {
        const saved = getLocalProfile();
        const hasSaved = Boolean(saved && (saved.currentSkills?.length || saved.projects?.length || saved.experience?.length));

        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <span class="result-label">Credibility &amp; Interview Defense</span>
                    <h1>Resume Truth Checker</h1>
                    <p>Identify unsupported skills, unclear technical statements, inconsistent dates, and high-magnitude claims — and prepare crisp interview defenses.</p>
                </div>

                <div class="alert alert-warning">
                    <span>This tool reviews internal resume consistency and evidence support to help you prepare for interviews. It never accuses dishonesty or performs external background verification.</span>
                </div>

                <div class="card">
                    <div class="insight-source-grid">
                        <div class="insight-source">
                            <h4>Analyze Saved Resume</h4>
                            <p class="insight-muted">${hasSaved ? "Use the resume profile currently saved in Career Bridge." : "No saved resume profile found yet."}</p>
                            <button type="button" id="truthSavedBtn" class="btn btn-primary" ${hasSaved ? "" : "disabled"}>Check Saved Resume</button>
                        </div>
                        <div class="insight-source">
                            <h4>Or Upload PDF / DOCX</h4>
                            <input type="file" id="truthFile" class="input" accept=".pdf,.docx">
                            <button type="button" id="truthUploadBtn" class="btn btn-secondary" style="margin-top:8px;">Upload &amp; Run Truth Check</button>
                        </div>
                    </div>
                </div>

                <div id="truthResult" class="resume-result" aria-live="polite"></div>
            </div>
        `;

        const resEl = container.querySelector("#truthResult");
        let lastTruthHtml = "";

        function buildTruthUrl(view) {
            const sp = new URLSearchParams(window.location.search);
            if (view) sp.set("view", view);
            else sp.delete("view");
            return "feature.html?" + sp.toString();
        }

        const catMeta = {
            unsupported: { label: "Unsupported", cls: "chip-warning" },
            unclear: { label: "Unclear", cls: "chip-neutral" },
            inconsistent: { label: "Inconsistent", cls: "chip-danger" },
            potentially_exaggerated: { label: "Potentially Exaggerated", cls: "chip-danger" }
        };

        async function runTruth(file, pushHistory = false) {
            resEl.innerHTML = `<div class="analysis-loading"><h3>Running credibility &amp; evidence cross-check...</h3><p class="loading-note">Checking skills against projects, dates, metrics, and clarity...</p></div>`;
            try {
                const form = new FormData();
                if (file) form.append("resume", file);
                else if (saved) form.append("profile", JSON.stringify(saved));

                const response = await api("/api/resume/truth-check", { method: "POST", body: form });
                const json = await response.json();
                if (!response.ok || !json.success) throw new Error(json.message || "Truth check failed.");

                const d = json.data;
                const c = d.counts || {};
                const scoreCls = d.credibilityScore >= 80 ? "chip-success" : d.credibilityScore >= 60 ? "chip-warning" : "chip-danger";

                resEl.innerHTML = `
                    <div class="resume-analysis-result">
                        <div class="result-header">
                            <div class="result-header-top">
                                <div>
                                    <span class="result-label">Credibility Assessment</span>
                                    <h2>${d.credibilityScore}% · ${esc(d.credibilityAssessment)}</h2>
                                    <p>${esc(d.overallSummary || d.disclaimer)}</p>
                                </div>
                                <span class="chip ${scoreCls}">${d.credibilityScore}/100</span>
                            </div>
                            <div class="sg-summary-stats">
                                <div class="sg-stat-tile"><span>Unsupported</span><strong>${c.unsupported ?? 0}</strong></div>
                                <div class="sg-stat-tile"><span>Unclear</span><strong>${c.unclear ?? 0}</strong></div>
                                <div class="sg-stat-tile"><span>Inconsistent</span><strong>${c.inconsistent ?? 0}</strong></div>
                                <div class="sg-stat-tile"><span>Potentially Exaggerated</span><strong>${c.potentially_exaggerated ?? 0}</strong></div>
                            </div>
                        </div>

                        <div class="analysis-section">
                            <h3>Findings &amp; Suggested Corrections</h3>
                            ${(d.findings || []).length ? (d.findings || []).map((f) => {
                                const meta = catMeta[f.category] || catMeta.unclear;
                                return `
                                    <div class="sg-detail-card" style="margin-bottom:12px;">
                                        <div class="sg-detail-card-head">
                                            <strong>${esc(f.claim)}</strong>
                                            <span class="chip ${meta.cls}">${esc(meta.label)}</span>
                                        </div>
                                        <p><strong>Why flagged:</strong> ${esc(f.explanation)}</p>
                                        <p><strong>Suggested fix:</strong> ${esc(f.suggestedCorrection)}</p>
                                        ${f.defenseQuestion ? `<p class="insight-muted"><strong>Likely interview question:</strong> ${esc(f.defenseQuestion)}</p>` : ""}
                                    </div>
                                `;
                            }).join("") : `<div class="alert alert-success"><span>No major credibility or evidence gaps detected.</span></div>`}
                        </div>

                        <div class="analysis-section">
                            <h3>Tailored Interview Defense Questions</h3>
                            <p class="insight-muted">Check off each question once you can answer it clearly with concrete implementation details.</p>
                            ${(d.defenseQuestions || []).map((q) => `
                                <label class="insight-check">
                                    <input type="checkbox">
                                    <span>${esc(q)}</span>
                                </label>
                            `).join("")}
                        </div>
                    </div>
                `;
                resEl.style.display = "block";
                lastTruthHtml = resEl.innerHTML;
                if (pushHistory && window.CareerBridgeNav) {
                    window.CareerBridgeNav.pushSubState("truth-report", { view: "report" }, buildTruthUrl("report"), "Credibility Report");
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([{ label: "Credibility Report" }]);
                    }
                }
            } catch (err) {
                resEl.innerHTML = `<div class="error-box"><h3>Truth Check Failed</h3><p>${esc(err.message)}</p></div>`;
            }
        }

        container.querySelector("#truthSavedBtn").addEventListener("click", () => runTruth(null, true));
        container.querySelector("#truthUploadBtn").addEventListener("click", () => {
            const f = container.querySelector("#truthFile").files[0];
            if (!f) {
                resEl.innerHTML = `<div class="error-box"><h3>Select a file</h3><p>Choose a PDF or DOCX resume to upload.</p></div>`;
                return;
            }
            runTruth(f, true);
        });

        if (window.CareerBridgeNav) {
            window.CareerBridgeNav.onStateChange((evt) => {
                if (!container.isConnected) return;
                if (evt.subKey === "truth-report" && lastTruthHtml) {
                    resEl.innerHTML = lastTruthHtml;
                    resEl.style.display = "block";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([{ label: "Credibility Report" }]);
                    }
                } else {
                    resEl.style.display = "none";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([]);
                    }
                }
            });
        }

        if (hasSaved) runTruth(null, false);
    }

    window.CareerResumeSuite = { renderATS, renderTruth };
})();
