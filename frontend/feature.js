let cbTemporaryResumePhoto = null;
// =====================================================
// CAREERBRIDGE - FEATURE PAGE
// =====================================================

function cbIcon(name, size, className) {
    if (window.CareerBridgeIcons && typeof window.CareerBridgeIcons.get === "function") {
        return window.CareerBridgeIcons.get(name, size, className);
    }
    return "";
}





// =====================================================

// READ FEATURE FROM URL

// =====================================================



const params = new URLSearchParams(window.location.search);

const feature = params.get("feature");





function cbFetch(url, options) {
    return typeof window.cbApiFetch === "function" ? window.cbApiFetch(url, options) : window.cbTransportFetch(url, options);
}

// =====================================================
// PAGE LOAD
// =====================================================

document.addEventListener("DOMContentLoaded", async function () {
    const token = localStorage.getItem("careerBridgeAuthToken");
    if (token && !localStorage.getItem("careerBridgeProfile")) {
        try {
            const res = await cbFetch("/api/resume/latest");
            const json = await res.json();
            if (json.success && json.data) {
                localStorage.setItem("careerBridgeProfile", JSON.stringify(json.data));
            }
        } catch {
            // ignore offline/auth hydration errors
        }
    }
    setupFeaturePage();
});





// =====================================================

// SETUP FEATURE PAGE

// =====================================================



function setupFeaturePage() {
    const modeSlug = String(feature || "resume").replace(/[^a-zA-Z0-9_-]/g, "");
    if (document.body && modeSlug) {
        document.body.classList.add("workspace-mode-" + modeSlug);
    }

    const resumeSection =

        document.getElementById("resumeFeature");



    const otherSection =

        document.getElementById("otherFeature");



    const otherContent =

        document.getElementById("otherContent");





    // Hide everything first

    if (resumeSection) {

        resumeSection.style.display = "none";

    }



    if (otherSection) {

        otherSection.style.display = "none";

    }





    // =================================================

    // CARD 1 - RESUME ANALYZER

    // =================================================



    if (feature === "resume") {
        if (resumeSection) {
            resumeSection.style.display = "block";
        }
        if (window.CareerBridgeNav) {
            window.CareerBridgeNav.onStateChange((evt) => {
                if (feature !== "resume") return;
                const resEl = document.getElementById("resumeResult");
                if (!resEl) return;
                if (evt.subKey === "resume-report" && lastResumeAnalysisData) {
                    displayResumeAnalysis(lastResumeAnalysisData, { pushHistory: false });
                    resEl.style.display = "block";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([{ label: "Analysis Report" }]);
                    }
                } else {
                    resEl.style.display = "none";
                    if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                        window.cbUpdateFeatureBreadcrumb([]);
                    }
                    window.scrollTo({ top: 0, behavior: "smooth" });
                }
            });
        }
        return;
    }





    // =================================================

    // CARD 2 - 6

    // =================================================



    if (otherSection && otherContent) {



        otherSection.style.display = "block";



        renderFeatureWorkspace(

            feature,

            otherContent

        );

    }

}





// =====================================================

// CARD 1 - ANALYZE RESUME

// =====================================================



async function analyzeResume() {



    const fileInput =

        document.getElementById("resumeFile");



    const result =

        document.getElementById("resumeResult");



    const targetCareerElement =

        document.getElementById("targetCareer");





    if (!fileInput || !result) {



        console.error(

            "Resume elements not found."

        );



        return;

    }





    // =================================================

    // CHECK FILE

    // =================================================



    if (!fileInput.files.length) {
        result.innerHTML = `
            <div class="error-box">
                <h3>Resume required</h3>
                <p>Select a supported resume file before starting your analysis.</p>
                <button type="button" class="btn btn-secondary" onclick="scrollToResumeUpload()">Select a file</button>
            </div>
        `;
        return;
    }





    const file =

        fileInput.files[0];





    // =================================================
    // CHECK SUPPORTED RESUME FORMATS
    // =================================================

    const allowedExtensions = [".pdf",".docx",".jpg",".jpeg",".png",".webp",".tif",".tiff",".txt"];

    const fileName = file.name.toLowerCase();
    const fileExtension = fileName.includes(".")
        ? fileName.slice(fileName.lastIndexOf("."))
        : "";

    if (!allowedExtensions.includes(fileExtension)) {
        result.innerHTML = `
            <div class="error-box">
                <h3>Unsupported file format</h3>
                <p>Please upload PDF, DOCX, JPG, JPEG, PNG, WEBP, TIFF or TXT.</p>
                <button type="button" class="btn btn-secondary" onclick="scrollToResumeUpload()">Choose another file</button>
            </div>
        `;
        return;
    }

    // Maximum upload size: 10 MB
    const maxFileSize = 10 * 1024 * 1024;

    if (file.size > maxFileSize) {
        result.innerHTML = `
            <div class="error-box">
                <h3>File too large</h3>
                <p>Please upload a resume smaller than 10 MB.</p>
                <button type="button" class="btn btn-secondary" onclick="scrollToResumeUpload()">Choose another file</button>
            </div>
        `;
        return;
    }


    // =================================================
    // TARGET CAREER

    // =================================================



    const targetCareer =

        targetCareerElement

            ? targetCareerElement.value

            : "Auto Recommend";





    // =================================================

    // LOADING

    // =================================================



    result.innerHTML = `
        <div class="analysis-loading" aria-live="polite">
            <h3>Analyzing your resume</h3>
            <ul class="loading-steps">
                <li class="loading-step is-done">
                    <div class="loading-step-row">
                        ${cbIcon("check", 16, "loading-step-check")}
                        <span>Reading document</span>
                    </div>
                </li>
                <li class="loading-step is-active">
                    <div class="loading-step-row">
                        <span class="spinner" aria-hidden="true"></span>
                        <span>Extracting skills and experience</span>
                    </div>
                    <div class="loading-bar-track"><div class="loading-bar-indeterminate"></div></div>
                </li>
                <li class="loading-step">
                    <div class="loading-step-row">
                        <span>Building summary and career matches</span>
                    </div>
                </li>
            </ul>
            <p class="loading-note">This usually takes a few seconds.</p>
            <div class="skeleton-grid" aria-hidden="true">
                <div class="skeleton-card"><div class="skeleton-line short"></div><div class="skeleton-line medium"></div><div class="skeleton-line"></div></div>
                <div class="skeleton-card"><div class="skeleton-line short"></div><div class="skeleton-line medium"></div><div class="skeleton-line"></div></div>
            </div>
        </div>
    `;





    // =================================================

    // FORM DATA

    // =================================================



    const formData = new FormData();



    formData.append(

        "resume",

        file

    );



    formData.append(

        "targetCareer",

        targetCareer

    );





    // =================================================

    // SEND TO BACKEND

    // =================================================



    try {



        const response = await cbFetch("/api/analyze-resume", {
            method: "POST",
            body: formData
        });





        // =====================================================
// READ BACKEND RESPONSE
// =====================================================

const data = await response.json();

console.log(
    "Career Bridge Server Response:",
    data
);


// =====================================================
// HANDLE BACKEND ERRORS PROPERLY
// =====================================================

if (!response.ok || !data.success) {
    result.innerHTML = `
        <div class="error-box">
            <h3>Resume analysis failed</h3>
            <p>We could not read that resume file. Please check the file format and try again.</p>
            <button type="button" class="btn btn-primary" onclick="analyzeResume()">Try again</button>
        </div>
    `;
    return;
}


// =====================================================
// SUCCESS
// =====================================================

console.log(
    "Resume analysis successful:",
    data
);


// IMPORTANT:
// Save profile for Cards 2–6

cbTemporaryResumePhoto = data.resumePhoto || null;
saveResumeProfile(data.data, targetCareer);

// Display Card 1 result

displayResumeAnalysis(
    data.data,
    { pushHistory: true }
);




    }


    catch (error) {



        console.error(

            "Resume Analysis Error:",

            error

        );





        result.innerHTML = `
            <div class="error-box">
                <h3>Connection problem</h3>
                <p>We could not reach the analysis service. Please try again in a moment.</p>
                <button type="button" class="btn btn-primary" onclick="analyzeResume()">Try again</button>
            </div>
        `;

    }

}





// =====================================================

// SAVE RESUME PROFILE

// =====================================================



function saveResumeProfile(

    data,

    selectedTargetCareer

) {



    const profile = {



        degree:

            data.degree || "",



        branch:

            data.branch || "",



        specialization:

            data.specialization || "",



        currentSkills:

            Array.isArray(data.currentSkills)

                ? data.currentSkills

                : [],



        experience:

            Array.isArray(data.experience)

                ? data.experience

                : [],



        projects:

            Array.isArray(data.projects)

                ? data.projects

                : [],



        education:

            Array.isArray(data.education)

                ? data.education

                : [],



        certifications:

            Array.isArray(data.certifications)

                ? data.certifications

                : [],



        strengths:

            Array.isArray(data.strengths)

                ? data.strengths

                : [],



        skillsToLearn:

            Array.isArray(data.skillsToLearn)

                ? data.skillsToLearn

                : [],



        careerMatches:

            Array.isArray(data.careerMatches)

                ? data.careerMatches

                : [],



        careerAdvice:

            data.careerAdvice || "",



        targetCareer:

            data.targetCareer ||

            selectedTargetCareer ||

            "Auto Recommend",



        analyzedAt:

            new Date().toISOString()

    };





    localStorage.setItem(

        "careerBridgeProfile",

        JSON.stringify(profile)

    );





    console.log(
        "Career Bridgefile saved:",
        profile
    );

}





// =====================================================

// GET SAVED RESUME PROFILE

// =====================================================



function getResumeProfile() {



    const savedProfile =

        localStorage.getItem(

            "careerBridgeProfile"

        );





    if (!savedProfile) {

        return null;

    }





    try {



        return JSON.parse(

            savedProfile

        );



    }



    catch (error) {



        console.error(

            "Profile read error:",

            error

        );



        return null;

    }

}





// =====================================================

// DISPLAY RESUME ANALYSIS

// =====================================================



let lastResumeAnalysisData = null;

function buildCurrentFeatureUrl(overrides = {}) {
    const sp = new URLSearchParams(window.location.search);
    Object.entries(overrides).forEach(([k, v]) => {
        if (v === null || v === undefined || v === "") sp.delete(k);
        else sp.set(k, String(v));
    });
    return "feature.html?" + sp.toString();
}

function displayResumeAnalysis(data, opts = {}) {
    lastResumeAnalysisData = data;



    const result =

        document.getElementById(

            "resumeResult"

        );





    const degree =

        data.degree ||

        "Not detected";





    const branch =

        data.branch ||

        "Not detected";





    const specialization =

        data.specialization ||

        "Not specified";





    const currentSkills =

        Array.isArray(data.currentSkills)

            ? data.currentSkills

            : [];





    const experience =

        Array.isArray(data.experience)

            ? data.experience

            : [];





    const projects =

        Array.isArray(data.projects)

            ? data.projects

            : [];





    const education =

        Array.isArray(data.education)

            ? data.education

            : [];





    const certifications =

        Array.isArray(data.certifications)

            ? data.certifications

            : [];





    const strengths =

        Array.isArray(data.strengths)

            ? data.strengths

            : [];





    const skillsToLearn =

        Array.isArray(data.skillsToLearn)

            ? data.skillsToLearn

            : [];





    const careerMatches =

        Array.isArray(data.careerMatches)

            ? data.careerMatches

            : [];





    const careerAdvice =

        data.careerAdvice ||

        "Continue improving your technical skills and projects.";





    // =================================================
    // RESUME OVERVIEW AND STRUCTURE (ADDED; EXISTING CODE PRESERVED)
    // =================================================

    const resumeSections = [
        { name: "Technical Skills", found: currentSkills.length > 0 },
        { name: "Projects", found: projects.length > 0 },
        { name: "Experience / Internship", found: experience.length > 0 },
        { name: "Education", found: education.length > 0 || degree !== "Not detected" || branch !== "Not detected" },
        { name: "Certifications", found: certifications.length > 0 }
    ];

    const structurePercentage = Math.round(
        resumeSections.filter(section => section.found).length / resumeSections.length * 100
    );

    const resumeStructureHTML = resumeSections.map(section => `
        <li class="detail-list-item">
            <span>${escapeHTML(section.name)}</span>
            <span class="chip ${section.found ? "chip-success" : "chip-warning"}">${section.found ? "Detected" : "Not detected"}</span>
        </li>
    `).join("");

    const skillsHTML = currentSkills.length
        ? `<div class="skills-container">${currentSkills.map(skill => `
            <span class="skill-tag">${escapeHTML(formatSkill(skill))}</span>
        `).join("")}</div>`
        : `<p class="insight-muted">No skills detected.</p>`;

    const skillsToLearnHTML = skillsToLearn.length
        ? `<div class="skills-container">${skillsToLearn.map(skill => `
            <span class="chip chip-warning"><span class="sr-only">Skill gap: </span>${escapeHTML(formatSkill(skill))}</span>
        `).join("")}</div>`
        : `<p class="insight-muted">No major skill gaps detected.</p>`;

    const careerHTML = careerMatches.length
        ? careerMatches.map(career => {
            if (typeof career === "string") {
                return `
                    <div class="career-card">
                        <h4>${escapeHTML(career)}</h4>
                        <p>Recommended based on your profile.</p>
                    </div>
                `;
            }

            const careerName =
                career.career ||
                career.title ||
                career.role ||
                "Career option";

            const reason =
                career.reason ||
                career.explanation ||
                "Suitable career based on your resume.";

            return `
                <div class="career-card">
                    <h4>${escapeHTML(String(careerName))}</h4>
                    <p>${escapeHTML(String(reason))}</p>
                </div>
            `;
        }).join("")
        : `<p class="insight-muted">No career matches returned.</p>`;

    const projectsHTML = projects.length
        ? projects.map(project => `
            <li>${escapeHTML(formatObject(project))}</li>
        `).join("")
        : `<li>No projects found in resume.</li>`;

    const certificationsHTML = certifications.length
        ? certifications.map(certificate => `
            <li>${escapeHTML(formatObject(certificate))}</li>
        `).join("")
        : `<li>No certifications found.</li>`;

    const experienceHTML = experience.length
        ? experience.map(item => `
            <li>${escapeHTML(formatObject(item))}</li>
        `).join("")
        : `<li>No experience listed.</li>`;

    const educationHTML = education.length
        ? education.map(item => `
            <li>${escapeHTML(formatObject(item))}</li>
        `).join("")
        : `<li>Education details detected from degree and branch.</li>`;

    const strengthsHTML = strengths.length
        ? `<div class="skills-container">${strengths.map(strength => `
            <span class="chip chip-success"><span class="sr-only">Strength: </span>${escapeHTML(formatObject(strength))}</span>
        `).join("")}</div>`
        : `<p class="insight-muted">Strengths will be refined as you add more project and experience details.</p>`;

    result.innerHTML = `
        <div class="resume-analysis-result">
            <div class="result-header">
                <div class="result-header-top">
                    <div>
                        <span class="result-label">Readiness overview</span>
                        <h2><span data-count-to="${structurePercentage}" data-count-suffix="%">${structurePercentage}%</span> profile completeness</h2>
                        <p>${currentSkills.length} skills, ${projects.length} projects, and ${experience.length} experience entries detected.</p>
                    </div>
                    <span class="chip chip-success">Saved</span>
                </div>
                <div class="score-bar" role="progressbar" aria-valuenow="${structurePercentage}" aria-valuemin="0" aria-valuemax="100">
                    <span class="score-bar-fill" data-fill-width="${structurePercentage}" style="transform:scaleX(${(structurePercentage / 100).toFixed(4)})"></span>
                </div>
            </div>

            <div class="analysis-section">
                <div class="section-heading">
                    <h3>Current skills</h3>
                    <p>Skills identified from your resume.</p>
                </div>
                ${skillsHTML}
            </div>

            <div class="analysis-section">
                <div class="section-heading">
                    <h3>Skill gaps</h3>
                    <p>Skills to build for stronger role alignment.</p>
                </div>
                ${skillsToLearnHTML}
            </div>

            <details class="analysis-section">
                <summary style="cursor:pointer;font-weight:600;">Education (${escapeHTML(degree)} · ${escapeHTML(branch)})</summary>
                <div class="profile-grid insight-note">
                    <div class="meta-tile">
                        <span>Degree</span>
                        <strong>${escapeHTML(degree)}</strong>
                    </div>
                    <div class="meta-tile">
                        <span>Branch</span>
                        <strong>${escapeHTML(branch)}</strong>
                    </div>
                    <div class="meta-tile">
                        <span>Specialization</span>
                        <strong>${escapeHTML(specialization)}</strong>
                    </div>
                </div>
                <ul class="detail-list insight-note">${educationHTML}</ul>
            </details>

            <div class="analysis-section">
                <div class="section-heading">
                    <h3>Projects</h3>
                </div>
                <ul class="detail-list">${projectsHTML}</ul>
            </div>

            <div class="analysis-section">
                <div class="section-heading">
                    <h3>Experience</h3>
                </div>
                <ul class="detail-list">${experienceHTML}</ul>
            </div>

            <details class="analysis-section">
                <summary style="cursor:pointer;font-weight:600;">Certifications (${certifications.length}) &amp; Strengths (${strengths.length})</summary>
                <div class="insight-note">
                    <h4>Certifications</h4>
                    <ul class="detail-list">${certificationsHTML}</ul>
                </div>
                <div class="insight-note">
                    <h4>Strengths</h4>
                    ${strengthsHTML}
                </div>
            </details>

            <div class="analysis-section">
                <div class="section-heading">
                    <h3>Recommended career paths</h3>
                    <p>Roles that fit your current profile.</p>
                </div>
                <div class="career-grid">${careerHTML}</div>
            </div>

            <details class="analysis-section">
                <summary style="cursor:pointer;font-weight:600;">Resume section structure (${structurePercentage}%)</summary>
                <ul class="detail-list insight-note">${resumeStructureHTML}</ul>
            </details>

            <div class="career-advice-box">
                <span class="result-label">Recommendations</span>
                <h3>Next steps</h3>
                <p>${escapeHTML(careerAdvice)}</p>
            </div>

            <div class="insight-actions">
                <button type="button" class="btn btn-primary" onclick="window.location.href='feature.html?feature=ats&cat=resume-profile'">
                    Run ATS &amp; JD Match
                </button>
                <button type="button" class="btn btn-secondary" onclick="window.location.href='feature.html?feature=truth&cat=resume-profile'">
                    Run Resume Truth Checker
                </button>
                <button type="button" class="btn btn-secondary" onclick="scrollToResumeUpload()">
                    Analyze another resume
                </button>
            </div>
        </div>
    `;

        const visual = data.visualAnalysis;
    if (visual) {
        const section = document.createElement("div");
        section.className = "analysis-section";
        const heading = document.createElement("h3");
        heading.textContent = "Resume Visual and Photo Analysis";
        section.appendChild(heading);
if (visual.photoPresent && typeof cbTemporaryResumePhoto === "string" && cbTemporaryResumePhoto.startsWith("data:image/jpeg;base64,")) {
    const photo = document.createElement("img");
    photo.src = cbTemporaryResumePhoto;
    photo.alt = "Profile photo extracted from uploaded resume";
    Object.assign(photo.style, {width:"140px",maxWidth:"100%",maxHeight:"180px",objectFit:"contain",borderRadius:"12px",display:"block",margin:"16px 0"});
    section.appendChild(photo);
    cbTemporaryResumePhoto = null;
} else if (visual.photoPresent) {
    const note = document.createElement("p");
    note.textContent = "Photo detected, but image preview is unavailable.";
    section.appendChild(note);
}

        const rows = [
            ["Profile photo", visual.photoPresent ? "Detected" : "Not detected"],
            ["Photo presentation", visual.photoPresent ? visual.photoAnalysis : "No photo detected"],
            ["Resume layout", visual.layoutAnalysis],
            ["Readability", visual.readabilityAnalysis],
            ["ATS formatting", visual.atsVisualFeedback]
        ];
        rows.forEach(([label,value]) => {
            const title = document.createElement("h4");
            title.textContent = label;
            const text = document.createElement("p");
            text.textContent = value || "Not available";
            section.append(title,text);
        });
        const list = document.createElement("ul");
        list.className = "detail-list";
        (Array.isArray(visual.visualSuggestions) ? visual.visualSuggestions : []).forEach(value => {
            const li = document.createElement("li");
            li.textContent = String(value);
            list.appendChild(li);
        });
        section.appendChild(list);
        const root = result.querySelector(".resume-analysis-result");
        const actions = root?.querySelector(".insight-actions");
        if (root) root.insertBefore(section, actions || null);
    }
    result.style.display = "block";

    if (opts.pushHistory && window.CareerBridgeNav) {
        window.CareerBridgeNav.pushSubState(
            "resume-report",
            { view: "report" },
            buildCurrentFeatureUrl({ view: "report" }),
            "Analysis Report"
        );
        if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
            window.cbUpdateFeatureBreadcrumb([{ label: "Analysis Report" }]);
        }
    }

    result.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

}





// =====================================================

// CAREER SKILL REQUIREMENTS

// =====================================================



