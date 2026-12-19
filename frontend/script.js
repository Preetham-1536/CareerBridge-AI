// ======================================================
// CAREERBRIDGE - MAIN SCRIPT
// ======================================================

window.cbApiFetch = function cbApiFetch(url, options = {}) {
    const token = localStorage.getItem("careerBridgeAuthToken") || "";
    const headers = new Headers(options.headers || {});
    if (token && !headers.has("Authorization")) {
        headers.set("Authorization", "Bearer " + token);
    }
    return window.cbTransportFetch(url, { ...options, headers });
};

function showLaunchQuoteSplash() {
    try {
        if (sessionStorage.getItem("cbLaunchQuoteShown") === "1") return;
        sessionStorage.setItem("cbLaunchQuoteShown", "1");
    } catch {
        // ignore storage restrictions
    }

    const overlay = document.createElement("div");
    overlay.className = "cb-launch-splash";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-label", "Welcome to Career Bridge");
    overlay.innerHTML = `
        <div class="cb-launch-inner">
            <div class="cb-launch-brand">
                <span class="logo-icon" aria-hidden="true">CB</span>
                <span>Career Bridge</span>
            </div>
            <p class="cb-launch-quote">Don't Just Find a Job. Build Your Career.</p>
        </div>
    `;

    const dismiss = () => {
        if (!overlay.isConnected || overlay.classList.contains("is-leaving")) return;
        overlay.classList.add("is-leaving");
        setTimeout(() => overlay.remove(), 380);
    };

    overlay.addEventListener("click", dismiss);
    document.addEventListener("keydown", function onKey(e) {
        if (e.key === "Escape") {
            document.removeEventListener("keydown", onKey);
            dismiss();
        }
    });

    document.body.appendChild(overlay);
    setTimeout(dismiss, 1450);
}


// ======================================================
// 1. AUTHENTICATION NAVIGATION
// ======================================================

function openLogin() {
    window.location.href = "login.html";
}

function openSignup() {
    window.location.href = "signup.html";
}


// ======================================================
// 2. FEATURE NAVIGATION
// ======================================================

function openCareerFeature(feature) {
    window.location.href = "feature.html?feature=" + feature;
}

function openFeature(feature) {
    window.location.href = "feature.html?feature=" + feature;
}


// ======================================================
// 3. CAREER ANALYSIS
// ======================================================

function startCareerAnalysis() {

    // Open real resume analysis page
    openCareerFeature("resume");
}


// ======================================================
// 4. SCROLL TO FEATURES
// ======================================================

function scrollToFeatures() {

    const features = document.getElementById("features");

    if (features) {

        features.scrollIntoView({
            behavior: "smooth"
        });

    }
}


// ======================================================
// 5. PROFILE / LOGIN STATE
// ======================================================

