// ============================================================
// CAREERBRIDGE - SKILL GAP ENGINE & AI REPORT VALIDATOR
// Deterministic skill normalization, matching, evidence-based
// readiness scoring, structured AI schema, and strict validation.
// ============================================================

const PROFICIENCY_RANK = {
    none: 0,
    unknown: 0,
    beginner: 1,
    basic: 1,
    intermediate: 2,
    advanced: 3,
    expert: 3
};

const PROFICIENCY_LABEL = {
    none: "None",
    unknown: "Unknown",
    beginner: "Beginner",
    basic: "Basic",
    intermediate: "Intermediate",
    advanced: "Advanced",
    expert: "Advanced"
};

const IMPORTANCE_WEIGHT = {
    Essential: 2.0,
    Important: 1.5,
    Recommended: 1.0
};

// Canonical aliases for normalization (lowercase key -> canonical skill key)
const SKILL_ALIASES = {
    "node.js": "node",
    "nodejs": "node",
    "node js": "node",
    "react.js": "react",
    "reactjs": "react",
    "react js": "react",
    "express.js": "express",
    "expressjs": "express",
    "express js": "express",
    "vue.js": "vue",
    "vuejs": "vue",
    "angular.js": "angular",
    "angularjs": "angular",
    "next.js": "nextjs",
    "next js": "nextjs",
    "js": "javascript",
    "ecmascript": "javascript",
    "es6": "javascript",
    "ts": "typescript",
    "py": "python",
    "python3": "python",
    "python 3": "python",
    "cpp": "c++",
    "c plus plus": "c++",
    "c#": "c#",
    "csharp": "c#",
    "ml": "machine learning",
    "dl": "deep learning",
    "ai": "artificial intelligence",
    "nlp": "natural language processing",
    "cv": "computer vision",
    "dsa": "data structures",
    "ds": "data structures",
    "data structure": "data structures",
    "algo": "algorithms",
    "algorithm": "algorithms",
    "mongo": "mongodb",
    "mongo db": "mongodb",
    "postgres": "postgresql",
    "psql": "postgresql",
    "mysql database": "mysql",
    "sql server": "sql",
    "tsql": "sql",
    "t-sql": "sql",
    "sklearn": "scikit-learn",
    "scikit learn": "scikit-learn",
    "oop": "oops",
    "oops concepts": "oops",
    "object oriented programming": "oops",
    "object-oriented programming": "oops",
    "rest apis": "rest api",
    "restful api": "rest api",
    "restful apis": "rest api",
    "rest": "rest api",
    "apis": "rest api",
    "api": "rest api",
    "html5": "html",
    "css3": "css",
    "ms excel": "excel",
    "microsoft excel": "excel",
    "spreadsheets": "excel",
    "powerbi": "power bi",
    "power-bi": "power bi",
    "dbms": "database",
    "databases": "database",
    "relational database": "database",
    "relational databases": "database",
    "computer network": "computer networks",
    "networks": "computer networks",
    "amazon web services": "aws",
    "microsoft azure": "azure",
    "google cloud": "gcp",
    "google cloud platform": "gcp",
    "springboot": "spring boot",
    "spring-boot": "spring boot",
    "ci cd": "ci/cd",
    "cicd": "ci/cd",
    "k8s": "kubernetes",
    "embedded": "embedded systems",
    "internet of things": "iot",
    "cybersecurity": "cyber security",
    "infosec": "cyber security",
    "information security": "cyber security",
    "ui/ux design": "ui/ux",
    "ui ux": "ui/ux",
    "ux design": "ui/ux",
    "ui design": "ui/ux",
    "auto cad": "autocad",
    "solid works": "solidworks",
    "catia v5": "catia",
    "version control": "git",
    "github": "git",
    "gitlab": "git",
    "data viz": "data visualization",
    "visualisation": "data visualization",
    "stats": "statistics",
    "probability and statistics": "statistics",
    "qa": "testing",
    "software testing": "testing",
    "unit testing": "testing",
    "tf": "tensorflow",
    "pytorch": "pytorch",
    "pandas library": "pandas",
    "numpy library": "numpy",
    "communication skills": "communication",
    "verbal communication": "communication",
    "written communication": "communication",
    "problem-solving": "problem solving",
    "analytical skills": "analytical thinking",
    "financial modeling": "financial modelling",
    "digital marketing": "digital marketing",
    "seo/sem": "seo"
};

// Composite tokens that should expand into multiple canonical skills
const COMPOSITE_EXPANSIONS = {
    "c/c++": ["c", "c++"],
    "c / c++": ["c", "c++"],
    "html/css": ["html", "css"],
    "html & css": ["html", "css"],
    "html and css": ["html", "css"],
    "data structures & algorithms": ["data structures", "algorithms"],
    "data structures and algorithms": ["data structures", "algorithms"],
    "sql & dbms": ["sql", "database"],
    "sql and dbms": ["sql", "database"],
    "git & github": ["git"],
    "git/github": ["git"],
    "node/express": ["node", "express"],
    "react/node": ["react", "node"],
    "numpy/pandas": ["numpy", "pandas"]
};

// Equivalent/closely related skills (requirement -> accepted user skills)
const SKILL_EQUIVALENTS = {
    "sql": ["sql", "mysql", "postgresql", "oracle", "pl/sql", "sqlite"],
    "database": ["database", "sql", "mysql", "postgresql", "oracle", "pl/sql", "mongodb"],
    "networking": ["networking", "computer networks", "tcp/ip", "routing", "switching"],
    "computer networks": ["computer networks", "networking", "tcp/ip"],
    "testing": ["testing", "manual testing", "automation testing", "selenium"],
    "cloud": ["cloud", "aws", "azure", "gcp"],
    "embedded systems": ["embedded systems", "microcontrollers"],
    "data visualization": ["data visualization", "power bi", "tableau", "matplotlib"]
};

const SKILL_DISPLAY_LABELS = {
    "c": "C",
    "c++": "C++",
    "c#": "C#",
    "java": "Java",
    "python": "Python",
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "html": "HTML",
    "css": "CSS",
    "react": "React",
    "node": "Node.js",
    "express": "Express",
    "nextjs": "Next.js",
    "bootstrap": "Bootstrap",
    "angular": "Angular",
    "vue": "Vue.js",
    "sql": "SQL",
    "mysql": "MySQL",
    "postgresql": "PostgreSQL",
    "mongodb": "MongoDB",
    "oracle": "Oracle",
    "pl/sql": "PL/SQL",
    "database": "DBMS / Databases",
    "data structures": "Data Structures",
    "algorithms": "Algorithms",
    "oops": "OOP Concepts",
    "rest api": "REST APIs",
    "flask": "Flask",
    "django": "Django",
    "spring": "Spring",
    "spring boot": "Spring Boot",
    "git": "Git & Version Control",
    "excel": "Microsoft Excel",
    "statistics": "Statistics",
    "data visualization": "Data Visualization",
    "power bi": "Power BI",
    "tableau": "Tableau",
    "numpy": "NumPy",
    "pandas": "Pandas",
    "matplotlib": "Matplotlib",
    "scikit-learn": "Scikit-learn",
    "machine learning": "Machine Learning",
    "deep learning": "Deep Learning",
    "artificial intelligence": "Artificial Intelligence",
    "tensorflow": "TensorFlow",
    "pytorch": "PyTorch",
    "linux": "Linux",
    "networking": "Networking",
    "computer networks": "Computer Networks",
    "tcp/ip": "TCP/IP",
    "routing": "Routing",
    "switching": "Switching",
    "aws": "AWS",
    "azure": "Azure",
    "gcp": "Google Cloud (GCP)",
    "cloud": "Cloud Computing",
    "docker": "Docker",
    "kubernetes": "Kubernetes",
    "jenkins": "Jenkins",
    "ci/cd": "CI/CD",
    "cyber security": "Cyber Security",
    "ethical hacking": "Ethical Hacking",
    "cryptography": "Cryptography",
    "testing": "Software Testing",
    "manual testing": "Manual Testing",
    "automation testing": "Automation Testing",
    "selenium": "Selenium",
    "microcontrollers": "Microcontrollers",
    "embedded systems": "Embedded Systems",
    "digital electronics": "Digital Electronics",
    "communication protocols": "Communication Protocols",
    "computer architecture": "Computer Architecture",
    "iot": "IoT",
    "verilog": "Verilog",
    "vlsi": "VLSI",
    "ui/ux": "UI/UX Principles",
    "figma": "Figma",
    "wireframing": "Wireframing & Prototyping",
    "user research": "User Research",
    "design systems": "Design Systems",
    "autocad": "AutoCAD",
    "solidworks": "SolidWorks",
    "cad": "CAD",
    "communication": "Communication"
};