const careerSkills = {



    "Software Developer": [

        "Python",

        "C++",

        "Java",

        "Data Structures",

        "Algorithms",

        "SQL",

        "Git"

    ],



    "Full Stack Web Developer": [

        "HTML",

        "CSS",

        "JavaScript",

        "React",

        "Node.js",

        "Express",

        "MongoDB",

        "Git"

    ],



    "Python Developer": [

        "Python",

        "SQL",

        "Git",

        "Data Structures",

        "Algorithms"

    ],



    "Data Analyst": [

        "Python",

        "SQL",

        "Excel",

        "Statistics",

        "Data Visualization"

    ],



    "AI / ML Engineer": [

        "Python",

        "Machine Learning",

        "Statistics",

        "SQL",

        "NumPy",

        "Pandas"

    ],



    "Cloud Engineer": [

        "Linux",

        "Networking",

        "AWS",

        "Docker",

        "Git"

    ],



    "Embedded Systems Engineer": [

        "C",

        "C++",

        "Microcontrollers",

        "Embedded Systems",

        "Digital Electronics",

        "Communication Protocols"

    ]

};





// =====================================================

// FEATURE INFORMATION

// =====================================================



const featureInfo = {
    jobs: {
        icon: "",
        title: "Job match score",
        subtitle: "Compare your resume profile with target job requirements."
    },
    skills: {
        icon: "",
        title: "Skill gap report",
        subtitle: "Discover the skills you need to build for your target role."
    },
    roadmap: {
        icon: "",
        title: "Learning roadmap",
        subtitle: "Follow a step-by-step study plan based on your resume."
    },
    internships: {
        icon: "",
        title: "Internship finder",
        subtitle: "Check internship readiness using your saved resume profile."
    },
    interview: {
        icon: "",
        title: "Interview practice",
        subtitle: "Practice interview questions based on your resume."
    },
    resumeBuilder: {
        icon: "",
        title: "Resume builder",
        subtitle: "Create a printable resume using your education, skills, projects, and certifications."
    },
    practice: {
        icon: "",
        title: "Coding practice",
        subtitle: "Practice coding questions for technical interviews and placements."
    },
    shortlist: {
        icon: "",
        title: "Shortlist review",
        subtitle: "Find likely reasons your resume may not be shortlisted and how to address them."
    },
    nextskill: {
        icon: "",
        title: "Next skill planner",
        subtitle: "Get your next skills in priority order, with a simple learning roadmap."
    },
    truth: {
        icon: "",
        title: "Resume question prep",
        subtitle: "Review your resume claims and prepare to explain them in interviews."
    },
    simulation: {
        icon: "",
        title: "Career path simulator",
        subtitle: "Complete realistic role deliverables with rubric evaluation."
    },
    dashboard: {
        icon: "",
        title: "Career dashboard",
        subtitle: "Unified view of your real Career Bridgegress."
    },
    ats: {
        icon: "",
        title: "ATS & JD analyzer",
        subtitle: "Check ATS friendliness and match against job descriptions."
    },
    sqlStudio: {
        icon: "",
        title: "SQL Practice Studio",
        subtitle: "Write and test real SQL queries on an embedded SQLite engine."
    },
    codingArena: {
        icon: "",
        title: "Coding & SQL Arena",
        subtitle: "Practice DSA, programming fundamentals, and real SQL queries."
    },
    aptitude: {
        icon: "",
        title: "Aptitude & CS mock test",
        subtitle: "Practice quantitative, logical, and CS fundamentals assessments."
    },
    companyPrep: {
        icon: "",
        title: "Company-wise prep",
        subtitle: "Curated interview tracks linked to real coding challenges."
    },
    tracker: {
        icon: "",
        title: "Application tracker",
        subtitle: "Track jobs, internships, tests, and interview stages."
    },
    assistant: {
        icon: "",
        title: "AI career assistant",
        subtitle: "Get career guidance grounded in your real profile and activity."
    }
};





// =====================================================

// RENDER OTHER FEATURE

// =====================================================



function renderFeatureWorkspace(type, container) {
    if (type === "resumeBuilder") {
        renderResumeBuilder(container);
        return;
    }
    if ((type === "practice" || type === "codingArena") && window.CareerCodingArena) {
        window.CareerCodingArena.render(container, { tab: "problems" });
        return;
    }
    if (type === "sqlStudio" && window.CareerCodingArena) {
        window.CareerCodingArena.render(container, { tab: "sql" });
        return;
    }
    if (type === "ats" && window.CareerResumeSuite) {
        window.CareerResumeSuite.renderATS(container);
        return;
    }
    if (type === "truth" && window.CareerResumeSuite) {
        window.CareerResumeSuite.renderTruth(container);
        return;
    }
    if (type === "simulation" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderSimulation(container);
        return;
    }
    if (type === "shortlist" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderShortlist(container);
        return;
    }
    if (type === "nextskill" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderNextSkill(container);
        return;
    }
    if (type === "dashboard" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderDashboard(container);
        return;
    }
    if (type === "aptitude" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderAptitude(container);
        return;
    }
    if (type === "companyPrep" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderCompanyPrep(container);
        return;
    }
    if (type === "tracker" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderTracker(container);
        return;
    }
    if (type === "assistant" && window.CareerCareerSuite) {
        window.CareerCareerSuite.renderAssistant(container);
        return;
    }
    if (type === "skills") {
        renderSkillGapWorkspace(container);
        return;
    }
    if (CX_TYPES.includes(type)) {
        renderCareerInsightWorkspace(type, container);
        return;
    }
    const info = featureInfo[type];


    if (!info) {
        container.innerHTML = `
            <div class="resume-feature">
                <div class="error-box">
                    <h3>Feature not found</h3>
                    <p>That tool is not available. Choose one from your workspace.</p>
                    <button type="button" class="btn btn-primary" onclick="goToResumeAnalyzer()">Open resume analysis</button>
                </div>
            </div>
        `;
        return;
    }

    const profile = getResumeProfile();

    if (!profile) {
        container.innerHTML = `
            <div class="resume-feature">
                <div class="resume-header">
                    <h1>${info.title}</h1>
                    <p>${info.subtitle}</p>
                </div>

                <div class="resume-upload-box">
                    <h2>Resume analysis required</h2>
                    <p>Upload and analyze your resume first to unlock this tool.</p>
                    <button class="btn btn-primary" type="button" onclick="goToResumeAnalyzer()">
                        Analyze my resume
                    </button>
                </div>
            </div>
        `;
        return;
    }

    const role = getTargetCareer(profile);

    const skills = Array.isArray(profile.currentSkills)
        ? profile.currentSkills
        : [];

    container.innerHTML = `
        <div class="resume-feature">
            <div class="resume-header">
                <div class="feature-card-head">
                    <span class="feature-icon-box" aria-hidden="true">${cbIcon(type, 24)}</span>
                    <div>
                        <h1>${info.title}</h1>
                        <p>${info.subtitle}</p>
                    </div>
                </div>
            </div>

            <div class="card">
                <div class="result-header-top">
                    <div>
                        <h2>Connected resume profile</h2>
                        <p>Using the resume saved from your last Resume analysis.</p>
                    </div>
                    <span class="chip chip-success">Saved</span>
                </div>

                <div class="profile-grid insight-note">
                    <div class="meta-tile">
                        <span>Degree</span>
                        <strong>${escapeHTML(profile.degree || "Not detected")}</strong>
                    </div>
                    <div class="meta-tile">
                        <span>Branch</span>
                        <strong>${escapeHTML(profile.branch || "Not detected")}</strong>
                    </div>
                    <div class="meta-tile">
                        <span>Target role</span>
                        <strong>${escapeHTML(role)}</strong>
                    </div>
                </div>

                <div class="insight-note">
                    <h3 class="insight-sub">Skills from your resume</h3>
                    <div class="skills-container">
                        ${skills.length
                            ? skills.map(skill => `<span class="skill-tag">${escapeHTML(formatSkill(skill))}</span>`).join("")
                            : `<p class="insight-muted">No skills detected.</p>`}
                    </div>
                </div>

                <div class="insight-actions">
                    <button class="btn btn-primary" type="button" onclick="runFeatureProcess('${type}')">
                        Run ${escapeHTML(info.title.toLowerCase())}
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="goToResumeAnalyzer()">
                        Change resume
                    </button>
                </div>
            </div>

            <div id="workspaceResult" class="resume-result"></div>
        </div>
    `;

    if (window.CareerBridgeNav) {
        window.CareerBridgeNav.onStateChange((evt) => {
            if (!container.isConnected) return;
            const resEl = document.getElementById("workspaceResult");
            if (!resEl) return;
            if (evt.subKey === "interview-step" && evt.subData && typeof runFeatureProcess._ivRestore === "function") {
                resEl.style.display = "block";
                runFeatureProcess._ivRestore(evt.subData);
                if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                    window.cbUpdateFeatureBreadcrumb([{ label: evt.subData.summary ? "Session Summary" : `Question ${(evt.subData.qIdx || 0) + 1}` }]);
                }
                return;
            }
            if (evt.subKey === "feature-report" && lastWorkspaceReportCache[type]) {
                if (type === "interview" && typeof runFeatureProcess._ivRestore === "function") {
                    resEl.style.display = "block";
                    runFeatureProcess._ivRestore({ qIdx: 0, summary: false });
                } else {
                    resEl.innerHTML = lastWorkspaceReportCache[type];
                    resEl.style.display = "block";
                }
                if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                    window.cbUpdateFeatureBreadcrumb([{ label: "Report" }]);
                }
            } else {
                resEl.style.display = "none";
                if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                    window.cbUpdateFeatureBreadcrumb([]);
                }
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        });
    }

}





// =====================================================

// GET TARGET CAREER

// =====================================================



function getTargetCareer(profile) {



    if (

        profile.targetCareer &&

        profile.targetCareer !== "Auto Recommend"

    ) {



        return profile.targetCareer;

    }





    if (

        Array.isArray(profile.careerMatches) &&

        profile.careerMatches.length

    ) {



        const first =

            profile.careerMatches[0];





        if (typeof first === "string") {

            return first;

        }





        if (typeof first === "object") {



            return (

                first.career ||

                first.title ||

                first.role ||

                "Software Developer"

            );

        }

    }





    return "Software Developer";

}





// =====================================================

// RUN CARD 2 - 6

// =====================================================



const lastWorkspaceReportCache = {};