function loadUserProfile() {

    const navActions = document.getElementById("navActions");

    if (!navActions) {
        return;
    }

    const loggedIn =
        localStorage.getItem("careerBridgeLoggedIn");

    const currentUser =
        localStorage.getItem("careerBridgeCurrentUser");


    // User is NOT logged in
    if (
        loggedIn !== "true" ||
        !currentUser
    ) {

        navActions.innerHTML = `

            <button
                type="button"
                class="btn btn-ghost btn-sm"
                onclick="openLogin()"
            >
                Sign in
            </button>

            <button
                type="button"
                class="btn btn-primary btn-sm"
                onclick="openSignup()"
            >
                Create account
            </button>

        `;

        return;
    }


    // User is logged in

    let user;

    try {

        user = JSON.parse(currentUser);

    } catch (error) {

        localStorage.removeItem("careerBridgeLoggedIn");
        localStorage.removeItem("careerBridgeCurrentUser");

        return;
    }


    const name =
        user.name || "User";

    const email =
        user.email || "";


    // Create initials
    const words =
        name.trim().split(/\s+/);

    let initials = "";

    if (words.length >= 2) {

        initials =
            words[0].charAt(0) +
            words[1].charAt(0);

    } else {

        initials =
            name.charAt(0);

    }

    initials =
        initials.toUpperCase();


    const iconSvg = (name, size) =>
        window.CareerBridgeIcons ? window.CareerBridgeIcons.get(name, size) : "";

    // Replace Sign in + Create account
    navActions.innerHTML = `

        <div class="user-profile">

            <button
                type="button"
                class="user-profile-btn"
                aria-haspopup="menu"
                onclick="toggleUserMenu()"
            >

                <span class="user-avatar">
                    ${initials}
                </span>

                <span class="user-name">
                    ${name}
                </span>

                ${iconSvg("chevronDown", 16)}

            </button>


            <div
                class="user-menu"
                id="userMenu"
                role="menu"
            >

                <!-- USER HEADER -->

                <div class="user-menu-header">

                    <div class="menu-avatar">
                        ${initials}
                    </div>

                    <div>

                        <div class="menu-user-name">
                            ${name}
                        </div>

                        <div class="menu-user-email">
                            ${email}
                        </div>

                    </div>

                </div>


                <div class="menu-line"></div>


                <!-- PROFILE -->

                <button
                    type="button"
                    role="menuitem"
                    class="menu-item"
                    onclick="openProfile()"
                >

                    ${iconSvg("profile", 16)}

                    <span>
                        Profile
                    </span>

                </button>


                <!-- SETTINGS -->

                <button
                    type="button"
                    role="menuitem"
                    class="menu-item"
                    onclick="openSettings()"
                >

                    ${iconSvg("settings", 16)}

                    <span>
                        Settings
                    </span>

                </button>


                <div class="menu-line"></div>


                <!-- SIGN OUT -->

                <button
                    type="button"
                    role="menuitem"
                    class="logout-item"
                    onclick="logoutUser()"
                >

                    ${iconSvg("logout", 16)}

                    <span>
                        Sign out
                    </span>

                </button>

            </div>

        </div>

    `;
}


// ======================================================
// 6. PROFILE DROPDOWN
// ======================================================

function toggleUserMenu() {

    const menu =
        document.getElementById("userMenu");

    if (!menu) {
        return;
    }

    menu.classList.toggle("show");
}


// ======================================================
// 7. CLOSE PROFILE MENU WHEN CLICKING OUTSIDE
// ======================================================

document.addEventListener(
    "click",
    function (event) {

        const profile =
            document.querySelector(".user-profile");

        const menu =
            document.getElementById("userMenu");


        if (
            profile &&
            menu &&
            !profile.contains(event.target)
        ) {

            menu.classList.remove("show");

        }

    }
);


// ======================================================
// 8. PROFILE PAGE
// ======================================================

function openProfile() {

    window.location.href = "profile.html";

}

// ======================================================
// 9. SETTINGS
// ======================================================

function openSettings() {
    window.location.href = "settings.html";
}


// ======================================================
// 10. LOGOUT
// ======================================================

function logoutUser() {

    localStorage.removeItem(
        "careerBridgeLoggedIn"
    );

    localStorage.removeItem(
        "careerBridgeCurrentUser"
    );

    // Return to homepage
    window.location.href = "/";
}


// ======================================================
// 11. FEATURE INFORMATION
// ======================================================

const featureData = {

    shortlist: {

        icon: "",

        title:
            "Shortlist review",

        text:
            "Career Bridge analyzes your profile against your target roles. " +
            "It identifies missing technical skills, weak project areas, " +
            "resume gaps and other areas you can improve before applying."

    },


    nextskill: {

        icon: "",

        title:
            "Next skill planner",

        text:
            "Career Bridge prioritizes the next skill based on your " +
            "target career, existing skills and identified skill gaps."

    },


    truth: {

        icon: "",

        title:
            "Resume question prep",

        text:
            "Career Bridge converts the skills and projects mentioned " +
            "in your resume into interview questions so you can prepare " +
            "to explain the work you actually know."

    },


    simulation: {

        icon: "",

        title:
            "Career path simulator",

        text:
            "Choose a target role and simulate your journey from your " +
            "current skill level to career readiness."

    }

};


// ======================================================
// 12. FEATURE MODAL
// ======================================================