function formatSkillLabel(skill) {
    const canon = normalizeSkillToken(skill);
    if (SKILL_DISPLAY_LABELS[canon]) return SKILL_DISPLAY_LABELS[canon];
    const raw = String(skill || "").trim();
    if (!raw) return "";
    return raw
        .split(" ")
        .map(w => (w.length <= 3 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(" ");
}

function normalizeSkillToken(value) {
    const cleaned = String(value == null ? "" : value)
        .toLowerCase()
        .replace(/[_]+/g, " ")
        .replace(/\s+/g, " ")
        .replace(/[.,;:]+$/g, "")
        .trim();
    return SKILL_ALIASES[cleaned] || cleaned;
}

// Helper to define career requirement entries concisely
function req(skill, requiredLevel = "Intermediate", importance = "Essential") {
    return { skill: normalizeSkillToken(skill), label: formatSkillLabel(skill), requiredLevel, importance };
}

// Comprehensive career definitions (covering all frontend options + aliases)
const CAREER_DEFINITIONS = {
    "Software Developer": {
        requirements: [
            req("data structures", "Intermediate", "Essential"),
            req("algorithms", "Intermediate", "Essential"),
            req("python", "Intermediate", "Important"),
            req("java", "Intermediate", "Important"),
            req("c++", "Beginner", "Recommended"),
            req("c", "Beginner", "Recommended"),
            req("sql", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential"),
            req("oops", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["REST APIs", "Unit Testing", "System Design Basics", "Docker"]
    },
    "Full Stack Web Developer": {
        requirements: [
            req("html", "Intermediate", "Essential"),
            req("css", "Intermediate", "Essential"),
            req("javascript", "Intermediate", "Essential"),
            req("react", "Intermediate", "Essential"),
            req("node", "Intermediate", "Essential"),
            req("express", "Intermediate", "Important"),
            req("sql", "Intermediate", "Important"),
            req("mongodb", "Intermediate", "Important"),
            req("rest api", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["TypeScript", "Authentication / JWT", "Testing", "Docker"]
    },
    "Frontend Developer": {
        requirements: [
            req("html", "Intermediate", "Essential"),
            req("css", "Intermediate", "Essential"),
            req("javascript", "Intermediate", "Essential"),
            req("react", "Intermediate", "Essential"),
            req("bootstrap", "Beginner", "Recommended"),
            req("git", "Intermediate", "Essential"),
            req("rest api", "Beginner", "Important")
        ],
        recommendedAdditional: ["TypeScript", "Accessibility (WCAG)", "Responsive Design", "Testing"]
    },
    "Backend Developer": {
        requirements: [
            req("python", "Intermediate", "Important"),
            req("java", "Intermediate", "Important"),
            req("node", "Intermediate", "Important"),
            req("express", "Intermediate", "Important"),
            req("sql", "Intermediate", "Essential"),
            req("mongodb", "Beginner", "Recommended"),
            req("rest api", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Authentication & Security", "Docker", "Caching (Redis)", "Automated Testing"]
    },
    "Python Developer": {
        requirements: [
            req("python", "Advanced", "Essential"),
            req("data structures", "Intermediate", "Essential"),
            req("algorithms", "Intermediate", "Essential"),
            req("sql", "Intermediate", "Essential"),
            req("flask", "Intermediate", "Important"),
            req("django", "Intermediate", "Important"),
            req("rest api", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Pytest", "Docker", "PostgreSQL", "Virtual Environments & Packaging"]
    },
    "Java Developer": {
        requirements: [
            req("java", "Advanced", "Essential"),
            req("oops", "Intermediate", "Essential"),
            req("data structures", "Intermediate", "Essential"),
            req("algorithms", "Intermediate", "Essential"),
            req("sql", "Intermediate", "Essential"),
            req("spring", "Intermediate", "Important"),
            req("spring boot", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["REST APIs", "Maven / Gradle", "JUnit", "Hibernate / JPA"]
    },
    "Data Analyst": {
        requirements: [
            req("sql", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Essential"),
            req("python", "Intermediate", "Important"),
            req("statistics", "Intermediate", "Essential"),
            req("data visualization", "Intermediate", "Essential"),
            req("power bi", "Intermediate", "Important"),
            req("tableau", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Pandas", "Data Cleaning", "A/B Testing Basics", "Business Communication"]
    },
    "Data Scientist": {
        requirements: [
            req("python", "Advanced", "Essential"),
            req("sql", "Intermediate", "Essential"),
            req("statistics", "Intermediate", "Essential"),
            req("machine learning", "Intermediate", "Essential"),
            req("numpy", "Intermediate", "Essential"),
            req("pandas", "Intermediate", "Essential"),
            req("matplotlib", "Beginner", "Important"),
            req("scikit-learn", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Feature Engineering", "Git", "Model Evaluation", "Deep Learning Basics"]
    },
    "AI / ML Engineer": {
        requirements: [
            req("python", "Advanced", "Essential"),
            req("machine learning", "Advanced", "Essential"),
            req("deep learning", "Intermediate", "Essential"),
            req("statistics", "Intermediate", "Essential"),
            req("numpy", "Intermediate", "Essential"),
            req("pandas", "Intermediate", "Essential"),
            req("scikit-learn", "Intermediate", "Essential"),
            req("sql", "Intermediate", "Important")
        ],
        recommendedAdditional: ["PyTorch or TensorFlow", "Git", "Model Deployment (FastAPI/Docker)", "MLOps Basics"]
    },
    "Cloud Engineer": {
        requirements: [
            req("linux", "Intermediate", "Essential"),
            req("networking", "Intermediate", "Essential"),
            req("aws", "Intermediate", "Essential"),
            req("azure", "Beginner", "Recommended"),
            req("docker", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Terraform (IaC)", "Python or Bash Scripting", "Kubernetes", "IAM & Cloud Security"]
    },
    "DevOps Engineer": {
        requirements: [
            req("linux", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential"),
            req("docker", "Intermediate", "Essential"),
            req("kubernetes", "Intermediate", "Essential"),
            req("jenkins", "Intermediate", "Important"),
            req("aws", "Intermediate", "Essential"),
            req("ci/cd", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Terraform", "Bash / Python Scripting", "Monitoring (Prometheus/Grafana)", "Networking"]
    },
    "Cloud Developer": {
        requirements: [
            req("python", "Intermediate", "Important"),
            req("java", "Intermediate", "Important"),
            req("aws", "Intermediate", "Essential"),
            req("azure", "Beginner", "Recommended"),
            req("docker", "Intermediate", "Essential"),
            req("rest api", "Intermediate", "Essential"),
            req("git", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Serverless (Lambda)", "CI/CD", "SQL / NoSQL Databases"]
    },
    "Cyber Security Analyst": {
        requirements: [
            req("networking", "Intermediate", "Essential"),
            req("linux", "Intermediate", "Essential"),
            req("cyber security", "Intermediate", "Essential"),
            req("ethical hacking", "Intermediate", "Important"),
            req("cryptography", "Beginner", "Important"),
            req("python", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["SIEM & Log Analysis", "Vulnerability Assessment", "OWASP Top 10", "Incident Response"]
    },
    "Security Engineer": {
        requirements: [
            req("networking", "Intermediate", "Essential"),
            req("linux", "Intermediate", "Essential"),
            req("cyber security", "Advanced", "Essential"),
            req("cryptography", "Intermediate", "Essential"),
            req("python", "Intermediate", "Important"),
            req("cloud", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Penetration Testing", "IAM & Cloud Security", "Secure Coding", "CI/CD Security"]
    },
    "UI/UX Designer": {
        requirements: [
            req("ui/ux", "Intermediate", "Essential"),
            req("figma", "Intermediate", "Essential"),
            req("wireframing", "Intermediate", "Essential"),
            req("user research", "Intermediate", "Important"),
            req("design systems", "Beginner", "Important"),
            req("html", "Beginner", "Recommended"),
            req("css", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Usability Testing", "Accessibility", "Interaction Design", "Portfolio Case Studies"]
    },
    "Database Developer": {
        requirements: [
            req("sql", "Advanced", "Essential"),
            req("mysql", "Intermediate", "Important"),
            req("postgresql", "Intermediate", "Important"),
            req("mongodb", "Beginner", "Recommended"),
            req("database", "Intermediate", "Essential"),
            req("pl/sql", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Query Optimization & Indexing", "Data Modeling", "Git", "Backup & Recovery"]
    },
    "Database Administrator": {
        requirements: [
            req("sql", "Intermediate", "Essential"),
            req("mysql", "Intermediate", "Important"),
            req("postgresql", "Intermediate", "Important"),
            req("oracle", "Intermediate", "Important"),
            req("database", "Intermediate", "Essential"),
            req("linux", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Backup & Recovery", "Performance Tuning", "Security & Access Control", "High Availability"]
    },
    "Embedded Systems Engineer": {
        requirements: [
            req("c", "Advanced", "Essential"),
            req("c++", "Intermediate", "Important"),
            req("microcontrollers", "Intermediate", "Essential"),
            req("embedded systems", "Intermediate", "Essential"),
            req("digital electronics", "Intermediate", "Essential"),
            req("communication protocols", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["RTOS", "Debugging (JTAG/Oscilloscope)", "Git", "Embedded Linux"]
    },
    "IoT Engineer": {
        requirements: [
            req("c", "Intermediate", "Essential"),
            req("c++", "Beginner", "Recommended"),
            req("python", "Intermediate", "Important"),
            req("iot", "Intermediate", "Essential"),
            req("microcontrollers", "Intermediate", "Essential"),
            req("embedded systems", "Intermediate", "Essential"),
            req("communication protocols", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["MQTT / HTTP", "Cloud IoT Platforms", "Sensor Integration", "Networking Basics"]
    },
    "VLSI Engineer": {
        requirements: [
            req("digital electronics", "Advanced", "Essential"),
            req("verilog", "Intermediate", "Essential"),
            req("vlsi", "Intermediate", "Essential"),
            req("computer architecture", "Intermediate", "Essential"),
            req("embedded systems", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["SystemVerilog", "RTL Synthesis & Timing Analysis", "Linux & Scripting (Tcl/Python)"]
    },
    "Electronics Engineer": {
        requirements: [
            req("digital electronics", "Intermediate", "Essential"),
            req("analog electronics", "Intermediate", "Essential"),
            req("microcontrollers", "Intermediate", "Important"),
            req("pcb design", "Intermediate", "Important"),
            req("c", "Beginner", "Important"),
            req("communication protocols", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["MATLAB / Simulink", "Circuit Simulation (SPICE)", "Testing & Instrumentation"]
    },
    "Electrical Engineer": {
        requirements: [
            req("electrical circuits", "Intermediate", "Essential"),
            req("power systems", "Intermediate", "Essential"),
            req("control systems", "Intermediate", "Important"),
            req("matlab", "Intermediate", "Important"),
            req("plc", "Beginner", "Recommended"),
            req("autocad", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Electrical Safety Standards", "Power Electronics", "SCADA Basics"]
    },
    "Robotics Engineer": {
        requirements: [
            req("c++", "Intermediate", "Essential"),
            req("python", "Intermediate", "Essential"),
            req("embedded systems", "Intermediate", "Important"),
            req("microcontrollers", "Intermediate", "Essential"),
            req("control systems", "Intermediate", "Essential"),
            req("ros", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Computer Vision", "Kinematics & Dynamics", "Linux", "Sensor Fusion"]
    },
    "Software Tester": {
        requirements: [
            req("testing", "Intermediate", "Essential"),
            req("manual testing", "Intermediate", "Essential"),
            req("selenium", "Intermediate", "Important"),
            req("java", "Beginner", "Recommended"),
            req("python", "Beginner", "Recommended"),
            req("sql", "Intermediate", "Important"),
            req("git", "Beginner", "Important")
        ],
        recommendedAdditional: ["API Testing (Postman)", "Test Case Design", "Bug Tracking (Jira)", "CI/CD Basics"]
    },
    "Automation Test Engineer": {
        requirements: [
            req("selenium", "Intermediate", "Essential"),
            req("python", "Intermediate", "Important"),
            req("java", "Intermediate", "Important"),
            req("testing", "Intermediate", "Essential"),
            req("automation testing", "Intermediate", "Essential"),
            req("sql", "Intermediate", "Important"),
            req("git", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["API Automation", "Pytest / TestNG", "CI/CD Integration", "Playwright or Cypress"]
    },
    "Network Engineer": {
        requirements: [
            req("networking", "Advanced", "Essential"),
            req("computer networks", "Intermediate", "Essential"),
            req("linux", "Intermediate", "Important"),
            req("tcp/ip", "Intermediate", "Essential"),
            req("routing", "Intermediate", "Essential"),
            req("switching", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Firewalls & Network Security", "Wireshark", "Cloud Networking", "Python Scripting"]
    },
    "Mechanical Design Engineer": {
        requirements: [
            req("cad", "Intermediate", "Essential"),
            req("autocad", "Intermediate", "Essential"),
            req("solidworks", "Intermediate", "Essential"),
            req("engineering drawing", "Intermediate", "Essential"),
            req("gd&t", "Intermediate", "Important"),
            req("fea", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["CATIA or Creo", "Manufacturing Processes", "Material Selection", "3D Printing / Prototyping"]
    },
    "Production Engineer": {
        requirements: [
            req("manufacturing processes", "Intermediate", "Essential"),
            req("quality control", "Intermediate", "Essential"),
            req("lean manufacturing", "Intermediate", "Important"),
            req("excel", "Intermediate", "Essential"),
            req("autocad", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Six Sigma Basics", "ERP Systems", "Root Cause Analysis", "Production Planning"]
    },
    "Automobile Engineer": {
        requirements: [
            req("automotive systems", "Intermediate", "Essential"),
            req("cad", "Intermediate", "Essential"),
            req("solidworks", "Intermediate", "Important"),
            req("thermodynamics", "Intermediate", "Important"),
            req("matlab", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Electric Vehicle (EV) Fundamentals", "Vehicle Diagnostics", "ANSYS / FEA"]
    },
    "CAD Engineer": {
        requirements: [
            req("autocad", "Advanced", "Essential"),
            req("solidworks", "Intermediate", "Essential"),
            req("cad", "Advanced", "Essential"),
            req("engineering drawing", "Intermediate", "Essential"),
            req("gd&t", "Intermediate", "Important")
        ],
        recommendedAdditional: ["CATIA", "Sheet Metal & Surface Modeling", "BOM Management"]
    },
    "Quality Engineer": {
        requirements: [
            req("quality control", "Intermediate", "Essential"),
            req("quality assurance", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Essential"),
            req("statistics", "Beginner", "Important"),
            req("root cause analysis", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Six Sigma", "ISO Quality Standards", "SPC (Statistical Process Control)"]
    },
    "Civil Engineer": {
        requirements: [
            req("autocad", "Intermediate", "Essential"),
            req("structural analysis", "Intermediate", "Essential"),
            req("surveying", "Intermediate", "Important"),
            req("construction management", "Intermediate", "Important"),
            req("excel", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["STAAD.Pro or ETABS", "Revit / BIM", "Quantity Estimation & Costing"]
    },
    "Structural Engineer": {
        requirements: [
            req("structural analysis", "Advanced", "Essential"),
            req("autocad", "Intermediate", "Essential"),
            req("staad.pro", "Intermediate", "Important"),
            req("concrete design", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Important")
        ],
        recommendedAdditional: ["ETABS", "Revit Structure", "Building Codes & Standards"]
    },
    "Construction Engineer": {
        requirements: [
            req("construction management", "Intermediate", "Essential"),
            req("autocad", "Intermediate", "Essential"),
            req("project planning", "Intermediate", "Important"),
            req("excel", "Intermediate", "Essential"),
            req("quality control", "Beginner", "Important")
        ],
        recommendedAdditional: ["MS Project / Primavera", "Quantity Surveying", "Site Safety"]
    },
    "Site Engineer": {
        requirements: [
            req("site supervision", "Intermediate", "Essential"),
            req("autocad", "Intermediate", "Essential"),
            req("surveying", "Intermediate", "Important"),
            req("quality control", "Intermediate", "Important"),
            req("excel", "Beginner", "Important")
        ],
        recommendedAdditional: ["Bar Bending Schedule", "Quantity Estimation", "Safety Compliance"]
    },
    "Business Analyst": {
        requirements: [
            req("excel", "Intermediate", "Essential"),
            req("sql", "Intermediate", "Essential"),
            req("data visualization", "Intermediate", "Essential"),
            req("requirements gathering", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Essential"),
            req("power bi", "Beginner", "Important")
        ],
        recommendedAdditional: ["Process Modeling (BPMN)", "User Stories & Agile", "Statistics", "Tableau"]
    },
    "Financial Analyst": {
        requirements: [
            req("excel", "Advanced", "Essential"),
            req("financial analysis", "Intermediate", "Essential"),
            req("accounting", "Intermediate", "Essential"),
            req("financial modelling", "Intermediate", "Essential"),
            req("statistics", "Beginner", "Important"),
            req("communication", "Intermediate", "Important")
        ],
        recommendedAdditional: ["SQL", "Power BI or Tableau", "Valuation Methods", "Python Basics"]
    },
    "Product Manager": {
        requirements: [
            req("product strategy", "Intermediate", "Essential"),
            req("user research", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Essential"),
            req("sql", "Beginner", "Important"),
            req("excel", "Intermediate", "Important"),
            req("agile", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Wireframing (Figma)", "A/B Testing & Metrics", "Prioritization Frameworks", "Technical Literacy"]
    },
    "HR Specialist": {
        requirements: [
            req("recruitment", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Essential"),
            req("hr operations", "Intermediate", "Important"),
            req("employee relations", "Intermediate", "Important")
        ],
        recommendedAdditional: ["HR Analytics", "HRIS / ATS Tools", "Labor Law Basics"]
    },
    "Marketing Specialist": {
        requirements: [
            req("marketing", "Intermediate", "Essential"),
            req("digital marketing", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Important"),
            req("content creation", "Beginner", "Important")
        ],
        recommendedAdditional: ["Google Analytics", "SEO / SEM", "Social Media Strategy", "Data Visualization"]
    },
    "Digital Marketing Specialist": {
        requirements: [
            req("digital marketing", "Intermediate", "Essential"),
            req("seo", "Intermediate", "Essential"),
            req("content creation", "Intermediate", "Important"),
            req("google analytics", "Intermediate", "Essential"),
            req("excel", "Beginner", "Important"),
            req("communication", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Paid Ads (Meta/Google Ads)", "Email Marketing", "Copywriting", "A/B Testing"]
    },
    "Operations Manager": {
        requirements: [
            req("operations management", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Essential"),
            req("project management", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Essential"),
            req("data visualization", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Lean / Six Sigma", "Supply Chain Basics", "SQL", "Process Automation"]
    },
    "Supply Chain Analyst": {
        requirements: [
            req("excel", "Advanced", "Essential"),
            req("sql", "Intermediate", "Essential"),
            req("supply chain management", "Intermediate", "Essential"),
            req("statistics", "Intermediate", "Important"),
            req("data visualization", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Power BI or Tableau", "ERP Systems (SAP)", "Inventory Forecasting"]
    },
    "Accountant": {
        requirements: [
            req("accounting", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Essential"),
            req("financial reporting", "Intermediate", "Essential"),
            req("taxation", "Intermediate", "Important"),
            req("tally", "Beginner", "Important")
        ],
        recommendedAdditional: ["Auditing Basics", "GST / Compliance", "Power BI", "ERP Software"]
    },
    "Content Specialist": {
        requirements: [
            req("content writing", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Essential"),
            req("seo", "Intermediate", "Important"),
            req("research", "Intermediate", "Important"),
            req("editing", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Content Strategy", "Analytics", "CMS Tools (WordPress)"]
    },
    "Research Assistant": {
        requirements: [
            req("research", "Intermediate", "Essential"),
            req("statistics", "Intermediate", "Essential"),
            req("excel", "Intermediate", "Important"),
            req("communication", "Intermediate", "Essential"),
            req("python", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Literature Review", "Technical Writing", "Data Visualization", "LaTeX"]
    },
    "Pharmacist": {
        requirements: [
            req("pharmacology", "Intermediate", "Essential"),
            req("dispensing", "Intermediate", "Essential"),
            req("clinical knowledge", "Intermediate", "Important"),
            req("regulatory compliance", "Intermediate", "Important"),
            req("communication", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Patient Counseling", "Inventory Management", "Electronic Health Records"]
    },
    "Pharmacovigilance": {
        requirements: [
            req("pharmacovigilance", "Intermediate", "Essential"),
            req("pharmacology", "Intermediate", "Essential"),
            req("clinical research", "Intermediate", "Important"),
            req("regulatory compliance", "Intermediate", "Essential"),
            req("excel", "Beginner", "Important")
        ],
        recommendedAdditional: ["MedDRA Coding", "ICSR Case Processing", "ICH-GCP Guidelines"]
    },
    "Quality Assurance - Pharma": {
        requirements: [
            req("quality assurance", "Intermediate", "Essential"),
            req("gmp", "Intermediate", "Essential"),
            req("regulatory compliance", "Intermediate", "Essential"),
            req("documentation", "Intermediate", "Important"),
            req("auditing", "Beginner", "Important")
        ],
        recommendedAdditional: ["CAPA Management", "ICH Guidelines", "Validation Protocols"]
    },
    "Quality Control - Pharma": {
        requirements: [
            req("quality control", "Intermediate", "Essential"),
            req("analytical chemistry", "Intermediate", "Essential"),
            req("hplc", "Intermediate", "Important"),
            req("gmp", "Intermediate", "Essential"),
            req("documentation", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Spectroscopy", "GLP", "Method Validation"]
    },
    "Clinical Research": {
        requirements: [
            req("clinical research", "Intermediate", "Essential"),
            req("ich-gcp", "Intermediate", "Essential"),
            req("statistics", "Beginner", "Important"),
            req("documentation", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Clinical Data Management", "Protocol Design", "Regulatory Affairs"]
    },
    "Medical Representative": {
        requirements: [
            req("communication", "Intermediate", "Essential"),
            req("pharmacology", "Beginner", "Essential"),
            req("sales", "Intermediate", "Essential"),
            req("presentation", "Intermediate", "Important"),
            req("excel", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["CRM Tools", "Territory Planning", "Scientific Detailing"]
    },
    "Agriculture Officer": {
        requirements: [
            req("agronomy", "Intermediate", "Essential"),
            req("soil science", "Intermediate", "Essential"),
            req("crop management", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Important"),
            req("excel", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["Agricultural Extension", "Pest Management", "Government Schemes & Policy"]
    },
    "Agriculture Engineer": {
        requirements: [
            req("irrigation systems", "Intermediate", "Essential"),
            req("farm machinery", "Intermediate", "Essential"),
            req("soil and water conservation", "Intermediate", "Important"),
            req("autocad", "Beginner", "Important"),
            req("excel", "Beginner", "Recommended")
        ],
        recommendedAdditional: ["GIS Mapping", "Precision Agriculture", "Renewable Energy in Agriculture"]
    },
    "Agritech Specialist": {
        requirements: [
            req("agronomy", "Intermediate", "Important"),
            req("iot", "Beginner", "Important"),
            req("data visualization", "Beginner", "Important"),
            req("excel", "Intermediate", "Essential"),
            req("communication", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Remote Sensing / GIS", "Python Basics", "Drone & Sensor Data"]
    },
    "Agriculture Data Analyst": {
        requirements: [
            req("excel", "Intermediate", "Essential"),
            req("sql", "Intermediate", "Essential"),
            req("python", "Intermediate", "Important"),
            req("statistics", "Intermediate", "Essential"),
            req("data visualization", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["GIS / Spatial Analysis", "Power BI", "Agronomy Domain Knowledge"]
    },
    "Agribusiness Specialist": {
        requirements: [
            req("agribusiness", "Intermediate", "Essential"),
            req("supply chain management", "Intermediate", "Important"),
            req("excel", "Intermediate", "Essential"),
            req("marketing", "Intermediate", "Important"),
            req("communication", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["Financial Analysis", "Commodity Markets", "Agri-Input Sales"]
    },
    "Diploma Technical Engineer": {
        requirements: [
            req("technical drawing", "Intermediate", "Essential"),
            req("troubleshooting", "Intermediate", "Essential"),
            req("safety standards", "Intermediate", "Important"),
            req("excel", "Beginner", "Important"),
            req("communication", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Preventive Maintenance", "CAD Basics", "Quality Inspection"]
    },
    "CAD Technician": {
        requirements: [
            req("autocad", "Intermediate", "Essential"),
            req("cad", "Intermediate", "Essential"),
            req("engineering drawing", "Intermediate", "Essential"),
            req("gd&t", "Beginner", "Important")
        ],
        recommendedAdditional: ["SolidWorks", "3D Drafting", "Blueprint Reading"]
    },
    "Electrical Technician": {
        requirements: [
            req("electrical circuits", "Intermediate", "Essential"),
            req("wiring & panels", "Intermediate", "Essential"),
            req("troubleshooting", "Intermediate", "Essential"),
            req("safety standards", "Intermediate", "Essential")
        ],
        recommendedAdditional: ["PLC Basics", "Multimeter & Testing Tools", "Motor Control"]
    },
    "Electronics Technician": {
        requirements: [
            req("digital electronics", "Intermediate", "Essential"),
            req("soldering & assembly", "Intermediate", "Essential"),
            req("troubleshooting", "Intermediate", "Essential"),
            req("pcb testing", "Intermediate", "Important")
        ],
        recommendedAdditional: ["Oscilloscope Usage", "Microcontrollers", "Schematic Reading"]
    },
    "Mechanical Technician": {
        requirements: [
            req("machining & fitting", "Intermediate", "Essential"),
            req("engineering drawing", "Intermediate", "Essential"),
            req("maintenance", "Intermediate", "Essential"),
            req("safety standards", "Intermediate", "Important")
        ],
        recommendedAdditional: ["CNC Basics", "Quality Inspection Tools", "AutoCAD"]
    },
    "Civil Technician": {
        requirements: [
            req("surveying", "Intermediate", "Essential"),
            req("autocad", "Intermediate", "Essential"),
            req("site inspection", "Intermediate", "Essential"),
            req("quantity estimation", "Beginner", "Important")
        ],
        recommendedAdditional: ["Material Testing", "Blueprint Reading", "Safety Compliance"]
    },
    "Government Jobs": {
        requirements: [
            req("quantitative aptitude", "Intermediate", "Essential"),
            req("logical reasoning", "Intermediate", "Essential"),
            req("general awareness", "Intermediate", "Essential"),
            req("english comprehension", "Intermediate", "Essential"),
            req("computer fundamentals", "Beginner", "Important")
        ],
        recommendedAdditional: ["Current Affairs", "Mock Test Time Management", "Domain Subject Preparation"]
    }
};

// Career aliases (lowercase input -> canonical career name in CAREER_DEFINITIONS)
const CAREER_ALIASES = {
    "full stack developer": "Full Stack Web Developer",
    "full stack development": "Full Stack Web Developer",
    "web developer": "Full Stack Web Developer",
    "application developer": "Software Developer",
    "software development": "Software Developer",
    "python development": "Python Developer",
    "data analytics": "Data Analyst",
    "ai / machine learning": "AI / ML Engineer",
    "ai/ml engineer": "AI / ML Engineer",
    "machine learning engineer": "AI / ML Engineer",
    "cyber security": "Cyber Security Analyst",
    "cyber security engineer": "Security Engineer",
    "cloud computing": "Cloud Engineer",
    "qa engineer": "Software Tester",
    "ui ux designer": "UI/UX Designer",
    "ui/ux": "UI/UX Designer"
};

// Flat careers map for backwards compatibility with existing routes & /api/career-requirements
function buildFlatCareersMap() {
    const map = {};
    for (const [name, def] of Object.entries(CAREER_DEFINITIONS)) {
        map[name] = def.requirements.map(r => r.skill);
    }
    return map;
}

const careers = buildFlatCareersMap();

function resolveTargetCareer(requestedCareer, profile = {}) {
    const raw = String(requestedCareer || profile?.targetCareer || "").trim();
    if (!raw) return { career: "", matched: false, requested: "" };

    const lower = raw.toLowerCase();

    if (lower === "auto recommend" || lower === "not sure") {
        // Pick first matching career from profile.careerMatches if available
        if (Array.isArray(profile?.careerMatches) && profile.careerMatches.length > 0) {
            const first = profile.careerMatches[0];
            const candidate = typeof first === "string"
                ? first
                : (first?.career || first?.title || first?.role || "");
            const resolved = resolveTargetCareer(candidate, {});
            if (resolved.matched) {
                return { ...resolved, wasAutoRecommended: true, requested: raw };
            }
        }
        return { career: "Software Developer", matched: true, wasAutoRecommended: true, requested: raw };
    }

    const direct = Object.keys(CAREER_DEFINITIONS).find(c => c.toLowerCase() === lower);
    if (direct) return { career: direct, matched: true, requested: raw };

    const aliasTarget = CAREER_ALIASES[lower];
    if (aliasTarget && CAREER_DEFINITIONS[aliasTarget]) {
        return { career: aliasTarget, matched: true, requested: raw, aliasedFrom: raw };
    }

    return { career: raw, matched: false, requested: raw };
}

function parseProficiencyString(rawLevel) {
    const clean = String(rawLevel || "").toLowerCase().trim();
    if (!clean) return "unknown";
    if (clean.includes("adv") || clean.includes("expert") || clean.includes("profic")) return "advanced";
    if (clean.includes("inter") || clean.includes("mid") || clean.includes("mod")) return "intermediate";
    if (clean.includes("beg") || clean.includes("basic") || clean.includes("elem") || clean.includes("nov")) return "beginner";
    return "unknown";
}

function expandSkillEntry(entry, proficiencyMap = {}) {
    if (entry == null) return [];

    let rawName = "";
    let explicitProf = "unknown";

    if (typeof entry === "object") {
        rawName = String(entry.name || entry.skill || entry.title || "").trim();
        explicitProf = parseProficiencyString(entry.proficiency || entry.level || "");
    } else {
        rawName = String(entry).trim();
    }

    if (!rawName || rawName === "[object Object]") return [];

    // Extract inline proficiency like "Python (Intermediate)" or "SQL - Basic"
    const parenMatch = rawName.match(/^(.+?)\s*[\(\[-]\s*(beginner|basic|intermediate|advanced|expert|unknown)\s*[\)\]]?$/i);
    if (parenMatch) {
        rawName = parenMatch[1].trim();
        if (explicitProf === "unknown") {
            explicitProf = parseProficiencyString(parenMatch[2]);
        }
    }

    const lowered = rawName.toLowerCase().replace(/\s+/g, " ").trim();

    if (COMPOSITE_EXPANSIONS[lowered]) {
        return COMPOSITE_EXPANSIONS[lowered].map(sub => ({
            canonical: normalizeSkillToken(sub),
            rawName: formatSkillLabel(sub),
            proficiency: explicitProf !== "unknown"
                ? explicitProf
                : parseProficiencyString(proficiencyMap[normalizeSkillToken(sub)] || proficiencyMap[sub] || "")
        }));
    }

    const canonical = normalizeSkillToken(rawName);
    if (!canonical) return [];

    const fromMap = parseProficiencyString(
        proficiencyMap[canonical] ||
        proficiencyMap[rawName] ||
        proficiencyMap[rawName.toLowerCase()] ||
        ""
    );

    return [{
        canonical,
        rawName: formatSkillLabel(canonical) || rawName,
        proficiency: explicitProf !== "unknown" ? explicitProf : fromMap
    }];
}

function normalizeUserSkills(rawSkills, skillProficiencies = {}) {
    const list = Array.isArray(rawSkills)
        ? rawSkills
        : typeof rawSkills === "string"
            ? rawSkills.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
            : [];

    // Normalize proficiency map keys
    const normProfMap = {};
    if (skillProficiencies && typeof skillProficiencies === "object" && !Array.isArray(skillProficiencies)) {
        for (const [k, v] of Object.entries(skillProficiencies)) {
            normProfMap[normalizeSkillToken(k)] = v;
            normProfMap[String(k).toLowerCase().trim()] = v;
        }
    }

    const byCanonical = new Map();

    for (const item of list) {
        const expanded = expandSkillEntry(item, normProfMap);
        for (const sk of expanded) {
            const existing = byCanonical.get(sk.canonical);
            if (!existing) {
                byCanonical.set(sk.canonical, sk);
            } else {
                // Keep highest explicitly declared proficiency if duplicated
                if (PROFICIENCY_RANK[sk.proficiency] > PROFICIENCY_RANK[existing.proficiency]) {
                    existing.proficiency = sk.proficiency;
                }
            }
        }
    }

    return Array.from(byCanonical.values());
}

function flattenToSearchableText(values) {
    const flat = (v) => {
        if (v == null) return "";
        if (Array.isArray(v)) return v.map(flat).join(" ");
        if (typeof v === "object") return Object.values(v).map(flat).join(" ");
        return String(v);
    };
    return " " + flat(values).toLowerCase().replace(/[^a-z0-9+#\/.]+/g, " ").replace(/\.(?=\s)/g, "") + " ";
}

function textMentionsSkill(searchableText, canonicalSkill) {
    if (!searchableText || !canonicalSkill) return false;
    const terms = new Set([canonicalSkill, formatSkillLabel(canonicalSkill).toLowerCase()]);
    for (const [alias, canon] of Object.entries(SKILL_ALIASES)) {
        if (canon === canonicalSkill) terms.add(alias);
    }
    for (const term of terms) {
        if (term && searchableText.includes(" " + term + " ")) {
            return true;
        }
    }
    return false;
}

function calculateDetailedSkillGap(profile = {}, requestedTargetCareer = "") {
    const resolved = resolveTargetCareer(requestedTargetCareer, profile);
    const targetCareer = resolved.career;
    const careerDef = CAREER_DEFINITIONS[targetCareer] || null;

    const normalizedUserSkills = normalizeUserSkills(
        profile?.currentSkills,
        profile?.skillProficiencies
    );
    const userSkillMap = new Map(normalizedUserSkills.map(s => [s.canonical, s]));

    const projects = Array.isArray(profile?.projects) ? profile.projects.filter(Boolean) : [];
    const experience = Array.isArray(profile?.experience) ? profile.experience.filter(Boolean) : [];
    const certifications = Array.isArray(profile?.certifications) ? profile.certifications.filter(Boolean) : [];
    const evidenceText = flattenToSearchableText([projects, experience, certifications]);
    const hasPracticalEvidence = projects.length > 0 || experience.length > 0;

    const requirements = careerDef ? careerDef.requirements : [];
    const comparisonRows = [];
    const strongSkills = [];
    const skillsRequiringImprovement = [];
    const missingSkillsDetailed = [];
    const matchedSkills = [];
    const missingSkills = [];

    let totalWeight = 0;
    let earnedWeight = 0;
    const counts = {
        meets: 0,
        needsImprovement: 0,
        insufficientInfo: 0,
        missing: 0,
        totalRequired: requirements.length
    };

    for (const reqItem of requirements) {
        const canonicalReq = reqItem.skill;
        const accepted = SKILL_EQUIVALENTS[canonicalReq] || [canonicalReq];
        const weight = IMPORTANCE_WEIGHT[reqItem.importance] || 1.0;
        totalWeight += weight;

        // Check listed skills first (exact canonical or accepted equivalent)
        let matchedUserSkill = userSkillMap.get(canonicalReq) || null;
        let matchedVia = matchedUserSkill ? "Listed skill" : "";

        if (!matchedUserSkill) {
            for (const eq of accepted) {
                if (userSkillMap.has(eq)) {
                    matchedUserSkill = userSkillMap.get(eq);
                    matchedVia = `Related listed skill (${matchedUserSkill.rawName})`;
                    break;
                }
            }
        }

        // Check project / experience / certification evidence
        const evidenced = accepted.some(eq => textMentionsSkill(evidenceText, eq));

        if (!matchedUserSkill && !evidenced) {
            // MISSING SKILL
            counts.missing++;
            missingSkills.push(reqItem.label);
            missingSkillsDetailed.push({
                skill: reqItem.label,
                canonical: canonicalReq,
                requiredLevel: reqItem.requiredLevel,
                importance: reqItem.importance,
                priority: reqItem.importance === "Essential" ? "High" : reqItem.importance === "Important" ? "Medium" : "Low",
                classification: reqItem.importance === "Essential" ? "Essential" : "Additional"
            });
            comparisonRows.push({
                skill: reqItem.label,
                canonical: canonicalReq,
                importance: reqItem.importance,
                currentStatus: "Missing",
                knownProficiency: "None",
                requiredLevel: reqItem.requiredLevel,
                gapStatus: "Missing",
                statusColor: "red",
                evidencedInProfile: false,
                evidenceNote: "Not found in submitted skills, projects, or experience."
            });
            continue;
        }

        // Skill exists either in user list or in project/experience evidence
        matchedSkills.push(reqItem.label);

        const knownProfKey = matchedUserSkill ? matchedUserSkill.proficiency : "unknown";
        const knownProfLabel = PROFICIENCY_LABEL[knownProfKey] || "Unknown";
        const knownRank = PROFICIENCY_RANK[knownProfKey] || 0;
        const requiredRank = PROFICIENCY_RANK[reqItem.requiredLevel.toLowerCase()] || 2;

        const currentStatusText = knownProfKey !== "unknown"
            ? `Existing (${knownProfLabel})`
            : matchedUserSkill
                ? "Existing"
                : "Mentioned in Projects/Experience";

        let gapStatus;
        let statusColor;
        let weightFactor;
        let evidenceNote;

        if (knownRank > 0) {
            // User explicitly provided proficiency level
            if (knownRank >= requiredRank) {
                gapStatus = "Meets Requirement";
                statusColor = "green";
                weightFactor = 1.0;
                evidenceNote = evidenced
                    ? `Declared ${knownProfLabel} and supported by projects/experience.`
                    : `Declared ${knownProfLabel}, meeting the ${reqItem.requiredLevel} target.`;
            } else {
                gapStatus = "Needs Improvement";
                statusColor = "amber";
                weightFactor = 0.5;
                evidenceNote = `Declared ${knownProfLabel}; target role expects ${reqItem.requiredLevel}.`;
            }
        } else {
            // Proficiency was NOT specified by user -> never guess proficiency!
            if (requiredRank <= 1) {
                gapStatus = "Meets Requirement";
                statusColor = "green";
                weightFactor = 1.0;
                evidenceNote = evidenced
                    ? "Found in skills and supported by project/experience evidence."
                    : "Found in profile; meets foundational requirement.";
            } else if (requiredRank === 2 && evidenced) {
                gapStatus = "Meets Requirement";
                statusColor = "green";
                weightFactor = 1.0;
                evidenceNote = "Supported by project or experience usage in your profile.";
            } else if (requiredRank >= 3) {
                gapStatus = "Needs Improvement";
                statusColor = "amber";
                weightFactor = 0.5;
                evidenceNote = evidenced
                    ? "Proficiency level not specified; role requires Advanced mastery."
                    : "Listed without proficiency level or project evidence; role requires Advanced mastery.";
            } else {
                gapStatus = "Insufficient Information";
                statusColor = "neutral";
                weightFactor = 0.65;
                evidenceNote = "Skill is listed, but proficiency level and project/experience depth are not specified.";
            }
        }

        earnedWeight += weight * weightFactor;

        const row = {
            skill: reqItem.label,
            canonical: canonicalReq,
            importance: reqItem.importance,
            currentStatus: currentStatusText,
            knownProficiency: knownProfLabel,
            requiredLevel: reqItem.requiredLevel,
            gapStatus,
            statusColor,
            evidencedInProfile: evidenced,
            matchedVia: matchedVia || "Project/Experience mention",
            evidenceNote
        };
        comparisonRows.push(row);

        if (gapStatus === "Meets Requirement") {
            counts.meets++;
            strongSkills.push({
                skill: reqItem.label,
                knownProficiency: knownProfLabel,
                evidencedInProfile: evidenced,
                note: evidenceNote
            });
        } else if (gapStatus === "Needs Improvement") {
            counts.needsImprovement++;
            skillsRequiringImprovement.push({
                skill: reqItem.label,
                knownProficiency: knownProfLabel,
                requiredLevel: reqItem.requiredLevel,
                gapStatus,
                statusColor,
                reason: evidenceNote
            });
        } else {
            counts.insufficientInfo++;
            skillsRequiringImprovement.push({
                skill: reqItem.label,
                knownProficiency: "Unknown",
                requiredLevel: reqItem.requiredLevel,
                gapStatus,
                statusColor,
                reason: evidenceNote
            });
        }
    }

    const matchPercentage = totalWeight > 0
        ? Math.round((earnedWeight / totalWeight) * 100)
        : 0;

    // Recommended additional skills (not already owned and not in required list)
    const requiredCanonSet = new Set(requirements.map(r => r.skill));
    const recommendedAdditional = (careerDef?.recommendedAdditional || []).filter(addSkill => {
        const c = normalizeSkillToken(addSkill);
        return !userSkillMap.has(c) && !requiredCanonSet.has(c);
    });

    // Extra user skills beyond role's core checklist
    const extraUserSkills = normalizedUserSkills
        .filter(s => !requiredCanonSet.has(s.canonical))
        .map(s => s.rawName);

    let dataSufficiency = "adequate";
    if (normalizedUserSkills.length === 0 && !hasPracticalEvidence) {
        dataSufficiency = "insufficient";
    } else if (normalizedUserSkills.length < 3 && !hasPracticalEvidence) {
        dataSufficiency = "limited";
    }

    return {
        targetCareer,
        resolvedFrom: resolved.requested,
        careerSupported: Boolean(careerDef),
        wasAutoRecommended: Boolean(resolved.wasAutoRecommended),
        requiredSkills: requirements.map(r => r.label),
        currentSkills: normalizedUserSkills.map(s => s.rawName),
        currentSkillsDetailed: normalizedUserSkills,
        matchedSkills,
        missingSkills,
        missingSkillsDetailed,
        strongSkills,
        skillsRequiringImprovement,
        recommendedAdditionalSkills: recommendedAdditional,
        extraUserSkills,
        comparisonRows,
        matchPercentage,
        dataSufficiency,
        methodology: {
            formula: "Weighted coverage of role requirements (Essential = 2.0, Important = 1.5, Recommended = 1.0): Meets Requirement = 100%, Insufficient Info = 65%, Needs Improvement = 50%, Missing = 0%.",
            earnedWeight: Number(earnedWeight.toFixed(2)),
            totalWeight: Number(totalWeight.toFixed(2)),
            counts
        }
    };
}

// Backwards-compatible wrapper used by /api/analyze-resume, /api/personalized-roadmap, etc.
function calculateSkillGap(currentSkills, targetCareer, profile = {}) {
    const mergedProfile = { ...profile, currentSkills };
    const detailed = calculateDetailedSkillGap(mergedProfile, targetCareer);
    return {
        targetCareer: detailed.targetCareer,
        requiredSkills: detailed.requiredSkills,
        currentSkills: detailed.currentSkills,
        matchedSkills: detailed.matchedSkills,
        missingSkills: detailed.missingSkills,
        matchPercentage: detailed.matchPercentage,
        detailed
    };
}

// Gemini Structured Output Schema for the 10-Section Skill Gap Report
const SKILL_GAP_REPORT_SCHEMA = {
    type: "OBJECT",
    properties: {
        careerProfileSummary: {
            type: "OBJECT",
            properties: {
                careerTarget: { type: "STRING" },
                currentSkillProfileSummary: { type: "STRING" },
                overallAnalysisSummary: { type: "STRING" },
                importantObservations: { type: "ARRAY", items: { type: "STRING" } }
            },
            required: ["careerTarget", "currentSkillProfileSummary", "overallAnalysisSummary", "importantObservations"]
        },
        strengthsAndExistingSkills: {
            type: "OBJECT",
            properties: {
                overview: { type: "STRING" },
                matchingStrengths: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            skill: { type: "STRING" },
                            whyValuable: { type: "STRING" }
                        },
                        required: ["skill", "whyValuable"]
                    }
                },
                foundationalAreas: { type: "ARRAY", items: { type: "STRING" } }
            },
            required: ["overview", "matchingStrengths", "foundationalAreas"]
        },
        missingSkillsAnalysis: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    skill: { type: "STRING" },
                    classification: { type: "STRING" },
                    priority: { type: "STRING" },
                    whyImportant: { type: "STRING" },
                    whereUsedProfessionally: { type: "STRING" },
                    expectedLearningOutcome: { type: "STRING" }
                },
                required: ["skill", "classification", "priority", "whyImportant", "whereUsedProfessionally", "expectedLearningOutcome"]
            }
        },
        skillsRequiringImprovementAnalysis: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    skill: { type: "STRING" },
                    currentKnownProficiency: { type: "STRING" },
                    expectedProficiency: { type: "STRING" },
                    whatToImprove: { type: "STRING" },
                    practicalWaysToImprove: { type: "ARRAY", items: { type: "STRING" } }
                },
                required: ["skill", "currentKnownProficiency", "expectedProficiency", "whatToImprove", "practicalWaysToImprove"]
            }
        },
        personalizedLearningRoadmap: {
            type: "OBJECT",
            properties: {
                timelineBasis: { type: "STRING" },
                phase1Fundamentals: {
                    type: "OBJECT",
                    properties: {
                        timelineEstimate: { type: "STRING" },
                        concepts: { type: "ARRAY", items: { type: "STRING" } },
                        skillsToLearnFirst: { type: "ARRAY", items: { type: "STRING" } },
                        expectedOutcomes: { type: "ARRAY", items: { type: "STRING" } }
                    },
                    required: ["timelineEstimate", "concepts", "skillsToLearnFirst", "expectedOutcomes"]
                },
                phase2Intermediate: {
                    type: "OBJECT",
                    properties: {
                        timelineEstimate: { type: "STRING" },
                        toolsAndTechnologies: { type: "ARRAY", items: { type: "STRING" } },
                        importantConcepts: { type: "ARRAY", items: { type: "STRING" } },
                        handsOnExercises: { type: "ARRAY", items: { type: "STRING" } }
                    },
                    required: ["timelineEstimate", "toolsAndTechnologies", "importantConcepts", "handsOnExercises"]
                },
                phase3Advanced: {
                    type: "OBJECT",
                    properties: {
                        timelineEstimate: { type: "STRING" },
                        advancedConcepts: { type: "ARRAY", items: { type: "STRING" } },
                        industryTools: { type: "ARRAY", items: { type: "STRING" } },
                        practicalImplementation: { type: "ARRAY", items: { type: "STRING" } }
                    },
                    required: ["timelineEstimate", "advancedConcepts", "industryTools", "practicalImplementation"]
                },
                phase4JobReadiness: {
                    type: "OBJECT",
                    properties: {
                        timelineEstimate: { type: "STRING" },
                        portfolioDevelopment: { type: "ARRAY", items: { type: "STRING" } },
                        relevantProjects: { type: "ARRAY", items: { type: "STRING" } },
                        interviewPreparation: { type: "ARRAY", items: { type: "STRING" } },
                        resumeAndCareerPrep: { type: "ARRAY", items: { type: "STRING" } }
                    },
                    required: ["timelineEstimate", "portfolioDevelopment", "relevantProjects", "interviewPreparation", "resumeAndCareerPrep"]
                }
            },
            required: ["timelineBasis", "phase1Fundamentals", "phase2Intermediate", "phase3Advanced", "phase4JobReadiness"]
        },
        recommendedProjects: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    title: { type: "STRING" },
                    description: { type: "STRING" },
                    skillsCovered: { type: "ARRAY", items: { type: "STRING" } },
                    technologiesInvolved: { type: "ARRAY", items: { type: "STRING" } },
                    expectedLearningOutcome: { type: "STRING" }
                },
                required: ["title", "description", "skillsCovered", "technologiesInvolved", "expectedLearningOutcome"]
            }
        },
        toolsAndTechnologies: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    name: { type: "STRING" },
                    category: { type: "STRING" },
                    whyItMatters: { type: "STRING" }
                },
                required: ["name", "category", "whyItMatters"]
            }
        },
        finalRecommendations: {
            type: "OBJECT",
            properties: {
                learnFirst: { type: "ARRAY", items: { type: "STRING" } },
                immediateNextSteps: { type: "ARRAY", items: { type: "STRING" } },
                recommendedLearningOrder: { type: "ARRAY", items: { type: "STRING" } },
                careerPreparationSuggestions: { type: "ARRAY", items: { type: "STRING" } },
                keyFocusAreas: { type: "ARRAY", items: { type: "STRING" } }
            },
            required: ["learnFirst", "immediateNextSteps", "recommendedLearningOrder", "careerPreparationSuggestions", "keyFocusAreas"]
        },
        finalCareerReadinessSummary: {
            type: "OBJECT",
            properties: {
                conclusion: { type: "STRING" },
                currentStrengths: { type: "ARRAY", items: { type: "STRING" } },
                mostImportantGaps: { type: "ARRAY", items: { type: "STRING" } },
                learningPriorities: { type: "ARRAY", items: { type: "STRING" } },
                nextActions: { type: "ARRAY", items: { type: "STRING" } }
            },
            required: ["conclusion", "currentStrengths", "mostImportantGaps", "learningPriorities", "nextActions"]
        }
    },
    required: [
        "careerProfileSummary",
        "strengthsAndExistingSkills",
        "missingSkillsAnalysis",
        "skillsRequiringImprovementAnalysis",
        "personalizedLearningRoadmap",
        "recommendedProjects",
        "toolsAndTechnologies",
        "finalRecommendations",
        "finalCareerReadinessSummary"
    ]
};

function buildSkillGapReportPrompt(profile, deterministicGap) {
    const userContext = {
        targetCareer: deterministicGap.targetCareer,
        degree: profile?.degree || "Not provided",
        branch: profile?.branch || "Not provided",
        specialization: profile?.specialization || "Not provided",
        currentSkills: deterministicGap.currentSkillsDetailed.map(s => ({
            skill: s.rawName,
            knownProficiency: PROFICIENCY_LABEL[s.proficiency] || "Unknown"
        })),
        projects: Array.isArray(profile?.projects) ? profile.projects : [],
        experience: Array.isArray(profile?.experience) ? profile.experience : [],
        certifications: Array.isArray(profile?.certifications) ? profile.certifications : [],
        dataSufficiency: deterministicGap.dataSufficiency
    };

    const deterministicFacts = {
        requiredSkills: deterministicGap.requiredSkills,
        strongSkills: deterministicGap.strongSkills,
        skillsRequiringImprovement: deterministicGap.skillsRequiringImprovement,
        missingSkills: deterministicGap.missingSkillsDetailed,
        recommendedAdditionalSkills: deterministicGap.recommendedAdditionalSkills,
        calculatedReadinessPercentage: deterministicGap.matchPercentage,
        methodology: deterministicGap.methodology.formula
    };

    return `You are Career Bridge AI, a senior career assessment advisor.
Generate a thorough, accurate, beginner-friendly Skill Gap Analysis Report in valid JSON matching the required schema.

STRICT GROUNDING RULES:
1. NEVER invent user skills, projects, experience, certifications, or proficiency levels.
2. If a user skill's proficiency is "Unknown", explicitly write "Unknown" in currentKnownProficiency — never guess Beginner/Intermediate/Advanced.
3. If user profile data is empty or sparse ("dataSufficiency": "${deterministicGap.dataSufficiency}"), clearly state what information is missing in careerProfileSummary.importantObservations and avoid assuming unstated background.
4. For missingSkillsAnalysis: cover the exact missing skills listed in DETERMINISTIC_FACTS.missingSkills (and you may distinguish any recommendedAdditionalSkills clearly as "Additional" vs "Essential"). Do NOT classify any already-existing/matched skill as missing.
5. For skillsRequiringImprovementAnalysis: cover the exact skills in DETERMINISTIC_FACTS.skillsRequiringImprovement.
6. Avoid generic filler paragraphs. Be concrete, role-specific for "${deterministicGap.targetCareer}", and practical for students/early-career candidates.
7. Never fabricate salary figures, job market statistics, or certifications.
8. For personalizedLearningRoadmap timelines, clearly identify them as suggested estimates in timelineBasis (e.g., "Suggested estimates assuming 10-12 hours/week; adjust based on your schedule").
9. recommendedProjects must align with "${deterministicGap.targetCareer}" and bridge the user's actual missing/improvement skills from their current starting point.
10. Keep every entry concise, high-signal, and easy for beginners to read: 1-2 crisp sentences for summaries/descriptions, 2-4 concise items per array, 2-3 recommendedProjects, and 5-7 toolsAndTechnologies.

USER_PROFILE:
${JSON.stringify(userContext, null, 2)}

DETERMINISTIC_FACTS:
${JSON.stringify(deterministicFacts, null, 2)}

Return ONLY valid JSON matching the schema.`;
}

function cleanStringArray(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(v => String(v || "").trim()).filter(Boolean);
}

function validateAndAssembleReport(aiData, deterministicGap, profile = {}) {
    if (!aiData || typeof aiData !== "object" || Array.isArray(aiData)) {
        throw new Error("AI response must be a JSON object.");
    }

    const s1 = aiData.careerProfileSummary;
    const s3 = aiData.strengthsAndExistingSkills;
    const s4 = aiData.missingSkillsAnalysis;
    const s5 = aiData.skillsRequiringImprovementAnalysis;
    const s6 = aiData.personalizedLearningRoadmap;
    const s7 = aiData.recommendedProjects;
    const s8 = aiData.toolsAndTechnologies;
    const s9 = aiData.finalRecommendations;
    const s10 = aiData.finalCareerReadinessSummary;

    if (!s1 || typeof s1.overallAnalysisSummary !== "string" || !s1.overallAnalysisSummary.trim()) {
        throw new Error("AI output is incomplete: missing careerProfileSummary.");
    }
    if (!s3 || typeof s3.overview !== "string" || !s3.overview.trim()) {
        throw new Error("AI output is incomplete: missing strengthsAndExistingSkills.");
    }
    if (!Array.isArray(s4)) {
        throw new Error("AI output is incomplete: missingSkillsAnalysis must be an array.");
    }
    if (!Array.isArray(s5)) {
        throw new Error("AI output is incomplete: skillsRequiringImprovementAnalysis must be an array.");
    }
    if (!s6 || !s6.phase1Fundamentals || !s6.phase2Intermediate || !s6.phase3Advanced || !s6.phase4JobReadiness) {
        throw new Error("AI output is incomplete: personalizedLearningRoadmap is missing phases.");
    }
    if (!Array.isArray(s7) || s7.length === 0) {
        throw new Error("AI output is incomplete: recommendedProjects must contain at least one project.");
    }
    if (!Array.isArray(s8) || s8.length === 0) {
        throw new Error("AI output is incomplete: toolsAndTechnologies must not be empty.");
    }
    if (!s9 || !Array.isArray(s9.immediateNextSteps) || s9.immediateNextSteps.length === 0) {
        throw new Error("AI output is incomplete: finalRecommendations is incomplete.");
    }
    if (!s10 || typeof s10.conclusion !== "string" || !s10.conclusion.trim()) {
        throw new Error("AI output is incomplete: finalCareerReadinessSummary is incomplete.");
    }

    // Ground Missing Skills against deterministic gap (prevent hallucinated missing skills for things user has)
    const userOwnedSet = new Set(deterministicGap.currentSkills.map(normalizeSkillToken));
    const missingMap = new Map(deterministicGap.missingSkillsDetailed.map(m => [m.canonical, m]));

    const groundedMissingAnalysis = [];
    const seenMissing = new Set();

    for (const item of s4) {
        if (!item || !item.skill) continue;
        const canon = normalizeSkillToken(item.skill);
        if (userOwnedSet.has(canon)) continue; // Never show user's existing skill as missing
        if (seenMissing.has(canon)) continue;
        seenMissing.add(canon);

        const det = missingMap.get(canon);
        groundedMissingAnalysis.push({
            skill: det ? det.skill : String(item.skill).trim(),
            classification: det ? det.classification : (String(item.classification).toLowerCase().includes("essential") ? "Essential" : "Additional"),
            priority: det ? det.priority : (["High", "Medium", "Low"].includes(item.priority) ? item.priority : "Medium"),
            whyImportant: String(item.whyImportant || "").trim(),
            whereUsedProfessionally: String(item.whereUsedProfessionally || "").trim(),
            expectedLearningOutcome: String(item.expectedLearningOutcome || "").trim()
        });
    }

    // Ensure every deterministically missing skill appears in Section 4
    for (const det of deterministicGap.missingSkillsDetailed) {
        if (!seenMissing.has(det.canonical)) {
            groundedMissingAnalysis.push({
                skill: det.skill,
                classification: det.classification,
                priority: det.priority,
                whyImportant: `${det.skill} is a core requirement for ${deterministicGap.targetCareer} roles (${det.requiredLevel} level expected).`,
                whereUsedProfessionally: `Used regularly by ${deterministicGap.targetCareer} professionals in day-to-day technical deliverables.`,
                expectedLearningOutcome: `Reach ${det.requiredLevel} working capability in ${det.skill} and demonstrate it in a practical project.`
            });
        }
    }

    // Ground Skills Requiring Improvement (never guess proficiency when Unknown)
    const improvementMap = new Map(
        deterministicGap.skillsRequiringImprovement.map(i => [normalizeSkillToken(i.skill), i])
    );
    const groundedImprovements = [];
    const seenImp = new Set();

    for (const item of s5) {
        if (!item || !item.skill) continue;
        const canon = normalizeSkillToken(item.skill);
        const det = improvementMap.get(canon);
        if (!det || seenImp.has(canon)) continue;
        seenImp.add(canon);

        groundedImprovements.push({
            skill: det.skill,
            currentKnownProficiency: det.knownProficiency, // Always deterministic ("Unknown" if unknown)
            expectedProficiency: det.requiredLevel,
            gapStatus: det.gapStatus,
            whatToImprove: String(item.whatToImprove || det.reason || "").trim(),
            practicalWaysToImprove: cleanStringArray(item.practicalWaysToImprove)
        });
    }

    for (const det of deterministicGap.skillsRequiringImprovement) {
        const canon = normalizeSkillToken(det.skill);
        if (!seenImp.has(canon)) {
            groundedImprovements.push({
                skill: det.skill,
                currentKnownProficiency: det.knownProficiency,
                expectedProficiency: det.requiredLevel,
                gapStatus: det.gapStatus,
                whatToImprove: det.reason,
                practicalWaysToImprove: [
                    `Practice ${det.skill} through targeted exercises aligned with ${det.requiredLevel}-level tasks.`,
                    `Build and document a portfolio project demonstrating ${det.skill}.`
                ]
            });
        }
    }

    // Assemble complete, canonical 10-section Skill Gap Report
    const prioritySkills = groundedMissingAnalysis
        .filter(m => m.classification === "Essential" || m.priority === "High")
        .map(m => m.skill);

    return {
        // Backwards-compatible top-level summary fields
        targetCareer: deterministicGap.targetCareer,
        matchPercentage: deterministicGap.matchPercentage,
        currentSkills: deterministicGap.currentSkills,
        requiredSkills: deterministicGap.requiredSkills,
        matchedSkills: deterministicGap.matchedSkills,
        missingSkills: deterministicGap.missingSkills,
        prioritySkills: prioritySkills.length ? prioritySkills : deterministicGap.missingSkills.slice(0, 5),
        recommendation: cleanStringArray(s9.immediateNextSteps).slice(0, 2).join(" ") || s10.conclusion,
        dataSufficiency: deterministicGap.dataSufficiency,
        methodology: deterministicGap.methodology,
        analysisSource: "ai",

        // Full 10-Section Structured Skill Gap Report
        report: {
            section1CareerProfileSummary: {
                selectedCareer: deterministicGap.targetCareer,
                careerTarget: String(s1.careerTarget || `Job-ready ${deterministicGap.targetCareer}`).trim(),
                currentSkillProfile: deterministicGap.currentSkillsDetailed.map(s => ({
                    skill: s.rawName,
                    knownProficiency: PROFICIENCY_LABEL[s.proficiency] || "Unknown"
                })),
                currentSkillProfileSummary: String(s1.currentSkillProfileSummary).trim(),
                overallAnalysisSummary: String(s1.overallAnalysisSummary).trim(),
                importantObservations: cleanStringArray(s1.importantObservations),
                profileContext: {
                    degree: profile?.degree || "Not provided",
                    branch: profile?.branch || "Not provided",
                    projectsCount: Array.isArray(profile?.projects) ? profile.projects.length : 0,
                    experienceCount: Array.isArray(profile?.experience) ? profile.experience.length : 0,
                    dataSufficiency: deterministicGap.dataSufficiency
                }
            },
            section2SkillGapOverview: {
                readinessPercentage: deterministicGap.matchPercentage,
                methodology: deterministicGap.methodology,
                rows: deterministicGap.comparisonRows
            },
            section3StrengthsAndExistingSkills: {
                overview: String(s3.overview).trim(),
                existingSkills: deterministicGap.currentSkills,
                strongSkills: deterministicGap.strongSkills,
                matchingStrengths: Array.isArray(s3.matchingStrengths)
                    ? s3.matchingStrengths.map(m => ({
                        skill: String(m?.skill || "").trim(),
                        whyValuable: String(m?.whyValuable || "").trim()
                    })).filter(m => m.skill)
                    : [],
                foundationalAreas: cleanStringArray(s3.foundationalAreas),
                extraUserSkills: deterministicGap.extraUserSkills
            },
            section4MissingSkills: groundedMissingAnalysis,
            section5SkillsRequiringImprovement: groundedImprovements,
            section6PersonalizedLearningRoadmap: {
                timelineBasis: String(s6.timelineBasis || "Suggested estimates; timelines vary by weekly study hours.").trim(),
                phase1Fundamentals: {
                    title: "Phase 1 – Fundamentals",
                    timelineEstimate: String(s6.phase1Fundamentals.timelineEstimate || "Suggested estimate: 2–3 weeks").trim(),
                    concepts: cleanStringArray(s6.phase1Fundamentals.concepts),
                    skillsToLearnFirst: cleanStringArray(s6.phase1Fundamentals.skillsToLearnFirst),
                    expectedOutcomes: cleanStringArray(s6.phase1Fundamentals.expectedOutcomes)
                },
                phase2Intermediate: {
                    title: "Phase 2 – Intermediate Skills",
                    timelineEstimate: String(s6.phase2Intermediate.timelineEstimate || "Suggested estimate: 3–4 weeks").trim(),
                    toolsAndTechnologies: cleanStringArray(s6.phase2Intermediate.toolsAndTechnologies),
                    importantConcepts: cleanStringArray(s6.phase2Intermediate.importantConcepts),
                    handsOnExercises: cleanStringArray(s6.phase2Intermediate.handsOnExercises)
                },
                phase3Advanced: {
                    title: "Phase 3 – Advanced Skills",
                    timelineEstimate: String(s6.phase3Advanced.timelineEstimate || "Suggested estimate: 3–4 weeks").trim(),
                    advancedConcepts: cleanStringArray(s6.phase3Advanced.advancedConcepts),
                    industryTools: cleanStringArray(s6.phase3Advanced.industryTools),
                    practicalImplementation: cleanStringArray(s6.phase3Advanced.practicalImplementation)
                },
                phase4JobReadiness: {
                    title: "Phase 4 – Job Readiness",
                    timelineEstimate: String(s6.phase4JobReadiness.timelineEstimate || "Suggested estimate: 2–3 weeks").trim(),
                    portfolioDevelopment: cleanStringArray(s6.phase4JobReadiness.portfolioDevelopment),
                    relevantProjects: cleanStringArray(s6.phase4JobReadiness.relevantProjects),
                    interviewPreparation: cleanStringArray(s6.phase4JobReadiness.interviewPreparation),
                    resumeAndCareerPrep: cleanStringArray(s6.phase4JobReadiness.resumeAndCareerPrep)
                }
            },
            section7RecommendedProjects: s7.map(p => ({
                title: String(p?.title || "").trim(),
                description: String(p?.description || "").trim(),
                skillsCovered: cleanStringArray(p?.skillsCovered),
                technologiesInvolved: cleanStringArray(p?.technologiesInvolved),
                expectedLearningOutcome: String(p?.expectedLearningOutcome || "").trim()
            })).filter(p => p.title && p.description),
            section8ToolsAndTechnologies: s8.map(t => ({
                name: String(t?.name || "").trim(),
                category: String(t?.category || "Tool / Technology").trim(),
                whyItMatters: String(t?.whyItMatters || "").trim()
            })).filter(t => t.name && t.whyItMatters),
            section9FinalRecommendations: {
                learnFirst: cleanStringArray(s9.learnFirst),
                immediateNextSteps: cleanStringArray(s9.immediateNextSteps),
                recommendedLearningOrder: cleanStringArray(s9.recommendedLearningOrder),
                careerPreparationSuggestions: cleanStringArray(s9.careerPreparationSuggestions),
                keyFocusAreas: cleanStringArray(s9.keyFocusAreas)
            },
            section10FinalCareerReadinessSummary: {
                readinessPercentage: deterministicGap.matchPercentage,
                methodology: deterministicGap.methodology,
                conclusion: String(s10.conclusion).trim(),
                currentStrengths: cleanStringArray(s10.currentStrengths),
                mostImportantGaps: cleanStringArray(s10.mostImportantGaps),
                learningPriorities: cleanStringArray(s10.learningPriorities),
                nextActions: cleanStringArray(s10.nextActions)
            }
        }
    };
}

module.exports = {
    CAREER_DEFINITIONS,
    CAREER_ALIASES,
    SKILL_ALIASES,
    SKILL_EQUIVALENTS,
    careers,
    normalizeSkillToken,
    formatSkillLabel,
    normalizeUserSkills,
    resolveTargetCareer,
    calculateDetailedSkillGap,
    calculateSkillGap,
    SKILL_GAP_REPORT_SCHEMA,
    buildSkillGapReportPrompt,
    validateAndAssembleReport
};