async function runFeatureProcess(type, opts = {}) {
    const pushHistory = opts.pushHistory !== false;

    const profile = getResumeProfile();
    const result = document.getElementById("workspaceResult");

    if (!result) {
        console.error("workspaceResult not found.");
        return;
    }

    // -------------------------------------------------
    // PROFILE CHECK
    // -------------------------------------------------

    if (!profile) {
        result.innerHTML = `
            <div class="error-box">
                <h3>Resume required</h3>
                <p>Upload and analyze your resume before running this tool.</p>
                <button type="button" class="btn btn-primary" onclick="goToResumeAnalyzer()">Analyze my resume</button>
            </div>
        `;
        return;
    }

    // -------------------------------------------------
    // TARGET CAREER
    // -------------------------------------------------

    const role = getTargetCareer(profile);

    if (!role) {
        result.innerHTML = `
            <div class="error-box">
                <h3>Target role missing</h3>
                <p>Analyze your resume again and choose a target role.</p>
                <button type="button" class="btn btn-primary" onclick="goToResumeAnalyzer()">Select target role</button>
            </div>
        `;
        return;
    }

    // -------------------------------------------------
    // LOADING
    // -------------------------------------------------

    const info = featureInfo[type] || {};

    result.innerHTML = `
        <div class="analysis-loading" aria-live="polite">
            <h3>Building ${escapeHTML((info.title || "your results").toLowerCase())}</h3>
            <ul class="loading-steps">
                <li class="loading-step is-done">
                    <div class="loading-step-row">
                        ${cbIcon("check", 16, "loading-step-check")}
                        <span>Reading saved resume profile</span>
                    </div>
                </li>
                <li class="loading-step is-active">
                    <div class="loading-step-row">
                        <span class="spinner" aria-hidden="true"></span>
                        <span>Evaluating fit for ${escapeHTML(role)}</span>
                    </div>
                    <div class="loading-bar-track"><div class="loading-bar-indeterminate"></div></div>
                </li>
                <li class="loading-step">
                    <div class="loading-step-row">
                        <span>Preparing recommendations</span>
                    </div>
                </li>
            </ul>
            <p class="loading-note">Please wait a few seconds.</p>
            <div class="skeleton-grid" aria-hidden="true">
                <div class="skeleton-card"><div class="skeleton-line short"></div><div class="skeleton-line medium"></div><div class="skeleton-line"></div></div>
                <div class="skeleton-card"><div class="skeleton-line short"></div><div class="skeleton-line medium"></div><div class="skeleton-line"></div></div>
            </div>
        </div>
    `;

    // -------------------------------------------------
    // CALL THE CORRECT BACKEND API
    // -------------------------------------------------

    const apiMap = {
        jobs: "/api/match-jobs",
        skills: "/api/skill-gap",
        roadmap: "/api/personalized-roadmap",
        internships: "/api/match-internships",
        interview: "/api/interview-questions"
    };

    const endpoint = apiMap[type];

    if (!endpoint) {
        result.innerHTML = `
            <div class="error-box">
                <h3>Unknown feature</h3>
                <p>This tool is not available. Return to resume analysis to choose a valid tool.</p>
                <button type="button" class="btn btn-secondary" onclick="goToResumeAnalyzer()">Back to resume analysis</button>
            </div>
        `;
        return;
    }

    try {

        const response = await cbFetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                profile: profile,
                targetCareer: role
            })
        });

        const responseText = await response.text();
        let data = {};

        try {
            data = responseText ? JSON.parse(responseText) : {};
        } catch (parseError) {
            throw new Error(
                `Server returned invalid JSON (${response.status}).`
            );
        }

        console.log(`Career Bridge ${type} API response:`, data);

        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                `Career Bridge API request failed (${response.status}).`
            );
        }

        const apiData = data.data || {};

        // -------------------------------------------------
        // CARD 2 - SMART JOB MATCHING
        // -------------------------------------------------

        if (type === "jobs") {

            const matchPercentage =
                typeof apiData.matchPercentage === "number"
                    ? apiData.matchPercentage
                    : 0;

            const matchLevel =
                apiData.matchLevel ||
                (matchPercentage >= 75
                    ? "Strong Match"
                    : matchPercentage >= 50
                        ? "Good Match"
                        : "Needs Improvement");

            const jobRoles = Array.isArray(apiData.jobRoles)
                ? apiData.jobRoles
                : [];

            const matchedSkills = Array.isArray(apiData.matchedSkills)
                ? apiData.matchedSkills
                : [];

            const missingSkills = Array.isArray(apiData.missingSkills)
                ? apiData.missingSkills
                : [];

            const whyItMatches = Array.isArray(apiData.whyItMatches)
                ? apiData.whyItMatches
                : [];

            const improvementAreas = Array.isArray(apiData.improvementAreas)
                ? apiData.improvementAreas
                : missingSkills;

            const jobRolesHTML = jobRoles.length
                ? jobRoles.map(item => `
                    <li>${escapeHTML(
                        typeof item === "string"
                            ? item
                            : item.title || item.role || item.job || JSON.stringify(item)
                    )}</li>
                `).join("")
                : `<li>No specific job roles returned.</li>`;

            const matchedHTML = matchedSkills.length
                ? matchedSkills.map(skill => `
                    <span class="chip chip-success"><span class="sr-only">Matched: </span>${escapeHTML(formatSkill(skill))}</span>
                `).join("")
                : `<p class="insight-muted">No matching skills detected yet.</p>`;

            const missingHTML = missingSkills.length
                ? missingSkills.map(skill => `
                    <span class="chip chip-warning"><span class="sr-only">Missing: </span>${escapeHTML(formatSkill(skill))}</span>
                `).join("")
                : `<p class="insight-muted">You already cover the required skills listed.</p>`;

            const whyHTML = whyItMatches.length
                ? whyItMatches.map(item => `<li>${escapeHTML(String(item))}</li>`).join("")
                : `<li>Your resume was compared with the selected career requirements.</li>`;

            const improvementHTML = improvementAreas.length
                ? improvementAreas.map(item => `<li>${escapeHTML(String(item))}</li>`).join("")
                : `<li>No major improvement areas returned.</li>`;

            result.innerHTML = `
                <div class="resume-analysis-result">
                    <div class="result-header">
                        <div class="result-header-top">
                            <div>
                                <span class="result-label">Job match score</span>
                                <h2><span data-count-to="${matchPercentage}" data-count-suffix="%">${matchPercentage}%</span> match for ${escapeHTML(role)}</h2>
                                <p>${escapeHTML(matchLevel)}</p>
                            </div>
                            <span class="chip chip-success">Complete</span>
                        </div>
                        <div class="score-bar" role="progressbar" aria-valuenow="${matchPercentage}" aria-valuemin="0" aria-valuemax="100">
                            <span class="score-bar-fill" data-fill-width="${matchPercentage}" style="transform:scaleX(${(matchPercentage / 100).toFixed(4)})"></span>
                        </div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading">
                            <h3>Recommended job roles</h3>
                        </div>
                        <ul class="learning-list">${jobRolesHTML}</ul>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading">
                            <h3>Matched skills</h3>
                            <p>Skills from your resume that match this role.</p>
                        </div>
                        <div class="skills-container">${matchedHTML}</div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading">
                            <h3>Skills to learn</h3>
                            <p>Missing skills to prioritize next.</p>
                        </div>
                        <div class="skills-container">${missingHTML}</div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading">
                            <h3>Why this role fits</h3>
                        </div>
                        <ul class="learning-list">${whyHTML}</ul>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading">
                            <h3>Improvement areas</h3>
                        </div>
                        <ul class="learning-list">${improvementHTML}</ul>
                    </div>

                    <div class="career-advice-box">
                        <span class="result-label">Recommendation</span>
                        <h3>Next steps</h3>
                        <p>${escapeHTML(apiData.recommendation || "Follow the missing-skill list and build relevant projects.")}</p>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------
        // CARD 3 - SKILL GAP INTELLIGENCE
        // -------------------------------------------------

        else if (type === "skills") {

            const percentage =
                typeof apiData.matchPercentage === "number"
                    ? apiData.matchPercentage
                    : 0;

            const currentSkills = Array.isArray(apiData.currentSkills)
                ? apiData.currentSkills
                : (Array.isArray(profile.currentSkills) ? profile.currentSkills : []);

            const requiredSkills = Array.isArray(apiData.requiredSkills)
                ? apiData.requiredSkills
                : [];

            const matchedSkills = Array.isArray(apiData.matchedSkills)
                ? apiData.matchedSkills
                : [];

            const missingSkills = Array.isArray(apiData.missingSkills)
                ? apiData.missingSkills
                : [];

            const prioritySkills = Array.isArray(apiData.prioritySkills)
                ? apiData.prioritySkills
                : missingSkills.slice(0, 5);

            const currentHTML = currentSkills.length
                ? currentSkills.map(skill => `<span class="skill-tag">${escapeHTML(formatSkill(skill))}</span>`).join("")
                : `<p class="insight-muted">No skills detected.</p>`;

            const matchedHTML = matchedSkills.length
                ? matchedSkills.map(skill => `<span class="chip chip-success"><span class="sr-only">Matched: </span>${escapeHTML(formatSkill(skill))}</span>`).join("")
                : `<p class="insight-muted">No matching skills yet.</p>`;

            const requiredHTML = requiredSkills.length
                ? requiredSkills.map(skill => `<span class="skill-tag">${escapeHTML(formatSkill(skill))}</span>`).join("")
                : `<p class="insight-muted">Required skills were not returned.</p>`;

            const missingHTML = missingSkills.length
                ? missingSkills.map(skill => `<span class="chip chip-warning"><span class="sr-only">Gap: </span>${escapeHTML(formatSkill(skill))}</span>`).join("")
                : `<p class="insight-muted">No major skill gap detected.</p>`;

            const priorityHTML = prioritySkills.length
                ? prioritySkills.map(skill => `<li>${escapeHTML(formatSkill(skill))}</li>`).join("")
                : `<li>No priority skill gaps.</li>`;

            result.innerHTML = `
                <div class="resume-analysis-result">
                    <div class="result-header">
                        <div class="result-header-top">
                            <div>
                                <span class="result-label">Skill gap report</span>
                                <h2><span data-count-to="${percentage}" data-count-suffix="%">${percentage}%</span> ready for ${escapeHTML(role)}</h2>
                                <p>Calculated from your analyzed resume against role requirements.</p>
                            </div>
                            <span class="chip chip-success">Complete</span>
                        </div>
                        <div class="score-bar" role="progressbar" aria-valuenow="${percentage}" aria-valuemin="0" aria-valuemax="100">
                            <span class="score-bar-fill" data-fill-width="${percentage}" style="transform:scaleX(${(percentage / 100).toFixed(4)})"></span>
                        </div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Current skills</h3></div>
                        <div class="skills-container">${currentHTML}</div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Matched skills</h3></div>
                        <div class="skills-container">${matchedHTML}</div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Skills required</h3></div>
                        <div class="skills-container">${requiredHTML}</div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Skills to learn</h3></div>
                        <div class="skills-container">${missingHTML}</div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Priority skills</h3></div>
                        <ol class="learning-list">${priorityHTML}</ol>
                    </div>

                    <div class="career-advice-box">
                        <span class="result-label">Recommendation</span>
                        <h3>Next steps</h3>
                        <p>${escapeHTML(apiData.recommendation || "Start with the priority skills and build projects while learning them.")}</p>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------
        // CARD 4 - PERSONALIZED ROADMAP
        // -------------------------------------------------

        else if (type === "roadmap") {

            const steps = Array.isArray(apiData.steps)
                ? apiData.steps
                : [];

            const roadmapHTML = steps.length
                ? steps.map((step, index) => `
                    <li>
                        <strong>Step ${index + 1}:</strong>
                        ${escapeHTML(
                            typeof step === "string"
                                ? step
                                : step.title || step.step || step.description || JSON.stringify(step)
                        )}
                    </li>
                `).join("")
                : `<li>No roadmap steps were returned.</li>`;

            result.innerHTML = `
                <div class="resume-analysis-result">
                    <div class="result-header">
                        <div class="result-header-top">
                            <div>
                                <span class="result-label">Learning roadmap</span>
                                <h2>${escapeHTML(role)} roadmap</h2>
                                <p>${escapeHTML(apiData.overallGoal || "A learning roadmap based on your resume and skill gap.")}</p>
                            </div>
                            <span class="chip chip-success">Complete</span>
                        </div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Current level</h3></div>
                        <p>${escapeHTML(apiData.currentLevel || "Based on your current resume skills")}</p>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Step-by-step learning plan</h3></div>
                        <ol class="learning-list">${roadmapHTML}</ol>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Capstone project</h3></div>
                        <p>${escapeHTML(apiData.finalProject || "Build a complete project related to your target career.")}</p>
                    </div>

                    <div class="career-advice-box">
                        <span class="result-label">Career advice</span>
                        <h3>Next steps</h3>
                        <p>${escapeHTML(apiData.careerAdvice || "Follow the roadmap step by step and build projects for your portfolio.")}</p>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------
        // CARD 5 - INTERNSHIP MATCHER
        // -------------------------------------------------

        else if (type === "internships") {

            const readiness =
                typeof apiData.readinessPercentage === "number"
                    ? apiData.readinessPercentage
                    : 0;

            const suitableInternships = Array.isArray(apiData.suitableInternships)
                ? apiData.suitableInternships
                : [];

            const internshipTypes = Array.isArray(apiData.recommendedInternshipTypes)
                ? apiData.recommendedInternshipTypes
                : [];

            const requiredSkills = Array.isArray(apiData.requiredSkills)
                ? apiData.requiredSkills
                : [];

            const missingSkills = Array.isArray(apiData.missingSkills)
                ? apiData.missingSkills
                : [];

            const suitableHTML = suitableInternships.length
                ? suitableInternships.map(item => `<li>${escapeHTML(String(item))}</li>`).join("")
                : `<li>No specific internship roles returned.</li>`;

            const typeHTML = internshipTypes.length
                ? internshipTypes.map(item => `<li>${escapeHTML(String(item))}</li>`).join("")
                : `<li>No internship types returned.</li>`;

            const requiredHTML = requiredSkills.length
                ? requiredSkills.map(skill => `<span class="skill-tag">${escapeHTML(formatSkill(skill))}</span>`).join("")
                : `<p class="insight-muted">No required skill list returned.</p>`;

            const missingHTML = missingSkills.length
                ? missingSkills.map(skill => `<span class="chip chip-warning"><span class="sr-only">Missing: </span>${escapeHTML(formatSkill(skill))}</span>`).join("")
                : `<p class="insight-muted">Your profile is well aligned with this internship path.</p>`;

            result.innerHTML = `
                <div class="resume-analysis-result">
                    <div class="result-header">
                        <div class="result-header-top">
                            <div>
                                <span class="result-label">Internship finder</span>
                                <h2><span data-count-to="${readiness}" data-count-suffix="%">${readiness}%</span> internship ready for ${escapeHTML(role)}</h2>
                                <p>${escapeHTML(apiData.readinessLevel || "Estimated internship readiness based on your resume.")}</p>
                            </div>
                            <span class="chip chip-success">Complete</span>
                        </div>
                        <div class="score-bar" role="progressbar" aria-valuenow="${readiness}" aria-valuemin="0" aria-valuemax="100">
                            <span class="score-bar-fill" data-fill-width="${readiness}" style="transform:scaleX(${(readiness / 100).toFixed(4)})"></span>
                        </div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Suitable internship roles</h3></div>
                        <ul class="learning-list">${suitableHTML}</ul>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Recommended internship types</h3></div>
                        <ul class="learning-list">${typeHTML}</ul>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Required skills</h3></div>
                        <div class="skills-container">${requiredHTML}</div>
                    </div>

                    <div class="analysis-section">
                        <div class="section-heading"><h3>Improve before applying</h3></div>
                        <div class="skills-container">${missingHTML}</div>
                    </div>

                    <div class="career-advice-box">
                        <span class="result-label">Recommendation</span>
                        <h3>Next steps</h3>
                        <p>${escapeHTML(apiData.recommendation || "Improve the missing skills before applying to competitive internships.")}</p>
                    </div>
                </div>
            `;
        }

        // -------------------------------------------------
        // CARD 6 - AI INTERVIEW COACH
        // -------------------------------------------------

        else if (type === "interview") {
            const categories = Array.isArray(apiData.categories) ? apiData.categories : [];
            const modeParam = (new URLSearchParams(window.location.search).get("mode") || "").toLowerCase();

            // Flatten questions with category metadata
            let flatQuestions = [];
            categories.forEach((cat) => {
                const catTitle = cat.category || cat.title || cat.topic || "Interview";
                const qs = Array.isArray(cat.questions) ? cat.questions : [];
                qs.forEach((q) => {
                    const obj = typeof q === "string" ? { question: q } : q;
                    flatQuestions.push({
                        category: catTitle,
                        question: obj.question || "Tell me about a challenging project you built.",
                        difficulty: obj.difficulty || "",
                        topic: obj.topic || "",
                        checks: obj.whatInterviewerChecks || "",
                        tip: obj.preparationTip || ""
                    });
                });
            });

            if (modeParam === "hr") {
                const hrFiltered = flatQuestions.filter((q) => /hr|behavior|behaviour|soft|team|culture|situation/i.test(q.category + " " + q.topic));
                if (hrFiltered.length) flatQuestions = hrFiltered;
            } else if (modeParam === "technical") {
                const techFiltered = flatQuestions.filter((q) => !/hr|behavior|behaviour/i.test(q.category));
                if (techFiltered.length) flatQuestions = techFiltered;
            }

            if (!flatQuestions.length) {
                flatQuestions = [{ category: "General", question: "Tell me about a technical project you are proud of and your role in it.", difficulty: "Medium", topic: "Projects", checks: "Ownership, architecture, trade-offs", tip: "Use concise STAR structure with measurable outcomes." }];
            }

            const readiness = typeof apiData.interviewReadiness === "number" ? apiData.interviewReadiness : 0;
            const sessionEvaluations = {};
            const draftAnswers = {};
            let qIdx = 0;
            let ivInSummary = false;

            let fullBankHTML = categories.map((category) => {
                const title = category.category || category.title || category.topic || "Interview Questions";
                const questions = Array.isArray(category.questions) ? category.questions : [];
                const questionsHTML = questions.length
                    ? questions.map((q) => typeof q === "string"
                        ? `<li>${escapeHTML(q)}</li>`
                        : `<li><strong>${escapeHTML(q.question || "Interview Question")}</strong>${q.difficulty ? `<br><small>Difficulty: ${escapeHTML(q.difficulty)}</small>` : ""}${q.whatInterviewerChecks ? `<br><small>Checks: ${escapeHTML(q.whatInterviewerChecks)}</small>` : ""}</li>`
                    ).join("")
                    : `<li>No questions returned for this category.</li>`;
                return `<div class="insight-note"><h4>${escapeHTML(title)}</h4><ol class="learning-list">${questionsHTML}</ol></div>`;
            }).join("");

            result.innerHTML = `
                <div class="resume-analysis-result">
                    <div class="result-header">
                        <div class="result-header-top">
                            <div>
                                <span class="result-label">AI Interview Coach${modeParam ? ` (${escapeHTML(modeParam.toUpperCase())})` : ""}</span>
                                <h2>${escapeHTML(role)} — Practice Session</h2>
                                <p>Answer one question at a time for focused feedback, then review your session summary.</p>
                            </div>
                            <span class="chip chip-success" id="ivProgressChip">Question 1 of ${flatQuestions.length}</span>
                        </div>
                        <div class="score-bar" role="progressbar" aria-valuenow="${readiness}" aria-valuemin="0" aria-valuemax="100">
                            <span class="score-bar-fill" data-fill-width="${readiness}" style="transform:scaleX(${(readiness / 100).toFixed(4)})"></span>
                        </div>
                    </div>

                    <div class="analysis-section" id="ivSessionCard"></div>

                    <div id="ivSessionSummary" style="display:none;"></div>

                    <details class="analysis-section">
                        <summary style="cursor:pointer;font-weight:600;">View Full Question Bank (${flatQuestions.length} questions)</summary>
                        <div class="insight-note">${fullBankHTML}</div>
                    </details>
                </div>
            `;

            const sessionCard = document.getElementById("ivSessionCard");
            const summaryEl = document.getElementById("ivSessionSummary");
            const progressChip = document.getElementById("ivProgressChip");

            function renderQuestionStep() {
                ivInSummary = false;
                if (summaryEl) summaryEl.style.display = "none";
                const item = flatQuestions[qIdx];
                const saved = sessionEvaluations[qIdx];
                const draftText = saved?.answer !== undefined ? saved.answer : (draftAnswers[qIdx] || "");
                if (progressChip) progressChip.textContent = `Question ${qIdx + 1} of ${flatQuestions.length}`;
                sessionCard.innerHTML = `
                    <div class="sg-detail-card-head">
                        <span class="chip">${escapeHTML(item.category)}${item.difficulty ? ` · ${escapeHTML(item.difficulty)}` : ""}</span>
                        <span class="insight-muted">${Object.keys(sessionEvaluations).length} answered</span>
                    </div>
                    <h3 style="margin:12px 0 8px;">${escapeHTML(item.question)}</h3>
                    ${item.checks ? `<p class="insight-muted"><strong>Focus:</strong> ${escapeHTML(item.checks)}</p>` : ""}
                    <div class="form-field insight-note">
                        <label for="ivAnswerBox">Your spoken or written response</label>
                        <textarea id="ivAnswerBox" class="textarea" rows="4" placeholder="Use clear technical details and STAR structure...">${escapeHTML(draftText)}</textarea>
                    </div>
                    <div class="workspace-submit-row">
                        <button type="button" id="ivPrevBtn" class="btn btn-secondary btn-sm" ${qIdx === 0 ? "disabled" : ""}>Previous</button>
                        <button type="button" id="ivEvalBtn" class="btn btn-primary btn-sm">Evaluate Answer</button>
                        ${qIdx < flatQuestions.length - 1
                            ? `<button type="button" id="ivNextBtn" class="btn btn-secondary btn-sm">Next Question →</button>`
                            : `<button type="button" id="ivFinishBtn" class="btn btn-primary btn-sm">Finish &amp; View Summary</button>`}
                    </div>
                    <div id="ivEvalOut" class="insight-note">
                        ${saved?.ev ? `
                            <div class="sg-detail-card">
                                <div class="sg-detail-card-head">
                                    <strong>Clarity: ${escapeHTML(saved.ev.clarity)}</strong>
                                    <span class="chip ${saved.ev.score >= 75 ? "chip-success" : "chip-warning"}">${saved.ev.score}/100</span>
                                </div>
                                <p><strong>Strengths:</strong> ${escapeHTML((saved.ev.strengths || []).join("; "))}</p>
                                <p><strong>Improvements:</strong> ${escapeHTML((saved.ev.improvements || []).join("; "))}</p>
                                ${saved.ev.sampleStrongOutline ? `<p class="insight-muted"><strong>Strong answer outline:</strong> ${escapeHTML(saved.ev.sampleStrongOutline)}</p>` : ""}
                            </div>
                        ` : ""}
                    </div>
                `;

                const prevBtn = document.getElementById("ivPrevBtn");
                const nextBtn = document.getElementById("ivNextBtn");
                const finishBtn = document.getElementById("ivFinishBtn");
                const ivBtn = document.getElementById("ivEvalBtn");
                const answerBox = document.getElementById("ivAnswerBox");

                if (answerBox) {
                    answerBox.addEventListener("input", () => {
                        draftAnswers[qIdx] = answerBox.value;
                    });
                }

                if (prevBtn) prevBtn.addEventListener("click", () => {
                    if (qIdx > 0) {
                        qIdx--;
                        if (window.CareerBridgeNav) {
                            window.CareerBridgeNav.pushSubState("interview-step", { type: "interview", qIdx, summary: false }, buildCurrentFeatureUrl({ view: "report", q: qIdx + 1 }), `Question ${qIdx + 1}`);
                        }
                        renderQuestionStep();
                    }
                });
                if (nextBtn) nextBtn.addEventListener("click", () => {
                    if (qIdx < flatQuestions.length - 1) {
                        qIdx++;
                        if (window.CareerBridgeNav) {
                            window.CareerBridgeNav.pushSubState("interview-step", { type: "interview", qIdx, summary: false }, buildCurrentFeatureUrl({ view: "report", q: qIdx + 1 }), `Question ${qIdx + 1}`);
                        }
                        renderQuestionStep();
                    }
                });
                if (finishBtn) {
                    finishBtn.addEventListener("click", () => {
                        ivInSummary = true;
                        const evalList = Object.values(sessionEvaluations);
                        const avgScore = evalList.length
                            ? Math.round(evalList.reduce((sum, x) => sum + (Number(x.ev?.score) || 0), 0) / evalList.length)
                            : readiness;
                        summaryEl.style.display = "block";
                        summaryEl.innerHTML = `
                            <div class="analysis-section">
                                <div class="result-header-top">
                                    <div>
                                        <span class="result-label">Session Performance Summary</span>
                                        <h3>${evalList.length} of ${flatQuestions.length} question(s) evaluated</h3>
                                    </div>
                                    <span class="chip ${avgScore >= 70 ? "chip-success" : "chip-warning"}">Score: ${avgScore}/100</span>
                                </div>
                                <p>${escapeHTML(apiData.finalAdvice || "Review evaluated responses above, refine STAR metrics, and retry weak areas.")}</p>
                            </div>
                        `;
                        if (window.CareerBridgeNav) {
                            window.CareerBridgeNav.pushSubState("interview-step", { type: "interview", qIdx, summary: true }, buildCurrentFeatureUrl({ view: "summary" }), "Session Summary");
                        }
                        summaryEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    });
                }

                if (ivBtn) {
                    ivBtn.addEventListener("click", async () => {
                        const aText = document.getElementById("ivAnswerBox")?.value.trim() || "";
                        const out = document.getElementById("ivEvalOut");
                        if (!aText) {
                            out.innerHTML = `<div class="error-box"><p>Write an answer before requesting evaluation.</p></div>`;
                            return;
                        }
                        ivBtn.disabled = true;
                        out.innerHTML = `<p class="loading-note">Evaluating your answer...</p>`;
                        try {
                            const r = await cbFetch("/api/interview/evaluate", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ question: item.question, answer: aText, role, category: item.category })
                            });
                            const j = await r.json();
                            if (!r.ok || !j.success) throw new Error(j.message || "Evaluation failed.");
                            sessionEvaluations[qIdx] = { answer: aText, ev: j.data };
                            renderQuestionStep();
                        } catch (err) {
                            out.innerHTML = `<div class="error-box"><p>${escapeHTML(err.message)}</p></div>`;
                            ivBtn.disabled = false;
                        }
                    });
                }
            }

            renderQuestionStep();
            runFeatureProcess._ivRestore = function (sd) {
                if (!sd) return;
                if (sd.summary) {
                    finishBtn?.click();
                } else if (typeof sd.qIdx === "number") {
                    qIdx = Math.max(0, Math.min(flatQuestions.length - 1, sd.qIdx));
                    renderQuestionStep();
                }
            };
        }

        result.style.display = "block";
        lastWorkspaceReportCache[type] = result.innerHTML;
        if (pushHistory && window.CareerBridgeNav) {
            window.CareerBridgeNav.pushSubState(
                "feature-report",
                { type, view: "report" },
                buildCurrentFeatureUrl({ view: "report" }),
                (info.title || "Report")
            );
            if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                window.cbUpdateFeatureBreadcrumb([{ label: "Report" }]);
            }
        }

        result.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {

        console.error(`Career Bridge ${type} error:`, error);

        result.innerHTML = `
            <div class="error-box">
                <h3>Unable to load ${escapeHTML((info.title || "results").toLowerCase())}</h3>
                <p>${escapeHTML(error.message || "Something went wrong while building your results. Please try again.")}</p>
                <button type="button" class="btn btn-primary" onclick="runFeatureProcess('${type}')">Try again</button>
            </div>
        `;
    }
}


// =====================================================

// GO TO RESUME ANALYZER

// =====================================================



function goToResumeAnalyzer() {
    window.location.href = "feature.html?feature=resume&cat=resume-profile";
}





// =====================================================

// ANALYZE ANOTHER RESUME

// =====================================================



function scrollToResumeUpload() {



    const uploadSection =

        document.getElementById(

            "resumeFeature"

        );





    if (uploadSection) {



        uploadSection.scrollIntoView({

            behavior: "smooth"

        });

    }

}





// =====================================================

// FORMAT SKILL

// =====================================================



function formatSkill(skill) {



    if (

        typeof skill === "object" &&

        skill !== null

    ) {



        return (



            skill.name ||



            skill.skill ||



            skill.title ||



            JSON.stringify(skill)

        );

    }





    return String(skill);

}





// =====================================================
// FORMAT OBJECT
// =====================================================

function formatObject(value) {

    if (
        typeof value === "object" &&
        value !== null
    ) {

        // Education details - display without JSON curly braces
        if (
            value.degree ||
            value.branch ||
            value.institution ||
            value.duration ||
            value.score
        ) {

            return [
                value.degree
                    ? `Degree: ${value.degree}`
                    : "",

                value.branch
                    ? `Branch: ${value.branch}`
                    : "",

                value.institution
                    ? `Institution: ${value.institution}`
                    : "",

                value.duration
                    ? `Duration: ${value.duration}`
                    : "",

                value.score
                    ? `Score: ${value.score}`
                    : ""
            ]
                .filter(Boolean)
                .join(" • ");
        }

        return (
            value.name ||
            value.title ||
            value.description ||
            value.role ||
            Object.values(value)
                .filter(Boolean)
                .join(" • ")
        );
    }

    return String(value);
}





// =====================================================

// ESCAPE HTML

// =====================================================



function escapeHTML(value) {



    return String(value)



        .replace(/&/g, "&amp;")



        .replace(/</g, "&lt;")



        .replace(/>/g, "&gt;")



        .replace(/"/g, "&quot;")



        .replace(/'/g, "&#039;");

}

function renderResumeBuilder(container) {
    const profile = getResumeProfile() || {};
    let savedUser = {};
    try {
        savedUser = JSON.parse(localStorage.getItem("careerBridgeCurrentUser") || "{}");
    } catch (e) {
        savedUser = {};
    }

    const defaultName = savedUser.name || "";
    const defaultEmail = savedUser.email || "";

    const skills = Array.isArray(profile.currentSkills)
        ? profile.currentSkills.join(", ")
        : "";

    const projects = Array.isArray(profile.projects)
        ? profile.projects.map(p =>
            typeof p === "string" ? p : formatObject(p)
        ).join("\n")
        : "";

    const education = Array.isArray(profile.education)
        ? profile.education.map(e =>
            typeof e === "string" ? e : formatObject(e)
        ).join("\n")
        : "";

    const certifications = Array.isArray(profile.certifications)
        ? profile.certifications.map(c =>
            typeof c === "string" ? c : formatObject(c)
        ).join("\n")
        : "";

    const liveUpdateAttr = 'oninput="if (document.getElementById(\'rbName\').value.trim()) previewResumeBuilder()"';

    container.innerHTML = `
        <div class="resume-feature">
            <div class="resume-header">
                <div class="feature-card-head">
                    <span class="feature-icon-box" aria-hidden="true">${cbIcon("resumeBuilder", 24)}</span>
                    <div>
                        <h1>Resume builder</h1>
                        <p>Enter your details on the left and preview your print-ready resume on the right.</p>
                    </div>
                </div>
            </div>

            <div class="split-layout">
                <div class="analysis-section split-pane">
                    <div class="cb-topic-bar" id="rbStepTabs" role="tablist" aria-label="Resume builder sections">
                        <button type="button" class="cb-topic-pill active" data-rb-step="0">1. Personal</button>
                        <button type="button" class="cb-topic-pill" data-rb-step="1">2. Education</button>
                        <button type="button" class="cb-topic-pill" data-rb-step="2">3. Skills</button>
                        <button type="button" class="cb-topic-pill" data-rb-step="3">4. Projects</button>
                        <button type="button" class="cb-topic-pill" data-rb-step="4">5. Certifications</button>
                    </div>
                    <div class="auth-form insight-note">
                        <div class="rb-step-panel" data-rb-panel="0">
                            <div class="form-field">
                                <label for="rbName">Full name</label>
                                <input id="rbName" class="input" value="${escapeHTML(defaultName)}" placeholder="Enter your full name" ${liveUpdateAttr}>
                            </div>

                            <div class="form-field">
                                <label for="rbEmail">Email</label>
                                <input id="rbEmail" class="input" type="email" value="${escapeHTML(defaultEmail)}" placeholder="you@example.com" ${liveUpdateAttr}>
                            </div>

                            <div class="form-field">
                                <label for="rbPhone">Phone</label>
                                <input id="rbPhone" class="input" placeholder="Phone number" ${liveUpdateAttr}>
                            </div>

                            <div class="form-field">
                                <label for="rbObjective">Career objective</label>
                                <textarea id="rbObjective" class="textarea" rows="3" placeholder="Write a short career objective" ${liveUpdateAttr}></textarea>
                            </div>
                        </div>

                        <div class="rb-step-panel" data-rb-panel="1" style="display:none;">
                            <div class="form-field">
                                <label for="rbEducation">Education</label>
                                <textarea id="rbEducation" class="textarea" rows="5" placeholder="Enter your degree, college, branch, and year" ${liveUpdateAttr}>${escapeHTML(education)}</textarea>
                            </div>
                        </div>

                        <div class="rb-step-panel" data-rb-panel="2" style="display:none;">
                            <div class="form-field">
                                <label for="rbSkills">Skills</label>
                                <textarea id="rbSkills" class="textarea" rows="5" placeholder="Enter your skills, separated by commas" ${liveUpdateAttr}>${escapeHTML(skills)}</textarea>
                            </div>
                        </div>

                        <div class="rb-step-panel" data-rb-panel="3" style="display:none;">
                            <div class="form-field">
                                <label for="rbProjects">Projects</label>
                                <textarea id="rbProjects" class="textarea" rows="6" placeholder="Enter your project titles and descriptions" ${liveUpdateAttr}>${escapeHTML(projects)}</textarea>
                            </div>
                        </div>

                        <div class="rb-step-panel" data-rb-panel="4" style="display:none;">
                            <div class="form-field">
                                <label for="rbCertifications">Certifications</label>
                                <textarea id="rbCertifications" class="textarea" rows="5" placeholder="Your certifications" ${liveUpdateAttr}>${escapeHTML(certifications)}</textarea>
                            </div>
                        </div>

                        <p id="rbError" class="field-error" role="alert"></p>

                        <div class="workspace-submit-row mobile-sticky-bar">
                            <button class="btn btn-secondary btn-sm" type="button" id="rbPrevStep">← Previous</button>
                            <button class="btn btn-secondary btn-sm" type="button" id="rbNextStep">Next Section →</button>
                            <button class="btn btn-primary" type="button" onclick="previewResumeBuilder()">
                                Update preview
                            </button>
                            <button class="btn btn-secondary" type="button" onclick="printResumeBuilder()">
                                ${cbIcon("printer", 16)}
                                Print or save PDF
                            </button>
                        </div>
                    </div>
                </div>

                <div class="split-pane">
                    <div id="resumeBuilderPreview">
                        <div class="card">
                            <h3>Live preview</h3>
                            <p class="insight-muted">Enter your name and details on the left, then select "Update preview" to format your resume for printing.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const initialStepParam = Number(new URLSearchParams(window.location.search).get("step"));
    let rbActiveStep = Number.isInteger(initialStepParam) && initialStepParam >= 0 && initialStepParam <= 4 ? initialStepParam : 0;
    const rbTabs = container.querySelectorAll("[data-rb-step]");
    const rbPanels = container.querySelectorAll("[data-rb-panel]");
    const rbPrev = container.querySelector("#rbPrevStep");
    const rbNext = container.querySelector("#rbNextStep");
    const rbStepTitles = ["Personal", "Education", "Skills", "Projects", "Certifications"];

    function showRbStep(idx, stepOpts = {}) {
        const clamped = Math.max(0, Math.min(4, idx));
        const changed = clamped !== rbActiveStep;
        rbActiveStep = clamped;
        rbTabs.forEach((t, i) => t.classList.toggle("active", i === rbActiveStep));
        rbPanels.forEach((p, i) => { p.style.display = i === rbActiveStep ? "block" : "none"; });
        if (rbPrev) rbPrev.disabled = rbActiveStep === 0;
        if (rbNext) rbNext.disabled = rbActiveStep === 4;
        if (stepOpts.pushHistory && changed && window.CareerBridgeNav) {
            window.CareerBridgeNav.pushSubState(
                "rb-step",
                { step: rbActiveStep },
                buildCurrentFeatureUrl({ step: rbActiveStep === 0 ? null : rbActiveStep }),
                rbStepTitles[rbActiveStep] || "Resume Builder"
            );
        }
        if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
            window.cbUpdateFeatureBreadcrumb(rbActiveStep > 0 ? [{ label: rbStepTitles[rbActiveStep] }] : []);
        }
    }

    rbTabs.forEach((btn) => btn.addEventListener("click", () => showRbStep(Number(btn.getAttribute("data-rb-step")), { pushHistory: true })));
    if (rbPrev) rbPrev.addEventListener("click", () => showRbStep(rbActiveStep - 1, { pushHistory: true }));
    if (rbNext) rbNext.addEventListener("click", () => showRbStep(rbActiveStep + 1, { pushHistory: true }));
    if (window.CareerBridgeNav) {
        window.CareerBridgeNav.onStateChange((evt) => {
            if (!container.isConnected) return;
            if (evt.subKey === "rb-step" && evt.subData && typeof evt.subData.step === "number") {
                showRbStep(evt.subData.step, { pushHistory: false });
            } else {
                showRbStep(0, { pushHistory: false });
            }
        });
    }
    showRbStep(rbActiveStep, { pushHistory: false });

    if (defaultName.trim()) {
        previewResumeBuilder();
    }
}