function showFeature(featureName) {

    const feature =
        featureData[featureName];

    if (!feature) {
        return;
    }


    const modal =
        document.getElementById("featureModal");

    const modalTitle =
        document.getElementById("modalTitle");

    const modalText =
        document.getElementById("modalText");

    const modalIcon =
        document.getElementById("modalIcon");


    if (!modal) {
        return;
    }


    if (modalIcon) {
        modalIcon.textContent =
            feature.icon;
    }

    if (modalTitle) {
        modalTitle.textContent =
            feature.title;
    }

    if (modalText) {
        modalText.textContent =
            feature.text;
    }


    modal.classList.add("active");

    document.body.style.overflow =
        "hidden";
}


// ======================================================
// 13. CLOSE MODAL
// ======================================================

function closeModal() {

    const modal =
        document.getElementById("featureModal");

    if (!modal) {
        return;
    }

    modal.classList.remove("active");

    document.body.style.overflow =
        "";
}


// ======================================================
// 14. CAREER ANALYSIS FORM
// ======================================================

function analyzeCareer() {

    const education =
        document.getElementById("education");

    const year =
        document.getElementById("year");

    const domain =
        document.getElementById("domain");

    const goal =
        document.getElementById("goal");


    if (
        !education ||
        !year ||
        !domain ||
        !goal
    ) {
        return;
    }


    if (
        !education.value ||
        !year.value ||
        !domain.value ||
        !goal.value
    ) {
        const err3 = document.getElementById("step3Error");
        if (err3) {
            err3.textContent = "Please select your education, year, domain, and goal.";
        } else {
            alert("Please select all career details.");
        }
        return;
    }

    const err3Clear = document.getElementById("step3Error");
    if (err3Clear) err3Clear.textContent = "";

    const result =
        document.getElementById(
            "careerResult"
        );


    if (!result) {
        return;
    }


    let steps = [];


    if (
        domain.value ===
        "Software Development"
    ) {

        steps = ["Software Development", "Programming", "DSA", "Projects", "Internship", "Placement"];

    }

    else if (
        domain.value ===
        "Full Stack Development"
    ) {

        steps = ["Full Stack Development", "JavaScript", "React", "Node.js", "MongoDB", "Projects", "Internship"];

    }

    else if (
        domain.value ===
        "Python Development"
    ) {

        steps = ["Python Development", "Python", "DSA", "SQL", "APIs", "Projects"];

    }

    else if (
        domain.value ===
        "Data Analytics"
    ) {

        steps = ["Data Analytics", "Python", "SQL", "Excel", "Statistics", "Power BI"];

    }

    else if (
        domain.value ===
        "AI / Machine Learning"
    ) {

        steps = ["Machine Learning", "Python", "Mathematics", "Statistics", "ML Models", "Projects"];

    }

    else if (
        domain.value ===
        "Cyber Security"
    ) {

        steps = ["Cyber Security", "Networking", "Linux", "Security Fundamentals", "Tools", "Projects"];

    }

    else if (
        domain.value ===
        "Cloud Computing"
    ) {

        steps = ["Cloud Computing", "Linux", "Networking", "Cloud Fundamentals", "AWS or Azure", "Projects"];

    }

    else {

        steps = ["Explore technology domains", "Pick one core language", "Build small projects"];

    }


    if (typeof showCareerStep === "function") {
        showCareerStep("result", { pushHistory: true });
    } else {
        result.classList.remove("hidden");
    }


    const directionElement =
        document.getElementById(
            "careerDirection"
        );


    if (directionElement) {

        directionElement.innerHTML = `
            <p><strong>Suggested sequence:</strong></p>
            <div class="skills-container insight-note">
                ${steps.map((step, i) => `<span class="chip ${i === 0 ? "chip-accent" : ""}">${i + 1}. ${step}</span>`).join("")}
            </div>
        `;

    }


    const careerPlanDomainMap = {
        "Software Development": "Software Developer",
        "Full Stack Development": "Full Stack Web Developer",
        "Python Development": "Python Developer",
        "Data Analytics": "Data Analyst",
        "AI / Machine Learning": "AI / ML Engineer",
        "Cyber Security": "Cyber Security Analyst",
        "Cloud Computing": "Cloud Engineer"
    };

    try {
        localStorage.setItem("careerBridgeCareerPlanContext", JSON.stringify({
            education: education.value,
            year: year.value,
            domain: domain.value,
            goal: goal.value,
            mappedCareer: careerPlanDomainMap[domain.value] || "",
            updatedAt: new Date().toISOString()
        }));
    } catch (e) {
        console.warn("Could not save career plan context:", e);
    }

    result.scrollIntoView({
        behavior: "smooth"
    });
}