function previewResumeBuilder() {
    const getValue = id =>
        document.getElementById(id)?.value.trim() || "";

    const name = getValue("rbName");
    const email = getValue("rbEmail");
    const phone = getValue("rbPhone");
    const objective = getValue("rbObjective");
    const education = getValue("rbEducation");
    const skills = getValue("rbSkills");
    const projects = getValue("rbProjects");
    const certifications = getValue("rbCertifications");
    const rbError = document.getElementById("rbError");

    if (!name) {
        if (rbError) rbError.textContent = "Please enter your full name to generate a preview.";
        else alert("Please enter your full name.");
        return;
    }
    if (rbError) rbError.textContent = "";

    const section = (title, value) => value ? `
        <section class="resume-preview-section">
            <h3>${title}</h3>
            <p>${escapeHTML(value)}</p>
        </section>
    ` : "";

    const preview = document.getElementById("resumeBuilderPreview");

    preview.innerHTML = `
        <div id="printableResume" class="resume-preview-sheet">
            <h1>${escapeHTML(name)}</h1>
            <p>${escapeHTML(email)}${phone ? " | " + escapeHTML(phone) : ""}</p>
            ${section("Career objective", objective)}
            ${section("Education", education)}
            ${section("Technical skills", skills)}
            ${section("Projects", projects)}
            ${section("Certifications", certifications)}
        </div>
        <div class="workspace-submit-row">
            <button class="btn btn-primary" type="button" onclick="printResumeBuilder()">
                ${cbIcon("printer", 16)}
                Print or save PDF
            </button>
        </div>
    `;
}

function printResumeBuilder() {
    const resume = document.getElementById("printableResume");

    if (!resume) {
        alert("Please preview your resume first.");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Allow pop-ups in your browser to print the resume.");
        return;
    }

    printWindow.document.write(`
        <!doctype html>
        <html>
        <head>
            <title>My Resume</title>
            <meta charset="UTF-8">
            <style>
                body {
                    font-family: Arial, sans-serif;
                    max-width: 800px;
                    margin: 30px auto;
                    line-height: 1.5;
                    color: #222;
                }
                @media print {
                    body { margin: 0; }
                }
            </style>
        </head>
        <body>${resume.outerHTML}</body>
        </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
}

function renderCodingPractice(container) {
    const questions = [
        {
            title: "Reverse a String",
            difficulty: "Easy",
            topic: "Strings",
            prompt: "Write a program to reverse a string.",
            example: 'Input: "hello"\\nOutput: "olleh"',
            answer: "Convert the string to an array, reverse it, and join it back."
        },
        {
            title: "Find the Largest Element",
            difficulty: "Easy",
            topic: "Arrays",
            prompt: "Find the largest number in an array.",
            example: "Input: [4, 9, 2, 7]\\nOutput: 9",
            answer: "Keep a variable for the maximum and update it while traversing the array."
        },
        {
            title: "Two Sum",
            difficulty: "Easy",
            topic: "Hashing",
            prompt: "Find two array elements whose sum equals a target.",
            example: "Input: [2, 7, 11, 15], target = 9\\nOutput: [0, 1]",
            answer: "Use a hash map to store previously seen values and check each value's complement."
        },
        {
            title: "Check Palindrome",
            difficulty: "Easy",
            topic: "Strings",
            prompt: "Check whether a string reads the same forward and backward.",
            example: 'Input: "madam"\\nOutput: true',
            answer: "Compare the string with its reversed version, applying the required case rules."
        },
        {
            title: "Binary Search",
            difficulty: "Medium",
            topic: "Searching",
            prompt: "Find a target in a sorted array using binary search.",
            example: "Input: [1, 3, 5, 7, 9], target = 7\\nOutput: 3",
            answer: "Repeatedly check the middle element and discard half of the search interval."
        }
    ];

    container.innerHTML = `
        <div class="resume-feature">
            <div class="resume-header">
                <div class="feature-card-head">
                    <span class="feature-icon-box" aria-hidden="true">${cbIcon("practice", 24)}</span>
                    <div>
                        <h1>Coding practice</h1>
                        <p>Practice technical questions and review problem-solving hints.</p>
                    </div>
                </div>
            </div>

            <div class="split-layout">
                <div class="analysis-section split-pane">
                    <div class="form-field">
                        <label for="practiceQuestion">Choose a question</label>
                        <select id="practiceQuestion" class="select" onchange="showCodingQuestion()">
                            ${questions.map((q, i) => `
                                <option value="${i}">
                                    ${i + 1}. ${q.title} (${q.difficulty})
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div id="codingQuestionDetails" class="insight-note"></div>
                </div>

                <div class="analysis-section split-pane">
                    <div class="form-field">
                        <label for="codingAnswer">Your approach or code</label>
                        <textarea id="codingAnswer" class="code-editor" rows="10"
                            placeholder="Write your solution or outline your approach..."></textarea>
                    </div>

                    <div class="workspace-submit-row">
                        <button class="btn btn-primary" type="button" onclick="checkCodingAnswer()">
                            Show hint
                        </button>
                    </div>

                    <div id="codingFeedback" class="insight-note"></div>
                </div>
            </div>
        </div>
    `;

    window.careerBridgeCodingQuestions = questions;
    showCodingQuestion();
}

function showCodingQuestion() {
    const questions = window.careerBridgeCodingQuestions || [];
    const select = document.getElementById("practiceQuestion");
    const details = document.getElementById("codingQuestionDetails");

    if (!select || !details || !questions.length) return;

    const q = questions[Number(select.value)];

    details.innerHTML = `
        <div class="insight-reason-top">
            <h2>${escapeHTML(q.title)}</h2>
            <span class="chip">${escapeHTML(q.difficulty)} · ${escapeHTML(q.topic)}</span>
        </div>
        <p class="insight-note">${escapeHTML(q.prompt)}</p>
        <pre class="code-pre insight-note">${escapeHTML(q.example)}</pre>
    `;

    const feedback = document.getElementById("codingFeedback");
    if (feedback) feedback.innerHTML = "";
}

function checkCodingAnswer() {
    const questions = window.careerBridgeCodingQuestions || [];
    const select = document.getElementById("practiceQuestion");
    const feedback = document.getElementById("codingFeedback");

    if (!select || !feedback || !questions.length) return;

    const q = questions[Number(select.value)];

    feedback.innerHTML = `
        <div class="alert alert-info">
            <div>
                <h3>Hint and explanation</h3>
                <p>${escapeHTML(q.answer)}</p>
                <p class="insight-muted"><strong>Practice tip:</strong> Try implementing the solution in C, C++, Java, or Python and test edge cases.</p>
            </div>
        </div>
    `;
}
// =====================================================
// CAREER INSIGHT WORKSPACES
// Cards: shortlist, nextskill, truth, simulation
// Uses the saved resume profile (localStorage "careerBridgeProfile"),
// the existing role requirements (GET /api/career-requirements, with
// the local careerSkills list as a fallback) and, for Resume Truth
// Checker, the existing /api/analyze-resume and /api/interview-questions.
// All scores below are estimates, never guarantees.
// =====================================================

const CX_TYPES = ["shortlist", "nextskill", "truth", "simulation"];

// key: [label, level, why it matters, practice idea]
const CX_SKILL_INFO = {
    "python": ["Python", "beginner", "Core language for scripting, backend work, data and AI roles.", "Solve 20 small problems, then build a command-line tool."],
    "c": ["C", "beginner", "Teaches memory, pointers and how programs really run; asked in many fundamentals rounds.", "Implement a linked list and a small file-handling program."],
    "c++": ["C++", "beginner", "Common in placements and systems work; builds strong problem-solving habits.", "Solve problems using the STL and write a small OOP project."],
    "java": ["Java", "beginner", "Widely used for enterprise backends and campus hiring tests.", "Build a console app that uses classes, collections and exceptions."],
    "data structures": ["Data Structures", "beginner", "Almost every technical interview and online test checks arrays, lists, trees and graphs.", "Practise arrays, stacks, queues, trees and hashing on a coding platform."],
    "algorithms": ["Algorithms", "intermediate", "Shows you can pick an efficient approach; central to coding rounds.", "Practise sorting, searching, recursion, DP and graph problems."],
    "sql": ["SQL", "beginner", "Nearly every software and data role stores or queries data with SQL.", "Design a small database and write joins, grouping and subqueries."],
    "git": ["Git", "beginner", "Teams work through version control; recruiters expect a GitHub profile.", "Put your projects on GitHub with clear commits and a README."],
    "html": ["HTML", "beginner", "The base of every web page and a requirement for web roles.", "Build a responsive multi-section page without a framework."],
    "css": ["CSS", "beginner", "Needed to build usable, responsive interfaces.", "Recreate a real website layout with Flexbox and Grid."],
    "bootstrap": ["Bootstrap", "beginner", "Speeds up responsive UI work and is common in entry-level web tasks.", "Rebuild a landing page using the Bootstrap grid and components."],
    "javascript": ["JavaScript", "beginner", "The language of the browser and the base for React and Node.js.", "Build a to-do or quiz app that uses the DOM and fetch."],
    "react": ["React", "intermediate", "Most in-demand front-end library for web developer roles.", "Build a multi-page React app that calls a public API."],
    "node": ["Node.js", "intermediate", "Lets you build backends in JavaScript for full-stack roles.", "Build a REST API with routes, validation and error handling."],
    "express": ["Express", "intermediate", "Standard Node.js framework for building APIs.", "Add authentication and CRUD routes to a small API."],
    "mongodb": ["MongoDB", "intermediate", "Common NoSQL database in MERN-stack projects.", "Store and query data for a project using Mongoose."],
    "rest api": ["REST API", "intermediate", "Backend and integration roles are built around APIs.", "Design and document an API with proper status codes."],
    "flask": ["Flask", "intermediate", "Light Python web framework that is quick to learn for backend roles.", "Build a small Flask app with a database and two API routes."],
    "django": ["Django", "intermediate", "Full-featured Python framework used in many backend roles.", "Build a blog or inventory app with login and an admin panel."],
    "oops": ["OOP Concepts", "beginner", "Interviewers routinely ask about classes, inheritance and polymorphism.", "Model a real system (library, bank) with clear class design."],
    "spring": ["Spring", "advanced", "Dominant Java framework for enterprise applications.", "Create a layered Spring application with a database."],
    "spring boot": ["Spring Boot", "advanced", "Fast way to build production-style Java services.", "Build a REST service with Spring Boot and JPA."],
    "database": ["Databases", "beginner", "Understanding data storage and design supports almost any software role.", "Draw an ER diagram and implement it with real tables."],
    "mysql": ["MySQL", "beginner", "Popular relational database in student and industry projects.", "Create tables, indexes and joins for a mini project."],
    "postgresql": ["PostgreSQL", "intermediate", "Widely used open-source database in production systems.", "Move a project database to PostgreSQL and tune a query."],
    "oracle": ["Oracle", "intermediate", "Common in large enterprise and banking environments.", "Practise Oracle SQL and basic administration tasks."],
    "pl/sql": ["PL/SQL", "advanced", "Needed for database developer roles on Oracle.", "Write procedures, functions and triggers for a sample schema."],
    "excel": ["Excel", "beginner", "A daily tool for analysts; basic fluency is expected.", "Clean a dataset and build a pivot-table dashboard."],
    "statistics": ["Statistics", "intermediate", "Foundation for analysis, experiments and machine learning.", "Practise distributions, hypothesis tests and regression on real data."],
    "data visualization": ["Data Visualization", "intermediate", "Analysts must communicate findings clearly with charts.", "Build a dashboard that answers one business question."],
    "matplotlib": ["Matplotlib", "beginner", "Standard Python plotting library for analysis work.", "Plot a real dataset and explain the trend in writing."],
    "tableau": ["Tableau", "intermediate", "Common BI tool listed in analyst job posts.", "Publish a Tableau Public dashboard from an open dataset."],
    "power bi": ["Power BI", "intermediate", "Widely used reporting tool in business analytics roles.", "Create an interactive report with filters and measures."],
    "numpy": ["NumPy", "beginner", "Base library for numerical work in data and ML roles.", "Re-implement basic statistics with arrays and vectorised code."],
    "pandas": ["Pandas", "beginner", "Main tool for cleaning and analysing data in Python.", "Clean and analyse a messy CSV end to end."],
    "scikit-learn": ["Scikit-learn", "intermediate", "Standard library for classical machine-learning models.", "Train, evaluate and compare three models on one dataset."],
    "machine learning": ["Machine Learning", "advanced", "Core requirement for AI / ML roles; interviewers test concepts and projects.", "Build one end-to-end ML project with a clear evaluation."],
    "deep learning": ["Deep Learning", "advanced", "Needed for vision, language and advanced AI roles.", "Train a small neural network and explain its results."],
    "linux": ["Linux", "beginner", "Servers and cloud systems mostly run Linux; command-line skill is expected.", "Practise shell commands, permissions and a simple bash script."],
    "networking": ["Networking", "beginner", "Cloud, security and system roles all rely on network basics.", "Learn the OSI model, DNS, HTTP and subnetting with lab exercises."],
    "computer networks": ["Computer Networks", "beginner", "A standard interview subject and the base for cloud and security work.", "Explain what happens when you open a website, step by step."],
    "tcp/ip": ["TCP/IP", "intermediate", "Explains how data actually moves between systems.", "Capture traffic with Wireshark and describe the handshake."],
    "routing": ["Routing", "intermediate", "Needed for network engineering and infrastructure roles.", "Simulate routed networks in a lab tool."],
    "switching": ["Switching", "intermediate", "Core network-engineering topic.", "Configure VLANs in a simulator."],
    "cloud": ["Cloud Computing", "intermediate", "Most companies now deploy on cloud platforms.", "Deploy a small app to a free cloud tier."],
    "aws": ["AWS", "intermediate", "Largest cloud platform; frequently listed in cloud and DevOps jobs.", "Host a static site and an API using EC2/S3 or Lambda."],
    "azure": ["Azure", "intermediate", "Common cloud platform in enterprise environments.", "Deploy a web app with Azure App Service."],
    "docker": ["Docker", "intermediate", "Containers are standard for deploying modern applications.", "Containerise one of your projects and run it with Docker Compose."],
    "kubernetes": ["Kubernetes", "advanced", "Used to run containers at scale in DevOps and cloud roles.", "Deploy a containerised app on a local Kubernetes cluster."],
    "jenkins": ["Jenkins", "intermediate", "Common automation server in CI/CD pipelines.", "Create a pipeline that builds and tests a project on every commit."],
    "ci/cd": ["CI/CD", "intermediate", "Automated build and release is expected in DevOps work.", "Set up a GitHub Actions workflow for tests and deployment."],
    "cyber security": ["Cyber Security", "intermediate", "Required background for security analyst roles.", "Study common attacks and practise on safe lab platforms."],
    "ethical hacking": ["Ethical Hacking", "advanced", "Practical testing skills for security engineer roles.", "Complete beginner rooms on a legal practice platform."],
    "cryptography": ["Cryptography", "advanced", "Underpins secure communication and authentication.", "Implement and explain hashing, symmetric and public-key encryption."],
    "testing": ["Testing", "beginner", "Quality matters in every software team.", "Write test cases for one of your projects."],
    "manual testing": ["Manual Testing", "beginner", "Core of QA roles: test design and bug reporting.", "Write test cases and bug reports for a public website."],
    "automation testing": ["Automation Testing", "intermediate", "Teams expect QA engineers to automate repeated checks.", "Automate a login and checkout flow."],
    "selenium": ["Selenium", "intermediate", "Common browser-automation tool in QA job posts.", "Automate a web test suite and run it from the command line."],
    "microcontrollers": ["Microcontrollers", "intermediate", "Base hardware knowledge for embedded and IoT roles.", "Build a sensor project on Arduino or STM32."],
    "embedded systems": ["Embedded Systems", "intermediate", "Core subject for embedded engineer roles.", "Write firmware that reads a sensor and drives an output."],
    "digital electronics": ["Digital Electronics", "beginner", "Foundation for embedded, VLSI and electronics roles.", "Design and simulate combinational and sequential circuits."],
    "communication protocols": ["Communication Protocols", "intermediate", "UART, SPI and I2C are asked about in embedded interviews.", "Connect two devices over I2C or SPI and log the data."],
    "computer architecture": ["Computer Architecture", "intermediate", "Explains how processors work; useful for systems and VLSI roles.", "Study pipelining and caches and explain them with a diagram."],
    "iot": ["IoT", "intermediate", "Connects embedded devices to networks and the cloud.", "Send sensor data to a cloud dashboard."],
    "verilog": ["Verilog", "advanced", "Hardware description language used in VLSI work.", "Describe and simulate a small ALU."],
    "vlsi": ["VLSI", "advanced", "Core domain knowledge for chip-design roles.", "Follow a simple RTL-to-simulation design flow."]
};

const CX_ALIASES = {
    "node.js": "node", "nodejs": "node", "node js": "node",
    "react.js": "react", "reactjs": "react", "react js": "react",
    "express.js": "express", "expressjs": "express",
    "js": "javascript", "ecmascript": "javascript",
    "ml": "machine learning", "dl": "deep learning",
    "dsa": "data structures", "ds": "data structures", "data structure": "data structures",
    "cpp": "c++", "c plus plus": "c++",
    "mongo": "mongodb", "mongo db": "mongodb",
    "postgres": "postgresql", "mysql database": "mysql",
    "sklearn": "scikit-learn", "scikit learn": "scikit-learn",
    "oop": "oops", "oops concepts": "oops", "object oriented programming": "oops", "object-oriented programming": "oops",
    "rest apis": "rest api", "restful api": "rest api", "restful apis": "rest api", "rest": "rest api",
    "html5": "html", "css3": "css",
    "ms excel": "excel", "microsoft excel": "excel",
    "powerbi": "power bi", "power-bi": "power bi",
    "dbms": "database", "databases": "database",
    "computer network": "computer networks", "networks": "computer networks",
    "amazon web services": "aws", "springboot": "spring boot",
    "ci cd": "ci/cd", "cicd": "ci/cd", "embedded": "embedded systems", "internet of things": "iot"
};

// A requirement can be met by a closely related skill.
const CX_EQUIV = {
    "sql": ["sql", "mysql", "postgresql", "oracle", "pl/sql", "sqlite"],
    "database": ["database", "sql", "mysql", "postgresql", "oracle", "pl/sql", "mongodb"],
    "networking": ["networking", "computer networks", "tcp/ip", "routing", "switching"],
    "computer networks": ["computer networks", "networking", "tcp/ip"],
    "testing": ["testing", "manual testing", "automation testing", "selenium"],
    "cloud": ["cloud", "aws", "azure"],
    "embedded systems": ["embedded systems", "microcontrollers"]
};

const cxState = {
    catalog: null,
    profile: null,
    truthProfile: null,
    truthSource: "",
    truthPrepared: 0,
    sim: null
};

// ---------- small helpers ----------

function cxCanon(value) {
    const key = String(value == null ? "" : value)
        .toLowerCase()
        .replace(/\s+/g, " ")
        .replace(/[.,;:]+$/g, "")
        .trim();
    return CX_ALIASES[key] || key;
}

function cxLabel(skill) {
    const info = CX_SKILL_INFO[skill];
    if (info) return info[0];
    const text = String(skill || "");
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

function cxFlat(value) {
    if (value == null) return "";
    if (Array.isArray(value)) return value.map(cxFlat).join(" ");
    if (typeof value === "object") return Object.values(value).map(cxFlat).join(" ");
    return String(value);
}

function cxItemTitle(item) {
    if (item && typeof item === "object" && !Array.isArray(item)) {
        const named = item.name || item.title || item.project || item.role || item.company || item.certification || item.degree;
        if (named) return String(named);
    }
    const text = cxFlat(item).replace(/\s+/g, " ").trim();
    return text.length > 90 ? text.slice(0, 87).trim() + "..." : text;
}

function cxItemText(item) {
    return cxFlat(item).replace(/\s+/g, " ").trim();
}

function cxList(value) {
    return Array.isArray(value) ? value.filter(v => cxItemText(v)) : [];
}

function cxSearchable(text) {
    return " " + String(text).toLowerCase().replace(/[^a-z0-9+#\/.]+/g, " ").replace(/\.(?=\s)/g, "") + " ";
}

function cxMentions(searchable, skill) {
    const terms = new Set([skill, cxLabel(skill).toLowerCase()]);
    Object.keys(CX_ALIASES).forEach(alias => {
        if (CX_ALIASES[alias] === skill) terms.add(alias);
    });
    return [...terms].some(term => term && searchable.includes(" " + term + " "));
}

function cxHasContent(profile) {
    if (!profile) return false;
    return cxList(profile.currentSkills).length > 0 ||
        cxList(profile.projects).length > 0 ||
        cxList(profile.experience).length > 0;
}

async function cxLoadCatalog() {
    if (cxState.catalog) return cxState.catalog;
    const catalog = {};
    Object.keys(careerSkills).forEach(role => {
        catalog[role] = careerSkills[role].map(cxCanon);
    });
    try {
        const response = await window.cbTransportFetch("/api/career-requirements");
        const data = await response.json();
        if (response.ok && data.success && data.data && data.data.careers) {
            Object.keys(data.data.careers).forEach(role => {
                const list = data.data.careers[role];
                if (Array.isArray(list) && list.length) catalog[role] = list.map(cxCanon);
            });
        }
    } catch (error) {
        console.warn("Role requirements: using the built-in list.", error.message);
    }
    cxState.catalog = catalog;
    return catalog;
}

// Matches the saved target career to a role that has a skill list.
const CX_ROLE_ALIASES = {
    "full stack developer": "Full Stack Web Developer",
    "web developer": "Full Stack Web Developer",
    "application developer": "Software Developer",
    "cyber security engineer": "Security Engineer",
    "qa engineer": "Software Tester"
};

function cxResolveRole(profile, catalog) {
    const wanted = getTargetCareer(profile || {});
    const keys = Object.keys(catalog);
    const lower = String(wanted).toLowerCase().trim();
    let found = keys.find(k => k.toLowerCase() === lower);
    if (!found && CX_ROLE_ALIASES[lower] && catalog[CX_ROLE_ALIASES[lower]]) found = CX_ROLE_ALIASES[lower];
    // Never guess a different role: an unmatched role stays unresolved and the user picks one.
    return { role: found || "", wanted: wanted };
}

// ---------- analysis engine ----------

function cxAnalyze(profile, role, catalog) {
    const required = catalog[role] || [];
    const listed = new Set(cxList(profile.currentSkills).map(s => cxCanon(formatSkill(s))));
    const projects = cxList(profile.projects);
    const experience = cxList(profile.experience);
    const certs = cxList(profile.certifications);
    const evidenceText = cxSearchable(cxFlat([projects, experience, certs]));
    const hasEvidenceText = projects.length + experience.length > 0;

    const matched = [];
    const missing = [];

    required.forEach(skill => {
        const accepted = CX_EQUIV[skill] || [skill];
        const isListed = accepted.some(a => listed.has(a));
        const shown = accepted.some(a => cxMentions(evidenceText, a));
        if (isListed || shown) {
            matched.push({ skill: skill, listed: isListed, shown: shown });
        } else {
            missing.push(skill);
        }
    });

    const unproven = matched.filter(m => m.listed && !m.shown);

    return {
        role: role,
        required: required,
        matched: matched,
        missing: missing,
        unproven: unproven,
        hasEvidenceText: hasEvidenceText,
        matchPct: required.length ? Math.round(matched.length / required.length * 100) : 0,
        projects: projects.length,
        experience: experience.length,
        certs: certs.length,
        skillCount: listed.size
    };
}

// Estimate only: skills 55, projects 20, experience 10, interview prep 8, certifications/resume polish 7.
function cxReadiness(a, opts) {
    const o = opts || {};
    const learned = o.learned ? o.learned.size : 0;
    const total = a.required.length || 1;
    const skills = 55 * Math.min(1, (a.matched.length + learned) / total);
    const projects = 20 * Math.min(3, a.projects + (o.extraProjects || 0)) / 3;
    const experience = (a.experience > 0 || o.internship) ? 10 : 0;
    const interview = o.interview ? 8 : 0;
    const polish = (a.certs > 0 || o.polish) ? 7 : 0;
    return Math.round(skills + projects + experience + interview + polish);
}

function cxOutlook(score) {
    if (score >= 85) return "Strong";
    if (score >= 65) return "Competitive";
    if (score >= 40) return "Developing";
    return "Early stage";
}

function cxSkillLevel(skill, index, total) {
    const info = CX_SKILL_INFO[skill];
    if (info) return info[1];
    const third = total / 3;
    return index < third ? "beginner" : index < third * 2 ? "intermediate" : "advanced";
}

function cxWhy(skill, role) {
    const info = CX_SKILL_INFO[skill];
    return (info ? info[2] + " " : "") + "It is part of the requirements for " + role + ".";
}

function cxPractice(skill) {
    const info = CX_SKILL_INFO[skill];
    return info ? info[3] : "Learn the basics, then use it in a small project and add it to your resume.";
}

// ---------- shared HTML ----------

function cxHeader(info, type) {
    return `
        <div class="resume-header">
            <div class="feature-card-head">
                <span class="feature-icon-box" aria-hidden="true">${cbIcon(type || "resume", 24)}</span>
                <div>
                    <h1>${escapeHTML(info.title)}</h1>
                    <p>${escapeHTML(info.subtitle)}</p>
                </div>
            </div>
        </div>
    `;
}

function cxEmptyProfileHTML(incomplete) {
    return `
        <div class="error-box insight-empty">
            <h3>${incomplete ? "Your profile needs more details" : "Resume profile not found"}</h3>
            <p>${incomplete
                ? "Your saved profile has no skills, projects, or experience yet, so there is nothing to analyze."
                : "This tool uses your saved resume profile and target role."}
                Complete <strong>Resume analysis</strong> or <strong>Resume builder</strong> first.</p>
            <div class="insight-actions">
                <button type="button" class="btn btn-primary" data-cx-go="resume">Open resume analysis</button>
                <button type="button" class="btn btn-secondary" data-cx-go="resumeBuilder">Open resume builder</button>
            </div>
        </div>
    `;
}

function cxProfileCardsHTML(profile, role) {
    return `
        <div class="profile-grid insight-profile-grid">
            <div class="meta-tile"><span>Degree</span><strong>${escapeHTML(profile.degree || "Not detected")}</strong></div>
            <div class="meta-tile"><span>Branch</span><strong>${escapeHTML(profile.branch || "Not detected")}</strong></div>
            <div class="meta-tile"><span>Target role</span><strong>${escapeHTML(role || "Not set")}</strong></div>
        </div>
    `;
}

function cxTagsHTML(list, emptyText) {
    return list.length
        ? `<div class="skills-container">${list.map(t => `<span class="skill-tag">${escapeHTML(t)}</span>`).join("")}</div>`
        : `<p class="insight-muted">${escapeHTML(emptyText)}</p>`;
}

function cxBarHTML(percent) {
    const p = Math.max(0, Math.min(100, Math.round(percent)));
    return `<div class="insight-bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span class="insight-bar-fill" data-fill-width="${p}" style="transform:scaleX(${(p / 100).toFixed(4)})"></span></div>`;
}

function cxWireGo(container) {
    container.querySelectorAll("[data-cx-go]").forEach(btn => {
        btn.addEventListener("click", () => {
            window.location.href = "feature.html?feature=" + btn.getAttribute("data-cx-go");
        });
    });
}

function cxRoleSelectHTML(catalog, current) {
    const roles = Object.keys(catalog).sort();
    return `
        <label class="insight-label" for="cxRole">Target role</label>
        <select id="cxRole" class="select resume-career-select">
            ${current ? "" : `<option value="" selected disabled>Select a role...</option>`}
            ${roles.map(r => `<option value="${escapeHTML(r)}" ${r === current ? "selected" : ""}>${escapeHTML(r)}</option>`).join("")}
        </select>
    `;
}

// ---------- entry point (called by renderFeatureWorkspace) ----------

function renderCareerInsightWorkspace(type, container) {
    const info = featureInfo[type];
    container.innerHTML = `<div class="resume-feature">` + cxHeader(info, type) + `
        <div class="analysis-loading" aria-live="polite">
            <h3>Loading workspace</h3>
            <p class="loading-note">Preparing your saved profile and role requirements...</p>
        </div>
    </div>`;
    cxBuildWorkspace(type, container).catch(error => {
        console.error("Workspace error:", error);
        container.innerHTML = `<div class="resume-feature">` + cxHeader(info, type) + `
            <div class="error-box">
                <h3>Could not open this workspace</h3>
                <p>Please refresh the page and try again.</p>
                <button type="button" class="btn btn-secondary" onclick="window.location.reload()">Refresh page</button>
            </div>
        </div>`;
    });
}

async function cxBuildWorkspace(type, container) {
    const info = featureInfo[type];
    const catalog = await cxLoadCatalog();

    if (type === "truth") {
        cxBuildTruth(container, info, catalog);
        return;
    }

    const profile = getResumeProfile();
    cxState.profile = profile;

    if (!profile || !cxHasContent(profile)) {
        container.innerHTML = `<div class="resume-feature">` + cxHeader(info, type) + cxEmptyProfileHTML(!!profile) + `</div>`;
        cxWireGo(container);
        return;
    }

    const resolved = cxResolveRole(profile, catalog);
    const role = resolved.role;
    const notes = [];

    if (!resolved.role) {
        notes.push(`No skill list is available yet for "${resolved.wanted}". Pick a supported role below.`);
    } else if (!profile.targetCareer || profile.targetCareer === "Auto Recommend") {
        notes.push(`Using "${resolved.role}" from your top match. You can change it below.`);
    }

    container.innerHTML = `<div class="resume-feature">` + cxHeader(info, type) + `
        <div class="card insight-controls">
            <div class="result-header-top">
                <div>
                    <h2>Connected resume profile</h2>
                    <p>Using the resume saved from Resume analysis.</p>
                </div>
                <span class="chip chip-success">Saved</span>
            </div>
            ${cxProfileCardsHTML(profile, resolved.role)}
            ${notes.map(n => `<div class="alert alert-info insight-note"><span>${escapeHTML(n)}</span></div>`).join("")}
            ${cxRoleSelectHTML(catalog, role)}
            <div class="insight-actions">
                <button type="button" id="cxRun" class="btn btn-primary">${type === "simulation" ? "Run simulator" : "Update results"}</button>
                <button type="button" class="btn btn-secondary" data-cx-go="resume">Change resume</button>
            </div>
        </div>
        <div id="cxResult" class="resume-result"></div>
    </div>`;
    cxWireGo(container);

    const select = container.querySelector("#cxRole");
    const run = () => cxRun(type, profile, select.value, catalog);
    container.querySelector("#cxRun").addEventListener("click", run);
    select.addEventListener("change", run);
    if (role) run();
    else document.getElementById("cxResult").innerHTML = `<div class="error-box"><h3>Choose a role</h3><p>We do not have a skill list for "${escapeHTML(resolved.wanted)}" yet. Select a supported role above to continue.</p></div>`;
}

function cxRun(type, profile, role, catalog) {
    const result = document.getElementById("cxResult");
    if (!result) return;
    if (!role || !catalog[role]) {
        result.innerHTML = `<div class="error-box"><h3>Choose a role</h3><p>Select a supported role above to continue.</p></div>`;
        return;
    }
    const a = cxAnalyze(profile, role, catalog);
    if (type === "shortlist") cxRenderShortlist(result, profile, a);
    else if (type === "nextskill") cxRenderNextSkill(result, profile, a);
    else if (type === "simulation") cxRenderSimulation(result, profile, a);
}

// =====================================================
// CARD: WHY AM I NOT GETTING SHORTLISTED?
// =====================================================

function cxShortlistReasons(profile, a) {
    const reasons = [];
    const add = (sev, title, why, fix) => reasons.push({ sev: sev, title: title, why: why, fix: fix });
    const top = a.missing.slice(0, 3).map(cxLabel).join(", ");

    if (a.matchPct < 50) {
        add("high", `Only ${a.matched.length} of ${a.required.length} core ${a.role} skills found (${a.matchPct}%)`,
            "Recruiters and resume filters search for the role's core skills first. Too few matches usually means the resume is not opened.",
            `Learn and show the top missing skills first: ${top || "see the list below"}.`);
    } else if (a.matchPct < 80) {
        add("medium", `${a.missing.length} core skill${a.missing.length === 1 ? " is" : "s are"} still missing for ${a.role}`,
            "You match part of the requirements, but competing candidates may cover all of them.",
            `Close the gap with: ${top}.`);
    }

    if (a.projects === 0) {
        add("high", "No projects found on your resume",
            "Projects are the main proof of skill for students and freshers.",
            "Build and list 2 to 3 projects that use the skills this role asks for, each with a one-line result.");
    } else if (a.projects < 2) {
        add("medium", "Only one project found",
            "A single project gives recruiters little evidence of range.",
            "Add one more project that uses a different part of the role's skill set.");
    }

    if (a.hasEvidenceText && a.unproven.length > 0) {
        const names = a.unproven.slice(0, 5).map(m => cxLabel(m.skill)).join(", ");
        add("medium", `Skills listed but not shown in any project: ${names}`,
            "Skills without evidence look like keyword stuffing and are the first thing interviewers question.",
            "Mention these skills inside project or experience bullet points, or remove the ones you cannot explain.");
    } else if (!a.hasEvidenceText && a.matched.length > 0) {
        add("medium", "No project or experience text to back up your skills",
            "A skills list alone does not show how you used the skills.",
            "Add project and experience entries that name the tools you used.");
    }

    if (a.experience === 0) {
        add("medium", "No internship or work experience found",
            "Shortlisting for fresher roles often favours candidates with any practical exposure.",
            "Add an internship, virtual internship, freelance task, open-source contribution or club project with a clear role.");
    }

    if (a.certs === 0) {
        add("low", "No certifications listed",
            "Certifications are not mandatory, but they support skills you have not used professionally.",
            `Consider one relevant certification linked to ${a.role}.`);
    }

    if (a.skillCount > 0 && a.skillCount < 5) {
        add("low", `Only ${a.skillCount} skills detected on your resume`,
            "A very short skills section can reduce keyword matches.",
            "List the tools, languages and concepts you genuinely know, grouped by category.");
    }

    if (!profile.degree && !cxList(profile.education).length) {
        add("low", "Education details were not detected",
            "Recruiters check degree, branch and graduation year quickly.",
            "Make sure degree, college, year and CGPA are clearly written in a separate Education section.");
    }

    return reasons;
}

function cxRenderShortlist(result, profile, a) {
    const reasons = cxShortlistReasons(profile, a);
    const score = cxReadiness(a, {});
    const sevLabel = { high: "High impact", medium: "Medium impact", low: "Low impact" };
    const pillClass = { high: "chip-danger", medium: "chip-warning", low: "chip-accent" };
    const strengths = a.matched.map(m => cxLabel(m.skill));

    result.innerHTML = `
        <div class="resume-analysis-result">
            <div class="result-header">
                <div class="result-header-top">
                    <div>
                        <span class="result-label">Shortlist review</span>
                        <h2><span data-count-to="${score}" data-count-suffix="%">${score}%</span> estimated readiness</h2>
                        <p>For <strong>${escapeHTML(a.role)}</strong>, based on your skills, projects, experience, and certifications.</p>
                    </div>
                    <span class="chip">Estimate only</span>
                </div>
                ${cxBarHTML(score)}
                <p class="insight-muted">This is an estimate from your resume details, not a guarantee of employer decisions.</p>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Likely reasons you may not be shortlisted</h3></div>
                ${reasons.length ? reasons.map(r => `
                    <div class="insight-reason insight-${r.sev}">
                        <div class="insight-reason-top">
                            <strong>${escapeHTML(r.title)}</strong>
                            <span class="chip ${pillClass[r.sev]}">${sevLabel[r.sev]}</span>
                        </div>
                        <p><span>Why it matters:</span> ${escapeHTML(r.why)}</p>
                        <p><span>What to do:</span> ${escapeHTML(r.fix)}</p>
                    </div>
                `).join("") : `<p>No major gaps were found for ${escapeHTML(a.role)}. Keep your resume updated and tailored to each role.</p>`}
            </div>

            <div class="insight-two">
                <div class="analysis-section">
                    <div class="section-heading"><h3>Matched skills for ${escapeHTML(a.role)}</h3></div>
                    ${strengths.length
                        ? `<div class="skills-container">${strengths.map(t => `<span class="chip chip-success"><span class="sr-only">Matched: </span>${escapeHTML(t)}</span>`).join("")}</div>`
                        : `<p class="insight-muted">No required skills were found on your resume yet.</p>`}
                </div>
                <div class="analysis-section">
                    <div class="section-heading"><h3>Skill gaps</h3></div>
                    ${a.missing.length
                        ? `<div class="skills-container">${a.missing.map(m => `<span class="chip chip-warning"><span class="sr-only">Missing: </span>${escapeHTML(cxLabel(m))}</span>`).join("")}</div>`
                        : `<p class="insight-muted">No gaps found. You cover every required skill in our list.</p>`}
                </div>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Practical steps to improve your chances</h3></div>
                <ol class="insight-steps">
                    ${a.missing.slice(0, 3).map(s => `<li><strong>Learn ${escapeHTML(cxLabel(s))}.</strong> ${escapeHTML(cxPractice(s))}</li>`).join("")}
                    ${a.projects < 3 ? `<li><strong>Add a project.</strong> Build one that uses ${escapeHTML(a.required.slice(0, 3).map(cxLabel).join(", "))} and write 2 bullet points describing what you built and the result.</li>` : ""}
                    <li><strong>Tailor your resume.</strong> Use the exact skill names from the job post where they match your real experience.</li>
                    <li><strong>Make results measurable.</strong> Add numbers (users, speed, accuracy, marks) to project and experience bullets where you can.</li>
                    <li><strong>Prepare to explain every skill.</strong> Use <em>Resume question prep</em> to practice questions from your resume.</li>
                </ol>
            </div>
        </div>
    `;
}

// =====================================================
// CARD: WHAT SHOULD I LEARN NEXT?
// =====================================================

function cxRenderNextSkill(result, profile, a) {
    const total = a.required.length;
    const ranked = a.missing.map((skill, i) => ({
        skill: skill,
        priority: i < 3 ? "High" : i < 6 ? "Medium" : "Low",
        level: cxSkillLevel(skill, a.required.indexOf(skill), total)
    }));
    const stages = {
        beginner: ranked.filter(r => r.level === "beginner"),
        intermediate: ranked.filter(r => r.level === "intermediate"),
        advanced: ranked.filter(r => r.level === "advanced")
    };
    const stageTitle = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };
    const have = a.matched.map(m => cxLabel(m.skill));

    result.innerHTML = `
        <div class="resume-analysis-result">
            <div class="result-header">
                <div class="result-header-top">
                    <div>
                        <span class="result-label">Next skill planner</span>
                        <h2>${ranked.length ? "Learn " + escapeHTML(cxLabel(ranked[0].skill)) + " next" : "You cover every required skill"}</h2>
                        <p>For <strong>${escapeHTML(a.role)}</strong>, compared with the skills saved in your profile.</p>
                    </div>
                    <span class="chip chip-success">${a.matched.length}/${total} covered</span>
                </div>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Skills you already have</h3></div>
                ${have.length
                    ? `<div class="skills-container">${have.map(t => `<span class="chip chip-success"><span class="sr-only">Have: </span>${escapeHTML(t)}</span>`).join("")}</div>`
                    : `<p class="insight-muted">None of this role's required skills were found yet.</p>`}
            </div>

            ${ranked.length ? `
            <div class="analysis-section">
                <div class="section-heading"><h3>Priority skills</h3></div>
                <ol class="insight-priority">
                    ${ranked.map(r => `
                        <li>
                            <div class="insight-reason-top">
                                <strong>${escapeHTML(cxLabel(r.skill))}</strong>
                                <span class="chip ${r.priority === "High" ? "chip-danger" : r.priority === "Medium" ? "chip-warning" : "chip-accent"}">${r.priority} priority</span>
                            </div>
                            <p><span>Why it matters:</span> ${escapeHTML(cxWhy(r.skill, a.role))}</p>
                            <p><span>How to start:</span> ${escapeHTML(cxPractice(r.skill))}</p>
                        </li>
                    `).join("")}
                </ol>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Learning roadmap</h3></div>
                <div class="insight-stages">
                    ${["beginner", "intermediate", "advanced"].map(k => `
                        <div class="insight-stage">
                            <h4>${stageTitle[k]}</h4>
                            ${stages[k].length
                                ? `<ul>${stages[k].map(r => `<li>${escapeHTML(cxLabel(r.skill))}</li>`).join("")}</ul>`
                                : `<p class="insight-muted">Nothing missing at this stage.</p>`}
                        </div>
                    `).join("")}
                </div>
            </div>` : `
            <div class="career-advice-box">
                <span class="result-label">Next step</span>
                <h3>Go deeper instead of wider</h3>
                <p>Your saved skills cover our ${escapeHTML(a.role)} list. Strengthen them with projects, interview practice, and measurable results.</p>
            </div>`}

            ${a.unproven.length && a.hasEvidenceText ? `
            <div class="analysis-section">
                <div class="section-heading"><h3>Skills to back up with projects</h3></div>
                ${cxTagsHTML(a.unproven.map(m => cxLabel(m.skill)), "")}
                <p class="insight-muted">Use each of these in a project so you can show and explain it.</p>
            </div>` : ""}
        </div>
    `;
}

// =====================================================
// CARD: CAREER SIMULATION
// =====================================================

function cxRenderSimulation(result, profile, a) {
    const missing = a.missing.slice();
    const projectsNeeded = Math.max(0, 3 - a.projects);
    const ideaSkills = a.required.slice(0, 3).map(cxLabel).join(", ");

    const phases = [
        {
            title: "Phase 1: Learn the required skills",
            items: missing.map(s => ({ key: "skill:" + s, text: "Learn " + cxLabel(s), hint: cxPractice(s) }))
        },
        {
            title: "Phase 2: Complete projects",
            items: Array.from({ length: projectsNeeded }, (_, i) => ({
                key: "project:" + i,
                text: "Build project " + (a.projects + i + 1) + " using " + ideaSkills,
                hint: "Publish it on GitHub with a README and a short result statement."
            }))
        },
        {
            title: "Phase 3: Prepare for interviews",
            items: [
                { key: "interview", text: "Practice interview questions for " + a.role, hint: "Use Interview practice and Resume question prep." }
            ]
        },
        {
            title: "Phase 4: Strengthen your profile and apply",
            items: [].concat(
                a.experience === 0 ? [{ key: "internship", text: "Complete an internship or practical work", hint: "A virtual internship, freelance task, or open-source contribution also counts." }] : [],
                a.certs === 0 ? [{ key: "polish", text: "Add a relevant certification and polish your resume", hint: "Update the resume after each completed milestone." }] : [],
                [{ key: "apply", text: "Apply for jobs and internships", hint: "Apply consistently and tailor each resume to the job post. This does not change the estimate." }]
            )
        }
    ];

    cxState.sim = { a: a, done: new Set() };

    const current = cxReadiness(a, {});

    result.innerHTML = `
        <div class="resume-analysis-result">
            <div class="result-header">
                <div class="result-header-top">
                    <div>
                        <span class="result-label">Career path simulator</span>
                        <h2><span data-count-to="${current}" data-count-suffix="%">${current}%</span> current readiness for ${escapeHTML(a.role)}</h2>
                        <p>An estimate from your saved skills, projects, experience, and certifications.</p>
                    </div>
                    <span class="chip">Estimate only</span>
                </div>
            </div>

            <div class="alert alert-warning">
                <span>Readiness scores and outcomes here are simulated estimates to help you plan. They are not guaranteed job predictions.</span>
            </div>

            <div class="insight-two">
                <div class="analysis-section">
                    <div class="section-heading"><h3>Readiness estimate</h3></div>
                    <p class="insight-score-line">Now: <strong>${current}%</strong> (${cxOutlook(current)})</p>
                    ${cxBarHTML(current)}
                    <p class="insight-score-line">With ticked milestones: <strong id="cxSimScore">${current}%</strong> (<span id="cxSimOutlook">${cxOutlook(current)}</span>)</p>
                    <div id="cxSimBar">${cxBarHTML(current)}</div>
                    <p class="insight-muted">Select milestones below to see how your estimated readiness could change.</p>
                </div>
                <div class="analysis-section">
                    <div class="section-heading"><h3>Current profile</h3></div>
                    <p>Skills matched: <strong>${a.matched.length}/${a.required.length}</strong></p>
                    <p class="insight-muted">Projects: <strong>${a.projects}</strong> · Experience: <strong>${a.experience}</strong> · Certifications: <strong>${a.certs}</strong></p>
                    <h4 class="insight-sub">Missing skills</h4>
                    ${missing.length
                        ? `<div class="skills-container">${missing.map(m => `<span class="chip chip-warning"><span class="sr-only">Missing: </span>${escapeHTML(cxLabel(m))}</span>`).join("")}</div>`
                        : `<p class="insight-muted">None. You cover every required skill.</p>`}
                </div>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Simulated roadmap</h3></div>
                <div class="insight-phases">
                    ${phases.map(p => `
                        <div class="insight-phase">
                            <h4>${escapeHTML(p.title)}</h4>
                            ${p.items.map(it => `
                                <label class="insight-check">
                                    <input type="checkbox" data-cx-ms="${escapeHTML(it.key)}">
                                    <span><strong>${escapeHTML(it.text)}</strong><small>${escapeHTML(it.hint)}</small></span>
                                </label>
                            `).join("")}
                        </div>
                    `).join("")}
                </div>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Possible outcomes (estimates)</h3></div>
                <p id="cxOutcome"></p>
            </div>
        </div>
    `;

    const update = () => {
        const done = cxState.sim.done;
        const learned = new Set([...done].filter(k => k.startsWith("skill:")).map(k => k.slice(6)));
        const extraProjects = [...done].filter(k => k.startsWith("project:")).length;
        const score = cxReadiness(a, {
            learned: learned,
            extraProjects: extraProjects,
            interview: done.has("interview"),
            internship: done.has("internship"),
            polish: done.has("polish")
        });
        const band = cxOutlook(score);
        document.getElementById("cxSimScore").textContent = score + "%";
        document.getElementById("cxSimOutlook").textContent = band;
        document.getElementById("cxSimBar").innerHTML = cxBarHTML(score);
        const outcomes = {
            "Early stage": "At this level you would likely need more skills and projects before applying widely. Treat applications as practice.",
            "Developing": "You may be ready for a few entry-level or internship applications, but more skills and projects would improve your options.",
            "Competitive": "You would meet most requirements for entry-level roles. Interview preparation and strong projects could make the difference.",
            "Strong": "You would meet the listed requirements well. Results still depend on openings, competition and interviews."
        };
        document.getElementById("cxOutcome").textContent =
            band + " (about " + score + "%): " + outcomes[band] + " This is an estimate, not a promise of any job.";
    };

    result.querySelectorAll("[data-cx-ms]").forEach(box => {
        box.addEventListener("change", () => {
            const key = box.getAttribute("data-cx-ms");
            if (box.checked) cxState.sim.done.add(key);
            else cxState.sim.done.delete(key);
            update();
        });
    });
    update();
}

// =====================================================
// CARD: RESUME TRUTH CHECKER
// This helps you review and prepare to explain your resume.
// It does NOT verify real-world truth or detect fraud.
// =====================================================

function cxBuildTruth(container, info, catalog) {
    const saved = getResumeProfile();
    const hasSaved = saved && cxHasContent(saved);

    container.innerHTML = `<div class="resume-feature">` + cxHeader(info, "truth") + `
        <div class="card insight-controls">
            <h2>Choose a resume to review</h2>
            <div class="alert alert-warning insight-note">
                <span>This tool helps you review and prepare to explain your resume. It does not verify real-world facts.</span>
            </div>
            <div class="insight-source-grid">
                <div class="insight-source">
                    <h4>Use saved resume</h4>
                    <p class="insight-muted">${hasSaved ? "Your saved profile from Resume analysis is available." : "No saved resume profile was found."}</p>
                    <div>
                        <button type="button" id="cxUseSaved" class="btn btn-primary" ${hasSaved ? "" : "disabled"}>Use saved resume</button>
                    </div>
                </div>
                <div class="insight-source">
                    <h4>Upload a resume</h4>
                    <p class="insight-muted">PDF or DOCX, up to 5 MB.</p>
                    <input type="file" id="cxFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
                    <div>
                        <button type="button" id="cxUpload" class="btn btn-secondary">Upload and check</button>
                    </div>
                </div>
            </div>
            <div id="cxTruthStatus" class="insight-note"></div>
        </div>
        <div id="cxResult" class="resume-result"></div>
    </div>`;

    const status = container.querySelector("#cxTruthStatus");
    const result = container.querySelector("#cxResult");
    const showStatus = html => { status.innerHTML = html; };

    container.querySelector("#cxUseSaved").addEventListener("click", () => {
        const profile = getResumeProfile();
        if (!profile || !cxHasContent(profile)) {
            showStatus(`<div class="error-box"><h3>Resume not found</h3><p>Complete Resume analysis or Resume builder first.</p></div>`);
            return;
        }
        showStatus("");
        cxState.truthProfile = profile;
        cxState.truthSource = "Saved resume profile";
        cxRenderTruth(result, profile, catalog);
    });

    container.querySelector("#cxUpload").addEventListener("click", async () => {
        const file = container.querySelector("#cxFile").files[0];
        if (!file) {
            showStatus(`<div class="error-box"><h3>No file selected</h3><p>Choose a PDF or DOCX resume to continue.</p></div>`);
            return;
        }
        const name = file.name.toLowerCase();
        if (!name.endsWith(".pdf") && !name.endsWith(".docx")) {
            showStatus(`<div class="error-box"><h3>Unsupported file format</h3><p>Please upload a valid PDF or DOCX resume.</p></div>`);
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            showStatus(`<div class="error-box"><h3>File too large</h3><p>Please upload a resume smaller than 10 MB.</p></div>`);
            return;
        }

        showStatus(`
            <div class="analysis-loading" aria-live="polite">
                <h3>Reading your resume</h3>
                <ul class="loading-steps">
                    <li class="loading-step is-active">
                        <div class="loading-step-row">
                            <span class="spinner" aria-hidden="true"></span>
                            <span>Extracting text and details</span>
                        </div>
                        <div class="loading-bar-track"><div class="loading-bar-indeterminate"></div></div>
                    </li>
                </ul>
                <p class="loading-note">This can take a few seconds.</p>
            </div>
        `);
        result.innerHTML = "";

        try {
            const form = new FormData();
            form.append("resume", file);
            const savedTarget = saved && saved.targetCareer ? saved.targetCareer : "Auto Recommend";
            form.append("targetCareer", savedTarget);
            const response = await window.cbTransportFetch("/api/analyze-resume", { method: "POST", body: form });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.success) {
                throw new Error(data.message || `Server returned ${response.status}`);
            }
            showStatus("");
            cxState.truthProfile = data.data || {};
            cxState.truthSource = "Uploaded file: " + file.name;
            cxRenderTruth(result, cxState.truthProfile, catalog);
        } catch (error) {
            showStatus(`<div class="error-box"><h3>Could not read this resume</h3><p>Please check your file and try again.</p></div>`);
        }
    });

    if (hasSaved) {
        container.querySelector("#cxUseSaved").click();
    }
}

function cxTruthItems(profile, catalog) {
    const skills = [...new Set(cxList(profile.currentSkills).map(s => cxCanon(formatSkill(s))))].filter(Boolean);
    const projects = cxList(profile.projects);
    const experience = cxList(profile.experience);
    const certs = cxList(profile.certifications);
    const evidence = cxSearchable(cxFlat([projects, experience, certs]));
    const hasEvidence = projects.length + experience.length > 0;

    const claims = [];
    const flagged = [];

    skills.forEach(skill => {
        const shown = cxMentions(evidence, skill);
        const label = cxLabel(skill);
        if (!shown) {
            flagged.push(skill);
            claims.push({ kind: "Skill", text: label, priority: 0,
                note: hasEvidence ? "Listed, but not mentioned in any project or experience. Be ready to say where you used it." : "Listed without supporting project or experience text. Be ready to give an example." });
        } else {
            claims.push({ kind: "Skill", text: label, priority: 2, note: "Shown in your projects or experience. Be ready to describe what you did with it." });
        }
    });

    projects.forEach(p => claims.push({ kind: "Project", text: cxItemTitle(p), priority: 1,
        note: "Be ready to explain your role, the tools used, one problem you solved and the result." }));
    experience.forEach(e => claims.push({ kind: "Experience", text: cxItemTitle(e), priority: 1,
        note: "Be ready to describe your responsibilities, what you delivered and what you learned." }));
    certs.forEach(c => claims.push({ kind: "Certification", text: cxItemTitle(c), priority: 2,
        note: "Be ready to explain what you studied and one thing you applied from it." }));

    claims.sort((x, y) => x.priority - y.priority);

    // clarity and consistency checks
    const checks = [];
    const ok = (good, goodText, badText) => checks.push({ good: good, text: good ? goodText : badText });

    ok(skills.length >= 5, `${skills.length} skills detected.`, `Only ${skills.length} skill${skills.length === 1 ? "" : "s"} detected. Add the tools you genuinely know.`);
    ok(skills.length <= 18, "The skills list is a reasonable length.", `${skills.length} skills listed. A very long list invites deep questions on every item. Keep the ones you can explain.`);
    ok(flagged.length === 0, "Every listed skill appears in your project or experience text.", `${flagged.length} skill${flagged.length === 1 ? "" : "s"} listed without project evidence: ${flagged.slice(0, 6).map(cxLabel).join(", ")}${flagged.length > 6 ? "..." : ""}.`);
    ok(projects.length > 0, `${projects.length} project${projects.length === 1 ? "" : "s"} found.`, "No projects found. Add projects that show how you used your skills.");

    const thin = projects.filter(p => cxItemText(p).length < 60);
    if (projects.length) ok(thin.length === 0, "Project descriptions have reasonable detail.", `${thin.length} project description${thin.length === 1 ? " is" : "s are"} very short. Add the tools used and what you built.`);

    const detailText = cxFlat([projects, experience]);
    if (projects.length + experience.length) ok(/\d/.test(detailText), "Your descriptions include numbers or measurable details.", "No numbers found in project or experience text. Add measurable results where true (users, accuracy, speed, marks).");

    const termsSeen = new Set();
    let dupes = 0;
    cxList(profile.currentSkills).forEach(s => {
        const c = cxCanon(formatSkill(s));
        if (termsSeen.has(c)) dupes++;
        termsSeen.add(c);
    });
    if (dupes) checks.push({ good: false, text: `${dupes} duplicate skill entr${dupes === 1 ? "y" : "ies"} (for example the same skill written two ways). Keep one.` });

    // interview questions from the resume
    const groups = [];
    const topSkills = claims.filter(c => c.kind === "Skill").slice(0, 8);
    if (topSkills.length) {
        groups.push({ title: "Skills", questions: topSkills.flatMap(c => [
            { q: `Explain ${c.text} in your own words and describe one place where you have used it.`, why: "Checks that you understand the skills you listed." },
            { q: `What is a common mistake or limitation when working with ${c.text}, and how do you avoid it?`, why: "Checks depth beyond the basics." }
        ]).slice(0, 12) });
    }
    if (projects.length) {
        groups.push({ title: "Projects", questions: projects.slice(0, 4).flatMap(p => {
            const t = cxItemTitle(p);
            return [
                { q: `Walk me through "${t}": what problem did it solve and what was your part?`, why: "Checks ownership of the work." },
                { q: `Which tools did you use in "${t}", and why did you choose them?`, why: "Checks understanding of design choices." },
                { q: `What was the hardest problem in "${t}" and how did you solve it?`, why: "Checks problem-solving in real work." },
                { q: `If you had more time, what would you improve in "${t}"?`, why: "Checks reflection and awareness of limits." }
            ];
        }) });
    }
    if (certs.length) {
        groups.push({ title: "Certifications", questions: certs.slice(0, 4).map(c => ({
            q: `What did you learn in "${cxItemTitle(c)}" and what did you apply from it?`, why: "Checks whether the certification reflects real learning." })) });
    }
    if (experience.length) {
        groups.push({ title: "Experience", questions: experience.slice(0, 4).flatMap(e => [
            { q: `What were your main responsibilities in "${cxItemTitle(e)}"?`, why: "Checks the scope of your role." },
            { q: `What is one result you delivered in "${cxItemTitle(e)}", and how did you measure it?`, why: "Checks measurable impact." }
        ]) });
    }
    if (flagged.length) {
        groups.push({ title: "Consistency", questions: flagged.slice(0, 5).map(s => ({
            q: `Your resume lists ${cxLabel(s)}. Which task or project shows that skill?`, why: "Listed skills without examples are commonly questioned." })) });
    }

    return { skills, projects, experience, certs, claims, checks, groups, education: cxList(profile.education) };
}

function cxRenderTruth(result, profile, catalog) {
    const t = cxTruthItems(profile, catalog);

    if (!t.skills.length && !t.projects.length && !t.experience.length && !t.certs.length) {
        result.innerHTML = `<div class="error-box"><h3>Nothing to review</h3><p>No skills, projects, experience, or certifications were found in this resume.</p></div>`;
        return;
    }

    cxState.truthPrepared = 0;
    const total = t.claims.length;
    const questionCount = t.groups.reduce((n, g) => n + g.questions.length, 0);

    result.innerHTML = `
        <div class="resume-analysis-result">
            <div class="result-header">
                <div class="result-header-top">
                    <div>
                        <span class="result-label">Resume question prep</span>
                        <h2><span data-count-to="${total}">${total}</span> items to be ready to explain</h2>
                        <p>Source: ${escapeHTML(cxState.truthSource)}</p>
                    </div>
                    <span class="chip chip-accent">${questionCount} questions</span>
                </div>
            </div>

            <div class="alert alert-info"><span>This is a preparation aid. It does not verify real-world facts.</span></div>

            <div class="analysis-section">
                <div class="section-heading"><h3>What was found in your resume</h3></div>
                <div class="insight-counts">
                    <div><strong>${t.skills.length}</strong><span>Skills</span></div>
                    <div><strong>${t.projects.length}</strong><span>Projects</span></div>
                    <div><strong>${t.certs.length}</strong><span>Certifications</span></div>
                    <div><strong>${t.experience.length}</strong><span>Experience</span></div>
                </div>
                <h4 class="insight-sub">Skills</h4>
                ${cxTagsHTML(t.skills.map(cxLabel), "No skills found.")}
                <h4 class="insight-sub">Projects</h4>
                ${cxTagsHTML(t.projects.map(cxItemTitle), "No projects found.")}
                <h4 class="insight-sub">Certifications</h4>
                ${cxTagsHTML(t.certs.map(cxItemTitle), "No certifications found.")}
                <h4 class="insight-sub">Experience</h4>
                ${cxTagsHTML(t.experience.map(cxItemTitle), "No experience entries found.")}
            </div>

            <div class="analysis-section">
                <div class="section-heading">
                    <h3>Claims to prepare</h3>
                    <p>Check off each item when you can explain it clearly. Items without project evidence appear first.</p>
                </div>
                <p class="insight-score-line">Prepared: <strong id="cxPrepared">0</strong> / ${total}</p>
                ${cxBarHTML(0).replace("<span", '<span id="cxPreparedBar"')}
                <div>
                    ${t.claims.map(c => `
                        <label class="insight-check">
                            <input type="checkbox" data-cx-claim>
                            <span><strong>${escapeHTML(c.text)}</strong> <span class="chip">${c.kind}</span><small>${escapeHTML(c.note)}</small></span>
                        </label>
                    `).join("")}
                </div>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Clarity and consistency check</h3></div>
                <ul class="insight-checks">
                    ${t.checks.map(c => `
                        <li>
                            <span class="chip ${c.good ? "chip-success" : "chip-warning"}">${c.good ? "Passed" : "Check"}</span>
                            <span>${escapeHTML(c.text)}</span>
                        </li>
                    `).join("")}
                </ul>
            </div>

            <div class="analysis-section">
                <div class="section-heading"><h3>Interview questions from your resume</h3></div>
                ${t.groups.map(g => `
                    <h4 class="insight-sub">${escapeHTML(g.title)}</h4>
                    <ol class="insight-questions">
                        ${g.questions.map(q => `<li><strong>${escapeHTML(q.q)}</strong><small>Why it may be asked: ${escapeHTML(q.why)}</small></li>`).join("")}
                    </ol>
                `).join("")}
                <div class="insight-actions">
                    <button type="button" id="cxAiBtn" class="btn btn-secondary">Generate more questions</button>
                </div>
                <div id="cxAiResult" class="insight-note"></div>
            </div>
        </div>
    `;

    result.querySelectorAll("[data-cx-claim]").forEach(box => {
        box.addEventListener("change", () => {
            const done = result.querySelectorAll("[data-cx-claim]:checked").length;
            result.querySelector("#cxPrepared").textContent = done;
            const pct = total ? (done / total) : 0;
            const bar = result.querySelector("#cxPreparedBar");
            if (bar) bar.style.transform = "scaleX(" + pct.toFixed(4) + ")";
        });
    });

    result.querySelector("#cxAiBtn").addEventListener("click", () => cxAiQuestions(profile, result.querySelector("#cxAiResult"), result.querySelector("#cxAiBtn"), catalog));
}

// Reuses the existing interview route. If unavailable, the rule-based questions above remain.
async function cxAiQuestions(profile, target, button, catalog) {
    const role = getTargetCareer(profile);
    button.disabled = true;
    target.innerHTML = `
        <div class="analysis-loading" aria-live="polite">
            <h3>Generating extra questions</h3>
            <p class="loading-note">Please wait a few seconds.</p>
        </div>
    `;
    try {
        const response = await window.cbTransportFetch("/api/interview-questions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ profile: profile, targetCareer: role })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) {
            throw new Error(data.message || data.error || `Server returned ${response.status}`);
        }
        const categories = Array.isArray(data.data && data.data.categories) ? data.data.categories : [];
        target.innerHTML = categories.length ? categories.map(cat => `
            <h4 class="insight-sub">${escapeHTML(cat.category || "Interview questions")}</h4>
            <ol class="insight-questions">
                ${(Array.isArray(cat.questions) ? cat.questions : []).map(q => typeof q === "string"
                    ? `<li><strong>${escapeHTML(q)}</strong></li>`
                    : `<li><strong>${escapeHTML(q.question || "Interview question")}</strong>${q.preparationTip ? `<small>Tip: ${escapeHTML(q.preparationTip)}</small>` : ""}</li>`).join("")}
            </ol>
        `).join("") : `<p class="insight-muted">No extra questions were returned.</p>`;
    } catch (error) {
        target.innerHTML = `<div class="error-box"><h3>Extra questions unavailable</h3><p>Could not load additional questions right now. You can continue using the questions above.</p></div>`;
    } finally {
        button.disabled = false;
    }
}

// =====================================================
// SKILL GAP REPORT WORKSPACE & 10-SECTION REPORT VIEW
// =====================================================

const SG_ROLE_ALIASES = {
    "full stack developer": "Full Stack Web Developer",
    "full stack development": "Full Stack Web Developer",
    "web developer": "Full Stack Web Developer",
    "application developer": "Software Developer",
    "software development": "Software Developer",
    "python development": "Python Developer",
    "data analytics": "Data Analyst",
    "ai / machine learning": "AI / ML Engineer",
    "ai/ml engineer": "AI / ML Engineer",
    "cyber security": "Cyber Security Analyst",
    "cyber security engineer": "Security Engineer",
    "cloud computing": "Cloud Engineer",
    "qa engineer": "Software Tester",
    "ui ux designer": "UI/UX Designer"
};

const sgState = {
    catalogRoles: [],
    skills: [],
    isSubmitting: false,
    lastReportData: null
};

function sgResolveCareerOption(rawCareer, availableRoles) {
    const clean = String(rawCareer || "").trim();
    if (!clean || clean === "Auto Recommend" || clean === "Not Sure") return "";
    const lower = clean.toLowerCase();
    const direct = availableRoles.find(r => r.toLowerCase() === lower);
    if (direct) return direct;
    const aliased = SG_ROLE_ALIASES[lower];
    if (aliased && availableRoles.includes(aliased)) return aliased;
    return "";
}

function sgNormalizeSkillsList(profile) {
    const rawSkills = Array.isArray(profile?.currentSkills) ? profile.currentSkills : [];
    const profMap = (profile?.skillProficiencies && typeof profile.skillProficiencies === "object")
        ? profile.skillProficiencies
        : {};

    const seen = new Map();
    rawSkills.forEach(item => {
        let name = "";
        let prof = "Unknown";
        if (item && typeof item === "object") {
            name = String(item.name || item.skill || item.title || "").trim();
            prof = String(item.proficiency || item.level || "Unknown").trim() || "Unknown";
        } else {
            name = String(item || "").trim();
        }
        if (!name || name === "[object Object]") return;

        const key = typeof cxCanon === "function" ? cxCanon(name) : name.toLowerCase();
        if (!key) return;
        const mappedProf = profMap[key] || profMap[name] || profMap[name.toLowerCase()] || prof;
        if (!seen.has(key)) {
            seen.set(key, { name: formatSkill(name), key, proficiency: mappedProf || "Unknown" });
        }
    });
    return Array.from(seen.values());
}

function sgRenderSkillPills() {
    const container = document.getElementById("sgSkillPills");
    if (!container) return;

    if (!sgState.skills.length) {
        container.innerHTML = `<p class="insight-muted">No skills added yet. You can add skills above or run a baseline report with zero skills.</p>`;
        return;
    }

    container.innerHTML = sgState.skills.map((item, idx) => `
        <span class="sg-skill-pill">
            <span>${escapeHTML(item.name)}</span>
            <select class="sg-skill-prof-select" data-sg-prof-idx="${idx}" aria-label="Proficiency for ${escapeHTML(item.name)}">
                ${["Unknown", "Beginner", "Intermediate", "Advanced"].map(lvl =>
                    `<option value="${lvl}" ${item.proficiency === lvl ? "selected" : ""}>${lvl}</option>`
                ).join("")}
            </select>
            <button type="button" class="sg-skill-remove" data-sg-remove-idx="${idx}" aria-label="Remove ${escapeHTML(item.name)}">&times;</button>
        </span>
    `).join("");

    container.querySelectorAll("[data-sg-prof-idx]").forEach(sel => {
        sel.addEventListener("change", function () {
            const idx = Number(this.getAttribute("data-sg-prof-idx"));
            if (sgState.skills[idx]) {
                sgState.skills[idx].proficiency = this.value;
            }
        });
    });

    container.querySelectorAll("[data-sg-remove-idx]").forEach(btn => {
        btn.addEventListener("click", function () {
            const idx = Number(this.getAttribute("data-sg-remove-idx"));
            sgState.skills.splice(idx, 1);
            sgRenderSkillPills();
        });
    });
}

function sgAddSkillsFromInput() {
    const input = document.getElementById("sgSkillInput");
    const profSelect = document.getElementById("sgSkillProf");
    const validation = document.getElementById("sgValidationMsg");
    if (!input) return;

    const raw = input.value.trim();
    if (!raw) {
        if (validation) validation.textContent = "Enter at least one skill name to add (e.g., Python, SQL).";
        return;
    }
    if (validation) validation.textContent = "";

    const chosenProf = profSelect ? profSelect.value : "Unknown";
    const parts = raw.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);

    parts.forEach(part => {
        const key = typeof cxCanon === "function" ? cxCanon(part) : part.toLowerCase();
        if (!key) return;
        const existing = sgState.skills.find(s => s.key === key);
        if (existing) {
            if (chosenProf !== "Unknown") {
                existing.proficiency = chosenProf;
            }
        } else {
            sgState.skills.push({
                name: typeof cxLabel === "function" ? cxLabel(key) : part,
                key,
                proficiency: chosenProf
            });
        }
    });

    input.value = "";
    sgRenderSkillPills();
}

async function renderSkillGapWorkspace(container) {
    const info = featureInfo.skills;
    const savedProfile = getResumeProfile();
    let planContext = null;
    try {
        planContext = JSON.parse(localStorage.getItem("careerBridgeCareerPlanContext") || "null");
    } catch (e) {
        planContext = null;
    }

    let availableRoles = Object.keys(careerSkills);
    try {
        const catalog = await cxLoadCatalog();
        if (catalog && Object.keys(catalog).length) {
            availableRoles = Object.keys(catalog).sort();
        }
    } catch (e) {
        availableRoles = Object.keys(careerSkills).sort();
    }
    sgState.catalogRoles = availableRoles;
    sgState.skills = sgNormalizeSkillsList(savedProfile);
    sgState.isSubmitting = false;

    const initialTarget =
        sgResolveCareerOption(savedProfile?.targetCareer, availableRoles) ||
        (savedProfile?.careerMatches?.length ? sgResolveCareerOption(getTargetCareer(savedProfile), availableRoles) : "") ||
        sgResolveCareerOption(planContext?.mappedCareer, availableRoles) ||
        "";

    const hasSaved = Boolean(savedProfile);
    const projectsCount = Array.isArray(savedProfile?.projects) ? savedProfile.projects.length : 0;
    const expCount = Array.isArray(savedProfile?.experience) ? savedProfile.experience.length : 0;

    container.innerHTML = `
        <div class="resume-feature">
            <div class="resume-header">
                <div class="feature-card-head">
                    <span class="feature-icon-box" aria-hidden="true">${cbIcon("skills", 24)}</span>
                    <div>
                        <h1>${escapeHTML(info.title)}</h1>
                        <p>Compare your current skills against target role requirements with a structured 10-section assessment and learning plan.</p>
                    </div>
                </div>
            </div>

            <div class="card">
                <div class="result-header-top">
                    <div>
                        <h2>${hasSaved ? "Career profile & skills" : "Enter your career target & skills"}</h2>
                        <p>${hasSaved
                            ? "Loaded from your saved resume analysis. You can adjust your target career or skills below before running the report."
                            : "Select your target role and add your current skills below, or upload your resume for automatic extraction."}</p>
                    </div>
                    <span class="chip ${hasSaved ? "chip-success" : "chip-neutral"}">${hasSaved ? "Resume connected" : "Manual input"}</span>
                </div>

                ${hasSaved ? `
                    <div class="profile-grid insight-note">
                        <div class="meta-tile">
                            <span>Degree</span>
                            <strong>${escapeHTML(savedProfile.degree || "Not detected")}</strong>
                        </div>
                        <div class="meta-tile">
                            <span>Branch</span>
                            <strong>${escapeHTML(savedProfile.branch || "Not detected")}</strong>
                        </div>
                        <div class="meta-tile">
                            <span>Evidence detected</span>
                            <strong>${projectsCount} projects · ${expCount} experience</strong>
                        </div>
                    </div>
                ` : `
                    <div class="alert alert-info insight-note">
                        <span>No saved resume profile found. You can still generate a complete Skill Gap Report below, or <button type="button" class="btn btn-ghost btn-sm" onclick="goToResumeAnalyzer()">upload your resume</button> first.</span>
                    </div>
                `}

                <div class="sg-controls-grid">
                    <div class="form-field">
                        <label for="sgTargetCareer">Target career role</label>
                        <select id="sgTargetCareer" class="select">
                            <option value="">Select a target career...</option>
                            ${availableRoles.map(r => `<option value="${escapeHTML(r)}" ${r === initialTarget ? "selected" : ""}>${escapeHTML(r)}</option>`).join("")}
                        </select>
                        <p class="field-help">Required. Determines the benchmark skills and roadmap for your report.</p>
                    </div>

                    <div class="form-field">
                        <label for="sgSkillInput">Current skills (optional proficiency)</label>
                        <div class="sg-skill-entry-row">
                            <input id="sgSkillInput" type="text" class="input" placeholder="e.g. Python, SQL, React.js, Git">
                            <select id="sgSkillProf" class="select" aria-label="Skill proficiency level">
                                <option value="Unknown">Proficiency: Unknown</option>
                                <option value="Beginner">Beginner</option>
                                <option value="Intermediate">Intermediate</option>
                                <option value="Advanced">Advanced</option>
                            </select>
                            <button type="button" id="sgAddSkillBtn" class="btn btn-secondary">Add skill</button>
                        </div>
                        <p class="field-help">Leave proficiency as Unknown if unsure — Career Bridge never guesses unverified skill levels.</p>
                    </div>
                </div>

                <div id="sgSkillPills" class="sg-skill-pills"></div>

                <p id="sgValidationMsg" class="field-error insight-note" role="alert" aria-live="polite"></p>

                <div class="insight-actions">
                    <button type="button" id="sgAnalyzeBtn" class="btn btn-primary">
                        Generate skill gap report
                    </button>
                    ${hasSaved ? `
                        <button type="button" id="sgResetBtn" class="btn btn-secondary">
                            Reset to saved resume
                        </button>
                    ` : ""}
                    <button type="button" class="btn btn-secondary" onclick="goToResumeAnalyzer()">
                        ${hasSaved ? "Change resume" : "Upload resume"}
                    </button>
                </div>
            </div>

            <div id="workspaceResult" class="resume-result" aria-live="polite"></div>
        </div>
    `;

    sgRenderSkillPills();

    const addBtn = document.getElementById("sgAddSkillBtn");
    const skillInput = document.getElementById("sgSkillInput");
    const analyzeBtn = document.getElementById("sgAnalyzeBtn");
    const resetBtn = document.getElementById("sgResetBtn");
    const careerSelect = document.getElementById("sgTargetCareer");

    if (addBtn) addBtn.addEventListener("click", sgAddSkillsFromInput);
    if (skillInput) {
        skillInput.addEventListener("keydown", function (e) {
            if (e.key === "Enter") {
                e.preventDefault();
                sgAddSkillsFromInput();
            }
        });
    }
    if (careerSelect) {
        careerSelect.addEventListener("change", function () {
            const msg = document.getElementById("sgValidationMsg");
            if (msg && this.value) msg.textContent = "";
        });
    }
    if (resetBtn) {
        resetBtn.addEventListener("click", function () {
            sgState.skills = sgNormalizeSkillsList(savedProfile);
            sgRenderSkillPills();
            if (careerSelect && initialTarget) careerSelect.value = initialTarget;
            const msg = document.getElementById("sgValidationMsg");
            if (msg) msg.textContent = "";
        });
    }
    if (analyzeBtn) {
        analyzeBtn.addEventListener("click", function () {
            runSkillGapAnalysis({ pushHistory: true });
        });
    }

    if (window.CareerBridgeNav) {
        window.CareerBridgeNav.onStateChange((evt) => {
            if (!container.isConnected) return;
            const resEl = document.getElementById("workspaceResult");
            if (!resEl) return;
            if (evt.subKey === "skill-gap-report" && sgState.lastReportData) {
                renderSkillGapReport(resEl, sgState.lastReportData);
                resEl.style.display = "block";
                if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                    window.cbUpdateFeatureBreadcrumb([{ label: "Detailed Report" }]);
                }
                resEl.scrollIntoView({ behavior: "smooth", block: "start" });
            } else {
                resEl.style.display = "none";
                if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                    window.cbUpdateFeatureBreadcrumb([]);
                }
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
        });
    }

    // Automatically run if a saved resume profile already has a resolved target career
    if (hasSaved && initialTarget) {
        runSkillGapAnalysis({ pushHistory: false });
    }
}

async function runSkillGapAnalysis(opts = {}) {
    const pushHistory = opts.pushHistory !== false;
    if (sgState.isSubmitting) return;

    const careerSelect = document.getElementById("sgTargetCareer");
    const validationMsg = document.getElementById("sgValidationMsg");
    const analyzeBtn = document.getElementById("sgAnalyzeBtn");
    const result = document.getElementById("workspaceResult");

    if (!result) return;

    const targetCareer = careerSelect ? careerSelect.value.trim() : "";

    if (!targetCareer) {
        if (validationMsg) {
            validationMsg.textContent = "Please select a target career role before generating your skill gap report.";
        }
        if (careerSelect) careerSelect.focus();
        return;
    }
    if (validationMsg) validationMsg.textContent = "";

    sgState.isSubmitting = true;
    if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.setAttribute("aria-busy", "true");
        analyzeBtn.textContent = "Generating report...";
    }

    const savedProfile = getResumeProfile() || {};
    let planContext = null;
    try {
        planContext = JSON.parse(localStorage.getItem("careerBridgeCareerPlanContext") || "null");
    } catch (e) {
        planContext = null;
    }

    const skillProficiencies = {};
    sgState.skills.forEach(s => {
        if (s.proficiency && s.proficiency !== "Unknown") {
            skillProficiencies[s.name] = s.proficiency;
        }
    });

    const requestProfile = {
        ...savedProfile,
        degree: savedProfile.degree || planContext?.education || "",
        branch: savedProfile.branch || "",
        currentSkills: sgState.skills.map(s => s.name),
        skillProficiencies,
        targetCareer
    };

    result.innerHTML = `
        <div class="analysis-loading" aria-live="polite">
            <h3>Generating your skill gap report</h3>
            <ul class="loading-steps">
                <li class="loading-step is-done">
                    <div class="loading-step-row">
                        ${cbIcon("check", 16, "loading-step-check")}
                        <span>Validating submitted skills (${sgState.skills.length}) and profile data</span>
                    </div>
                </li>
                <li class="loading-step is-active">
                    <div class="loading-step-row">
                        <span class="spinner" aria-hidden="true"></span>
                        <span>Evaluating gaps and building 10-section report for ${escapeHTML(targetCareer)}</span>
                    </div>
                    <div class="loading-bar-track"><div class="loading-bar-indeterminate"></div></div>
                </li>
                <li class="loading-step">
                    <div class="loading-step-row">
                        <span>Preparing roadmap, projects, and recommendations</span>
                    </div>
                </li>
            </ul>
            <p class="loading-note">Generating a structured report usually takes 5–15 seconds. Duplicate submissions are paused while this runs.</p>
            <div class="skeleton-grid" aria-hidden="true">
                <div class="skeleton-card"><div class="skeleton-line short"></div><div class="skeleton-line medium"></div><div class="skeleton-line"></div></div>
                <div class="skeleton-card"><div class="skeleton-line short"></div><div class="skeleton-line medium"></div><div class="skeleton-line"></div></div>
            </div>
        </div>
    `;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);

    try {
        const response = await cbFetch("/api/skill-gap", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                profile: requestProfile,
                targetCareer
            }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        const responseText = await response.text();
        let data = {};
        try {
            data = responseText ? JSON.parse(responseText) : {};
        } catch (parseErr) {
            throw new Error(`The server returned an unexpected response (${response.status}). Please try again.`);
        }

        if (!response.ok || !data.success) {
            throw new Error(data.message || `Skill gap analysis failed (HTTP ${response.status}).`);
        }

        const apiData = data.data;
        if (!apiData || !apiData.report || !apiData.report.section1CareerProfileSummary || !apiData.report.section2SkillGapOverview) {
            throw new Error("The generated report was incomplete. Please retry.");
        }

        sgState.lastReportData = apiData;
        result.style.display = "block";
        renderSkillGapReport(result, apiData);

        if (pushHistory && window.CareerBridgeNav) {
            window.CareerBridgeNav.pushSubState(
                "skill-gap-report",
                { view: "report" },
                buildCurrentFeatureUrl({ view: "report" }),
                "Detailed Report"
            );
            if (typeof window.cbUpdateFeatureBreadcrumb === "function") {
                window.cbUpdateFeatureBreadcrumb([{ label: "Detailed Report" }]);
            }
        }

        result.scrollIntoView({ behavior: "smooth", block: "start" });

    } catch (error) {
        clearTimeout(timeoutId);
        console.error("Skill Gap Analysis Error:", error);

        const friendlyMessage = error.name === "AbortError"
            ? "The request timed out while generating your Skill Gap Report. Please check your connection and try again."
            : (error.message || "Unable to generate your Skill Gap Report right now.");

        result.innerHTML = `
            <div class="error-box">
                <h3>Skill gap report could not be generated</h3>
                <p>${escapeHTML(friendlyMessage)}</p>
                <div class="insight-actions">
                    <button type="button" class="btn btn-primary" onclick="runSkillGapAnalysis()">Retry analysis</button>
                    <button type="button" class="btn btn-secondary" onclick="document.getElementById('sgTargetCareer')?.focus()">Review inputs</button>
                </div>
            </div>
        `;
    } finally {
        sgState.isSubmitting = false;
        if (analyzeBtn) {
            analyzeBtn.disabled = false;
            analyzeBtn.removeAttribute("aria-busy");
            analyzeBtn.textContent = "Generate skill gap report";
        }
    }
}

function sgStatusBadge(gapStatus, statusColor) {
    const colorMap = {
        green: "chip-success",
        amber: "chip-warning",
        red: "chip-danger",
        neutral: "chip-neutral"
    };
    const cls = colorMap[statusColor] || "chip-neutral";
    return `<span class="chip ${cls}">${escapeHTML(gapStatus || "Insufficient Information")}</span>`;
}

function renderSkillGapReport(container, data) {
    const r = data.report;
    const s1 = r.section1CareerProfileSummary || {};
    const s2 = r.section2SkillGapOverview || {};
    const s3 = r.section3StrengthsAndExistingSkills || {};
    const s4 = Array.isArray(r.section4MissingSkills) ? r.section4MissingSkills : [];
    const s5 = Array.isArray(r.section5SkillsRequiringImprovement) ? r.section5SkillsRequiringImprovement : [];
    const s6 = r.section6PersonalizedLearningRoadmap || {};
    const s7 = Array.isArray(r.section7RecommendedProjects) ? r.section7RecommendedProjects : [];
    const s8 = Array.isArray(r.section8ToolsAndTechnologies) ? r.section8ToolsAndTechnologies : [];
    const s9 = r.section9FinalRecommendations || {};
    const s10 = r.section10FinalCareerReadinessSummary || {};

    const pct = typeof data.matchPercentage === "number" ? data.matchPercentage : 0;
    const counts = s2.methodology?.counts || { meets: 0, needsImprovement: 0, insufficientInfo: 0, missing: 0, totalRequired: 0 };
    const rows = Array.isArray(s2.rows) ? s2.rows : [];

    const essentialMissing = s4.filter(m => m.classification === "Essential");
    const additionalMissing = s4.filter(m => m.classification !== "Essential");

    const renderList = (items, emptyMsg) => {
        const list = Array.isArray(items) ? items.filter(Boolean) : [];
        return list.length
            ? `<ul class="learning-list">${list.map(i => `<li>${escapeHTML(String(i))}</li>`).join("")}</ul>`
            : `<p class="insight-muted">${escapeHTML(emptyMsg)}</p>`;
    };

    const renderPhase = (phase, defaultTitle, openByDefault) => {
        if (!phase) return "";
        const blocks = [];
        if (Array.isArray(phase.concepts) && phase.concepts.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Foundational Concepts</h5>${renderList(phase.concepts, "")}</div>`);
        }
        if (Array.isArray(phase.skillsToLearnFirst) && phase.skillsToLearnFirst.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Skills to Learn First</h5>${renderList(phase.skillsToLearnFirst, "")}</div>`);
        }
        if (Array.isArray(phase.expectedOutcomes) && phase.expectedOutcomes.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Expected Learning Outcomes</h5>${renderList(phase.expectedOutcomes, "")}</div>`);
        }
        if (Array.isArray(phase.toolsAndTechnologies) && phase.toolsAndTechnologies.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Practical Tools &amp; Technologies</h5>${renderList(phase.toolsAndTechnologies, "")}</div>`);
        }
        if (Array.isArray(phase.importantConcepts) && phase.importantConcepts.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Important Concepts</h5>${renderList(phase.importantConcepts, "")}</div>`);
        }
        if (Array.isArray(phase.handsOnExercises) && phase.handsOnExercises.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Hands-On Exercises</h5>${renderList(phase.handsOnExercises, "")}</div>`);
        }
        if (Array.isArray(phase.advancedConcepts) && phase.advancedConcepts.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Advanced Concepts</h5>${renderList(phase.advancedConcepts, "")}</div>`);
        }
        if (Array.isArray(phase.industryTools) && phase.industryTools.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Industry-Relevant Tools</h5>${renderList(phase.industryTools, "")}</div>`);
        }
        if (Array.isArray(phase.practicalImplementation) && phase.practicalImplementation.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Practical Implementation</h5>${renderList(phase.practicalImplementation, "")}</div>`);
        }
        if (Array.isArray(phase.portfolioDevelopment) && phase.portfolioDevelopment.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Portfolio Development</h5>${renderList(phase.portfolioDevelopment, "")}</div>`);
        }
        if (Array.isArray(phase.relevantProjects) && phase.relevantProjects.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Relevant Projects</h5>${renderList(phase.relevantProjects, "")}</div>`);
        }
        if (Array.isArray(phase.interviewPreparation) && phase.interviewPreparation.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Interview Preparation</h5>${renderList(phase.interviewPreparation, "")}</div>`);
        }
        if (Array.isArray(phase.resumeAndCareerPrep) && phase.resumeAndCareerPrep.length) {
            blocks.push(`<div class="sg-phase-block"><h5>Resume &amp; Career Preparation</h5>${renderList(phase.resumeAndCareerPrep, "")}</div>`);
        }

        return `
            <details class="sg-phase-details" ${openByDefault ? "open" : ""}>
                <summary>
                    <span>${escapeHTML(phase.title || defaultTitle)}</span>
                    <span class="chip chip-neutral">${escapeHTML(phase.timelineEstimate || "Suggested estimate")}</span>
                </summary>
                <div class="sg-phase-body">
                    ${blocks.join("") || `<p class="insight-muted">No details returned for this phase.</p>`}
                </div>
            </details>
        `;
    };

    const renderMissingCards = (items) => items.map(m => `
        <div class="sg-detail-card">
            <div class="sg-detail-card-head">
                <h4>${escapeHTML(m.skill)}</h4>
                <div class="skills-container">
                    <span class="chip ${m.classification === "Essential" ? "chip-danger" : "chip-neutral"}">${escapeHTML(m.classification)}</span>
                    <span class="chip ${m.priority === "High" ? "chip-danger" : m.priority === "Medium" ? "chip-warning" : "chip-accent"}">${escapeHTML(m.priority)} Priority</span>
                </div>
            </div>
            <p class="sg-meta-row"><strong>Why it matters:</strong> ${escapeHTML(m.whyImportant)}</p>
            <p class="sg-meta-row"><strong>Professional usage:</strong> ${escapeHTML(m.whereUsedProfessionally)}</p>
            <p class="sg-meta-row"><strong>Expected outcome:</strong> ${escapeHTML(m.expectedLearningOutcome)}</p>
        </div>
    `).join("");

    container.innerHTML = `
        <div class="sg-report-shell">
            <!-- EXECUTIVE HEADER -->
            <div class="result-header">
                <div class="result-header-top">
                    <div>
                        <span class="result-label">Career Bridge Skill Gap Assessment</span>
                        <h2><span data-count-to="${pct}" data-count-suffix="%">${pct}%</span> role readiness for ${escapeHTML(data.targetCareer)}</h2>
                        <p>Evidence-based evaluation across ${counts.totalRequired} role requirements.</p>
                    </div>
                    <div class="skills-container">
                        <span class="chip ${data.dataSufficiency === "adequate" ? "chip-success" : "chip-warning"}">
                            ${data.dataSufficiency === "insufficient" ? "Limited profile data" : data.dataSufficiency === "limited" ? "Sparse profile data" : "Report complete"}
                        </span>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">
                            ${cbIcon("printer", 16)}
                            Print / Save PDF
                        </button>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="runSkillGapAnalysis()">
                            Regenerate
                        </button>
                    </div>
                </div>
                <div class="score-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                    <span class="score-bar-fill" data-fill-width="${pct}" style="transform:scaleX(${(pct / 100).toFixed(4)})"></span>
                </div>
                <div class="sg-summary-stats">
                    <div class="sg-stat-tile"><span>Meets requirement</span><strong>${counts.meets}</strong></div>
                    <div class="sg-stat-tile"><span>Needs improvement</span><strong>${counts.needsImprovement}</strong></div>
                    <div class="sg-stat-tile"><span>Insufficient info</span><strong>${counts.insufficientInfo}</strong></div>
                    <div class="sg-stat-tile"><span>Missing skills</span><strong>${counts.missing}</strong></div>
                </div>
                <p class="sg-methodology-note"><strong>Score methodology:</strong> ${escapeHTML(s2.methodology?.formula || "")}</p>
            </div>

            <!-- SECTION 1: CAREER PROFILE SUMMARY -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 1</span>
                <div class="section-heading">
                    <h3>Career Profile Summary</h3>
                    <p>Snapshot of your target career, submitted skills, and overall readiness context.</p>
                </div>
                <div class="profile-grid">
                    <div class="meta-tile">
                        <span>Selected career role</span>
                        <strong>${escapeHTML(s1.selectedCareer || data.targetCareer)}</strong>
                    </div>
                    <div class="meta-tile">
                        <span>Career target</span>
                        <strong>${escapeHTML(s1.careerTarget || data.targetCareer)}</strong>
                    </div>
                    <div class="meta-tile">
                        <span>Education / Background</span>
                        <strong>${escapeHTML([s1.profileContext?.degree, s1.profileContext?.branch].filter(v => v && v !== "Not provided").join(" · ") || "Not provided")}</strong>
                    </div>
                </div>
                <div class="sg-subdivider">
                    <h4 class="insight-sub">Current Skill Profile</h4>
                    <div class="skills-container">
                        ${Array.isArray(s1.currentSkillProfile) && s1.currentSkillProfile.length
                            ? s1.currentSkillProfile.map(sk => `<span class="skill-tag">${escapeHTML(sk.skill)} · <small>${escapeHTML(sk.knownProficiency)}</small></span>`).join("")
                            : `<p class="insight-muted">No existing skills were submitted. The report treats all required skills as starting points to learn.</p>`}
                    </div>
                    <p class="insight-note">${escapeHTML(s1.currentSkillProfileSummary || "")}</p>
                </div>
                <div class="sg-subdivider">
                    <h4 class="insight-sub">Overall Analysis Summary</h4>
                    <p>${escapeHTML(s1.overallAnalysisSummary || "")}</p>
                </div>
                <div class="sg-subdivider">
                    <h4 class="insight-sub">Important Observations</h4>
                    ${renderList(s1.importantObservations, "No additional observations.")}
                </div>
            </section>

            <!-- SECTION 2: SKILL GAP OVERVIEW -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 2</span>
                <div class="section-heading">
                    <h3>Skill Gap Overview</h3>
                    <p>Structured comparison against ${escapeHTML(data.targetCareer)} requirements. Proficiency is only shown when supported by your submitted data.</p>
                </div>
                <div class="sg-table-wrap">
                    <table class="sg-table">
                        <thead>
                            <tr>
                                <th>Skill</th>
                                <th>Importance</th>
                                <th>Current Status</th>
                                <th>Required Level</th>
                                <th>Gap Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows.length ? rows.map(row => `
                                <tr>
                                    <td>
                                        <strong>${escapeHTML(row.skill)}</strong>
                                        <span class="sg-cell-note">${escapeHTML(row.evidenceNote || "")}</span>
                                    </td>
                                    <td>${escapeHTML(row.importance || "Core")}</td>
                                    <td>${escapeHTML(row.currentStatus)}</td>
                                    <td>${escapeHTML(row.requiredLevel)}</td>
                                    <td>${sgStatusBadge(row.gapStatus, row.statusColor)}</td>
                                </tr>
                            `).join("") : `<tr><td colspan="5">No role requirement rows available.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </section>

            <!-- SECTION 3: STRENGTHS AND EXISTING SKILLS -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 3</span>
                <div class="section-heading">
                    <h3>Strengths and Existing Skills</h3>
                    <p>Skills you already bring to the table and why they matter for ${escapeHTML(data.targetCareer)}.</p>
                </div>
                <p>${escapeHTML(s3.overview || "")}</p>
                ${Array.isArray(s3.matchingStrengths) && s3.matchingStrengths.length ? `
                    <div class="sg-cards-grid insight-note">
                        ${s3.matchingStrengths.map(st => `
                            <div class="sg-detail-card">
                                <div class="sg-detail-card-head">
                                    <h4>${escapeHTML(st.skill)}</h4>
                                    <span class="chip chip-success">Matching strength</span>
                                </div>
                                <p class="sg-meta-row">${escapeHTML(st.whyValuable)}</p>
                            </div>
                        `).join("")}
                    </div>
                ` : `<p class="insight-muted insight-note">No matching strengths for this role were detected in your current input yet.</p>`}
                <div class="sg-subdivider">
                    <h4 class="insight-sub">Foundational Areas</h4>
                    ${renderList(s3.foundationalAreas, "Start by building the core foundations listed in Section 4.")}
                </div>
                ${Array.isArray(s3.extraUserSkills) && s3.extraUserSkills.length ? `
                    <div class="sg-subdivider">
                        <h4 class="insight-sub">Additional Skills in Your Profile</h4>
                        <div class="skills-container">
                            ${s3.extraUserSkills.map(sk => `<span class="skill-tag">${escapeHTML(sk)}</span>`).join("")}
                        </div>
                    </div>
                ` : ""}
            </section>

            <!-- SECTION 4: MISSING SKILLS -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 4</span>
                <div class="section-heading">
                    <h3>Missing Skills</h3>
                    <p>Skills required for ${escapeHTML(data.targetCareer)} not yet present in your profile, separated into essential and additional skills.</p>
                </div>
                ${s4.length ? `
                    ${essentialMissing.length ? `
                        <h4 class="insight-sub">Essential Missing Skills</h4>
                        <div class="sg-cards-grid">${renderMissingCards(essentialMissing)}</div>
                    ` : ""}
                    ${additionalMissing.length ? `
                        <h4 class="insight-sub">Optional / Additional Skills</h4>
                        <div class="sg-cards-grid">${renderMissingCards(additionalMissing)}</div>
                    ` : ""}
                ` : `<div class="alert alert-success"><span>You cover every required skill in our ${escapeHTML(data.targetCareer)} benchmark!</span></div>`}
            </section>

            <!-- SECTION 5: SKILLS REQUIRING IMPROVEMENT -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 5</span>
                <div class="section-heading">
                    <h3>Skills Requiring Improvement</h3>
                    <p>Existing skills that need deeper mastery or verified evidence to meet the role expectation.</p>
                </div>
                ${s5.length ? `
                    <div class="sg-cards-grid">
                        ${s5.map(imp => `
                            <div class="sg-detail-card">
                                <div class="sg-detail-card-head">
                                    <h4>${escapeHTML(imp.skill)}</h4>
                                    <span class="chip ${imp.currentKnownProficiency === "Unknown" && imp.gapStatus === "Insufficient Information" ? "chip-neutral" : "chip-warning"}">
                                        ${escapeHTML(imp.currentKnownProficiency)} &rarr; ${escapeHTML(imp.expectedProficiency)}
                                    </span>
                                </div>
                                <p class="sg-meta-row"><strong>Current known proficiency:</strong> ${escapeHTML(imp.currentKnownProficiency)} · <strong>Expected:</strong> ${escapeHTML(imp.expectedProficiency)}</p>
                                <p class="sg-meta-row"><strong>What to improve:</strong> ${escapeHTML(imp.whatToImprove)}</p>
                                <div class="sg-phase-block">
                                    <h5>Practical ways to improve</h5>
                                    ${renderList(imp.practicalWaysToImprove, "Practice with hands-on role-relevant exercises.")}
                                </div>
                            </div>
                        `).join("")}
                    </div>
                ` : `<p class="insight-muted">None of your existing matched skills are currently flagged below expected proficiency.</p>`}
            </section>

            <!-- SECTION 6: PERSONALIZED LEARNING ROADMAP -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 6</span>
                <div class="section-heading">
                    <h3>Personalized Learning Roadmap</h3>
                    <p>${escapeHTML(s6.timelineBasis || "Suggested estimates based on your current profile and missing skills.")}</p>
                </div>
                <div class="sg-report-shell">
                    ${renderPhase(s6.phase1Fundamentals, "Phase 1 – Fundamentals", true)}
                    ${renderPhase(s6.phase2Intermediate, "Phase 2 – Intermediate Skills", false)}
                    ${renderPhase(s6.phase3Advanced, "Phase 3 – Advanced Skills", false)}
                    ${renderPhase(s6.phase4JobReadiness, "Phase 4 – Job Readiness", false)}
                </div>
            </section>

            <!-- SECTION 7: RECOMMENDED PROJECTS -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 7</span>
                <div class="section-heading">
                    <h3>Recommended Projects</h3>
                    <p>Practical projects tailored to bridge your missing skills for ${escapeHTML(data.targetCareer)}.</p>
                </div>
                <div class="sg-cards-grid">
                    ${s7.map(proj => `
                        <div class="sg-detail-card">
                            <h4>${escapeHTML(proj.title)}</h4>
                            <p>${escapeHTML(proj.description)}</p>
                            <div class="skills-container">
                                ${(proj.skillsCovered || []).map(sk => `<span class="chip chip-accent">${escapeHTML(sk)}</span>`).join("")}
                                ${(proj.technologiesInvolved || []).map(tech => `<span class="skill-tag">${escapeHTML(tech)}</span>`).join("")}
                            </div>
                            <p class="sg-meta-row"><strong>Expected outcome:</strong> ${escapeHTML(proj.expectedLearningOutcome)}</p>
                        </div>
                    `).join("")}
                </div>
            </section>

            <!-- SECTION 8: TOOLS AND TECHNOLOGIES -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 8</span>
                <div class="section-heading">
                    <h3>Tools and Technologies</h3>
                    <p>Core tools, platforms, and technologies used in ${escapeHTML(data.targetCareer)} roles.</p>
                </div>
                <div class="sg-cards-grid">
                    ${s8.map(tool => `
                        <div class="sg-detail-card">
                            <div class="sg-detail-card-head">
                                <h4>${escapeHTML(tool.name)}</h4>
                                <span class="chip chip-neutral">${escapeHTML(tool.category)}</span>
                            </div>
                            <p class="sg-meta-row">${escapeHTML(tool.whyItMatters)}</p>
                        </div>
                    `).join("")}
                </div>
            </section>

            <!-- SECTION 9: FINAL RECOMMENDATIONS -->
            <section class="analysis-section">
                <span class="sg-section-num">Section 9</span>
                <div class="section-heading">
                    <h3>Final Recommendations</h3>
                    <p>Prioritized next steps and preparation guidance.</p>
                </div>
                <div class="sg-cards-grid">
                    <div class="sg-detail-card">
                        <h4>Most Important Skills to Learn First</h4>
                        ${renderList(s9.learnFirst, "No immediate missing skills.")}
                    </div>
                    <div class="sg-detail-card">
                        <h4>Immediate Next Steps</h4>
                        ${renderList(s9.immediateNextSteps, "Review your roadmap and start Phase 1.")}
                    </div>
                    <div class="sg-detail-card">
                        <h4>Recommended Learning Order</h4>
                        <ol class="learning-list">${(s9.recommendedLearningOrder || []).map(x => `<li>${escapeHTML(String(x))}</li>`).join("")}</ol>
                    </div>
                    <div class="sg-detail-card">
                        <h4>Career Preparation &amp; Key Focus Areas</h4>
                        ${renderList([...(s9.careerPreparationSuggestions || []), ...(s9.keyFocusAreas || [])], "Build projects and practice interviews.")}
                    </div>
                </div>
            </section>

            <!-- SECTION 10: FINAL CAREER READINESS SUMMARY -->
            <section class="career-advice-box">
                <span class="result-label">Section 10 · Final Career Readiness Summary</span>
                <h3>${pct}% Readiness for ${escapeHTML(data.targetCareer)}</h3>
                <p>${escapeHTML(s10.conclusion || "")}</p>

                <div class="sg-cards-grid insight-note">
                    <div class="sg-detail-card">
                        <h4>Current Strengths</h4>
                        ${renderList(s10.currentStrengths, "Developing foundational readiness.")}
                    </div>
                    <div class="sg-detail-card">
                        <h4>Most Important Skill Gaps</h4>
                        ${renderList(s10.mostImportantGaps, "No critical missing core skills.")}
                    </div>
                    <div class="sg-detail-card">
                        <h4>Learning Priorities</h4>
                        ${renderList(s10.learningPriorities, "Focus on deepening project experience.")}
                    </div>
                    <div class="sg-detail-card">
                        <h4>What to Do Next</h4>
                        ${renderList(s10.nextActions, "Start Phase 1 and build a portfolio project.")}
                    </div>
                </div>

                <div class="insight-actions">
                    <button type="button" class="btn btn-primary" onclick="window.location.href='feature.html?feature=roadmap'">
                        Open learning roadmap
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="window.scrollTo({ top: 0, behavior: 'smooth' })">
                        Generate new analysis
                    </button>
                </div>
            </section>
        </div>
    `;
}