// ======================================================
// 15. SKILL GAP
// ======================================================

function showSkillGap() {
    const domain = document.getElementById("domain");
    const education = document.getElementById("education");
    const year = document.getElementById("year");
    const goal = document.getElementById("goal");

    if (domain && domain.value) {
        const careerPlanDomainMap = {
            "Software Development": "Software Developer",
            "Full Stack Development": "Full Stack Web Developer",
            "Python Development": "Python Developer",
            "Data Analytics": "Data Analyst",
            "AI / Machine Learning": "AI / ML Engineer",
            "Cyber Security": "Cyber Security Analyst",
            "Cloud Computing": "Cloud Engineer"
        };
        try {
            localStorage.setItem("careerBridgeCareerPlanContext", JSON.stringify({
                education: education ? education.value : "",
                year: year ? year.value : "",
                domain: domain.value,
                goal: goal ? goal.value : "",
                mappedCareer: careerPlanDomainMap[domain.value] || "",
                updatedAt: new Date().toISOString()
            }));
        } catch (e) {
            // ignore storage errors
        }
    }

    openCareerFeature("skills");
}


// ======================================================
// 16. NEXT ACTION
// ======================================================

function startNextAction() {

    openCareerFeature("roadmap");
}


// ======================================================
// 17. ROADMAP
// ======================================================

function generateRoadmap() {

    openCareerFeature("roadmap");
}


// ======================================================
// 18. JOBS
// ======================================================

function findJobs() {

    openCareerFeature("jobs");
}


// ======================================================
// 19. INTERNSHIPS
// ======================================================

function findInternships() {

    openCareerFeature("internships");
}


// ======================================================
// 20. PROJECT IDEAS
// ======================================================

function getProjectIdeas() {

    alert(
        "Career Bridgeject Recommendation\n\n" +
        "Build projects related to your target role."
    );
}


// ======================================================
// 21. RESUME
// ======================================================

function improveResume() {

    openCareerFeature("resume");
}


// ======================================================
// 22. INTERVIEW
// ======================================================

function startInterview() {

    openCareerFeature("interview");
}


// ======================================================
// 23. HOME
// ======================================================

function goHome() {
    window.location.href = "index.html";
}


function goBackHome() {
    if (window.CareerBridgeNav && typeof window.CareerBridgeNav.back === "function") {
        window.CareerBridgeNav.back();
        return;
    }
    window.location.href = "index.html";
}


// ======================================================
// 24. FEATURE CARD SETUP
// ======================================================

function setupCareerFeatureCards() {

    const cards =
        document.querySelectorAll(
            ".feature-card"
        );


    if (!cards.length) {
        return;
    }


    const featureNames = [

        "resume",
        "jobs",
        "skills",
        "roadmap",
        "internships",
        "interview"

    ];


    cards.forEach(
        function (card, index) {

            if (!featureNames[index]) {
                return;
            }


            card.style.cursor =
                "pointer";


            card.addEventListener(
                "click",
                function () {

                    openCareerFeature(
                        featureNames[index]
                    );

                }
            );

        }
    );
}


// ======================================================
// 25. SCROLL REVEAL
// ======================================================

function setupScrollReveal() {
    // Handled by motion.js IntersectionObserver.
}


// ======================================================
// 26. PRIMARY BUTTON HOVER
// ======================================================

function setupButtonEffects() {

    const buttons =
        document.querySelectorAll(
            ".primary-btn"
        );


    buttons.forEach(
        function (button) {

            button.addEventListener(
                "mouseenter",
                function () {

                    this.style.transform =
                        "translateY(-3px)";

                }
            );


            button.addEventListener(
                "mouseleave",
                function () {

                    this.style.transform =
                        "";

                }
            );

        }
    );
}


// ======================================================
// 27. MODAL OUTSIDE CLICK
// ======================================================

function setupModal() {

    const modal =
        document.getElementById(
            "featureModal"
        );


    if (!modal) {
        return;
    }


    modal.addEventListener(
        "click",
        function (event) {

            if (
                event.target === modal
            ) {

                closeModal();

            }

        }
    );
}


// ======================================================
// 28. ESCAPE KEY
// ======================================================

function setupKeyboard() {

    document.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key === "Escape"
            ) {

                closeModal();

                const menu =
                    document.getElementById(
                        "userMenu"
                    );

                if (menu) {
                    menu.classList.remove(
                        "show"
                    );
                }

                const nav = document.getElementById("primaryNav");
                const toggle = document.getElementById("navToggle");
                if (nav && nav.classList.contains("is-open")) {
                    nav.classList.remove("is-open");
                    if (toggle) toggle.setAttribute("aria-expanded", "false");
                }

            }

        }
    );
}

function setupMobileNav() {
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("primaryNav");
    if (!toggle || !nav || toggle.dataset.navWired === "1") return;
    toggle.dataset.navWired = "1";

    toggle.addEventListener("click", function () {
        const open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
            nav.classList.remove("is-open");
            toggle.setAttribute("aria-expanded", "false");
        });
    });
}


// ======================================================
// 29. PAGE INITIALIZATION
// ======================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        // Launch welcome quote transition (non-blocking, once per session)
        showLaunchQuoteSplash();

        // Mobile navigation drawer toggle
        setupMobileNav();

        // Login / Profile
        loadUserProfile();


        // Feature cards
        setupCareerFeatureCards();


        // Scroll animations
        setupScrollReveal();


        // Button effects
        setupButtonEffects();


        // Modal
        setupModal();


        // Keyboard
        setupKeyboard();


        console.log(
            "Career Bridge loaded successfully."
        );

    }
);

/* ==========================================
   CAREERBRIDGE - ADDITIONAL FEATURE SUPPORT
   Existing script.js code ni preserve cheyyi
   ========================================== */

(function () {
    // Feature page open cheyyadaniki
    if (typeof window.openCareerFeature !== "function") {
        window.openCareerFeature = function (feature) {
            window.location.href =
                "feature.html?feature=" + encodeURIComponent(feature);
        };
    }

    // Features section ki scroll cheyyadaniki
    if (typeof window.scrollToFeatures !== "function") {
        window.scrollToFeatures = function () {
            const section = document.getElementById("features");

            if (section) {
                section.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        };
    }

    // Career analysis start cheyyadaniki
    if (typeof window.startCareerAnalysis !== "function") {
        window.startCareerAnalysis = function () {
            window.openCareerFeature("resume");
        };
    }

    // Additional feature information
    if (typeof window.showFeature !== "function") {
        window.showFeature = function (feature) {
            const featureDetails = {
                shortlist: {
                    title: "Shortlist review",
                    text: "Review your resume, skills and target job requirements to identify improvement areas."
                },
                nextskill: {
                    title: "Next skill planner",
                    text: "Identify the next skills to learn based on your career goal."
                },
                truth: {
                    title: "Resume question prep",
                    text: "Prepare to explain the skills and projects mentioned in your resume."
                },
                simulation: {
                    title: "Career path simulator",
                    text: "Explore steps that can help you progress towards your target role."
                }
            };

            const details = featureDetails[feature];

            if (!details) {
                return;
            }

            const modal = document.getElementById("featureModal");
            const title = document.getElementById("modalTitle");
            const message = document.getElementById("modalText");

            if (modal && title && message) {
                title.textContent = details.title;
                message.textContent = details.text;
                modal.classList.add("show");
            } else {
                alert(details.title + "\n\n" + details.text);
            }
        };
    }

    // Modal close
    if (typeof window.closeModal !== "function") {
        window.closeModal = function () {
            const modal = document.getElementById("featureModal");

            if (modal) {
                modal.classList.remove("show");
            }
        };
    }
})();
