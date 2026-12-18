// ============================================================
// Career Bridge — GENUINE MULTI-LANGUAGE CODE EXECUTOR
// Supports: Python (local + keyless remote fallback),
//           JavaScript (local Node.js + keyless remote fallback),
//           C, C++, Java (free keyless Judge0 CE + Wandbox fallback),
//           SQL (local embedded SQLite via sql.js)
// Never simulates output or auto-passes submissions.
// ============================================================

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

let sqlJsPromise = null;
async function getSqlEngine() {
    if (!sqlJsPromise) {
        const initSqlJs = require("sql.js");
        sqlJsPromise = initSqlJs();
    }
    return sqlJsPromise;
}

const JUDGE0_CE_URL = "https://ce.judge0.com";
const WANDBOX_URL = "https://wandbox.org/api/compile.json";

const JUDGE0_LANG_IDS = {
    c: 50,         // C (GCC 9.2.0)
    cpp: 54,       // C++ (GCC 9.2.0)
    java: 62,      // Java (OpenJDK 13.0.1)
    python: 71,    // Python (3.8.1)
    javascript: 63 // JavaScript (Node.js 12.14.0)
};

const WANDBOX_COMPILERS = {
    c: "gcc-head-c",
    cpp: "gcc-head",
    java: "openjdk-head",
    python: "cpython-head",
    javascript: "nodejs-head"
};

function normalizeOutput(str) {
    return String(str || "")
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => line.replace(/[ \t]+$/g, ""))
        .join("\n")
        .trim();
}

function runLocalProcess(command, args, stdinText, cwd, timeoutMs = 3500) {
    return new Promise((resolve) => {
        const start = process.hrtime.bigint();
        let stdout = "";
        let stderr = "";
        let killedForTimeout = false;
        const MAX_OUT = 128 * 1024;

        let child;
        try {
            child = spawn(command, args, {
                cwd,
                stdio: ["pipe", "pipe", "pipe"],
                windowsHide: true,
                env: {
                    PATH: process.env.PATH || "",
                    SYSTEMROOT: process.env.SYSTEMROOT || "",
                    TEMP: cwd,
                    TMP: cwd
                }
            });
        } catch (err) {
            return resolve({
                spawnError: err.message,
                exitCode: -1,
                stdout: "",
                stderr: err.message,
                timeSec: "0.000"
            });
        }

        const timer = setTimeout(() => {
            killedForTimeout = true;
            try {
                child.kill("SIGKILL");
            } catch {
                // ignore
            }
        }, timeoutMs);

        child.stdout.on("data", (chunk) => {
            if (stdout.length < MAX_OUT) {
                stdout += chunk.toString("utf8").slice(0, MAX_OUT - stdout.length);
            }
        });

        child.stderr.on("data", (chunk) => {
            if (stderr.length < MAX_OUT) {
                stderr += chunk.toString("utf8").slice(0, MAX_OUT - stderr.length);
            }
        });

        child.on("error", (err) => {
            clearTimeout(timer);
            const elapsed = Number(process.hrtime.bigint() - start) / 1e9;
            resolve({
                spawnError: err.message,
                exitCode: -1,
                stdout,
                stderr: stderr || err.message,
                timeSec: elapsed.toFixed(3)
            });
        });

        child.on("close", (code) => {
            clearTimeout(timer);
            const elapsed = Number(process.hrtime.bigint() - start) / 1e9;
            resolve({
                exitCode: typeof code === "number" ? code : -1,
                timedOut: killedForTimeout,
                stdout,
                stderr,
                timeSec: elapsed.toFixed(3)
            });
        });

        try {
            if (stdinText !== undefined && stdinText !== null) {
                child.stdin.write(String(stdinText));
            }
            child.stdin.end();
        } catch {
            // ignore broken pipe
        }
    });
}

async function executeLocalScript(language, code, stdinText, timeoutMs = 3500) {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cb-run-"));
    try {
        if (language === "python") {
            const filePath = path.join(tmpDir, "main.py");
            fs.writeFileSync(filePath, code, "utf8");
            const res = await runLocalProcess("python", ["-I", filePath], stdinText, tmpDir, timeoutMs);
            if (res.spawnError && /ENOENT/i.test(res.spawnError)) {
                return null; // allow remote fallback
            }
            if (res.timedOut) {
                return {
                    statusId: 5,
                    statusDescription: "Time Limit Exceeded",
                    stdout: res.stdout,
                    stderr: "Execution exceeded time limit.",
                    compileOutput: "",
                    time: res.timeSec,
                    memory: null,
                    engine: "local-python"
                };
            }
            const ok = res.exitCode === 0;
            return {
                statusId: ok ? 3 : 11,
                statusDescription: ok ? "Accepted" : "Runtime Error",
                stdout: res.stdout,
                stderr: res.stderr,
                compileOutput: "",
                time: res.timeSec,
                memory: null,
                engine: "local-python"
            };
        }

        if (language === "javascript") {
            const filePath = path.join(tmpDir, "main.js");
            fs.writeFileSync(filePath, code, "utf8");
            const res = await runLocalProcess(
                process.execPath,
                ["--max-old-space-size=128", filePath],
                stdinText,
                tmpDir,
                timeoutMs
            );
            if (res.timedOut) {
                return {
                    statusId: 5,
                    statusDescription: "Time Limit Exceeded",
                    stdout: res.stdout,
                    stderr: "Execution exceeded time limit.",
                    compileOutput: "",
                    time: res.timeSec,
                    memory: null,
                    engine: "local-node"
                };
            }
            const ok = res.exitCode === 0;
            return {
                statusId: ok ? 3 : 11,
                statusDescription: ok ? "Accepted" : "Runtime Error",
                stdout: res.stdout,
                stderr: res.stderr,
                compileOutput: "",
                time: res.timeSec,
                memory: null,
                engine: "local-node"
            };
        }

        return null;
    } finally {
        try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {
            // ignore cleanup errors
        }
    }
}

async function executeJudge0CE(language, code, stdinText) {
    const languageId = JUDGE0_LANG_IDS[language];
    if (!languageId) throw new Error(`Unsupported language for Judge0 CE: ${language}`);

    const createdRes = await fetch(`${JUDGE0_CE_URL}/submissions?base64_encoded=false&wait=true`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            source_code: code,
            language_id: languageId,
            stdin: String(stdinText || ""),
            cpu_time_limit: 2,
            wall_time_limit: 5,
            memory_limit: 128000
        }),
        signal: AbortSignal.timeout(18000)
    });

    const data = await createdRes.json().catch(() => null);
    if (!createdRes.ok || !data) {
        throw new Error(`Judge0 CE failed (${createdRes.status})`);
    }

    // If still queued/processing, poll briefly
    let result = data;
    if (result.token && (!result.status || [1, 2].includes(result.status.id))) {
        for (let attempt = 0; attempt < 10; attempt++) {
            await new Promise((r) => setTimeout(r, 700));
            const pollRes = await fetch(
                `${JUDGE0_CE_URL}/submissions/${encodeURIComponent(result.token)}?base64_encoded=false`,
                { signal: AbortSignal.timeout(10000) }
            );
            const polled = await pollRes.json().catch(() => null);
            if (polled && polled.status && ![1, 2].includes(polled.status.id)) {
                result = polled;
                break;
            }
        }
    }

    return {
        statusId: result.status?.id || 13,
        statusDescription: result.status?.description || "Unknown",
        stdout: result.stdout || "",
        stderr: result.stderr || "",
        compileOutput: result.compile_output || "",
        time: result.time || null,
        memory: result.memory || null,
        engine: "judge0-ce"
    };
}

async function executeWandbox(language, code, stdinText) {
    const compiler = WANDBOX_COMPILERS[language];
    if (!compiler) throw new Error(`Unsupported language for Wandbox: ${language}`);

    const start = Date.now();
    const response = await fetch(WANDBOX_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            compiler,
            code,
            stdin: String(stdinText || ""),
            "compiler-option-raw": language === "cpp" ? "-O2 -std=c++17" : language === "c" ? "-O2 -std=c11" : ""
        }),
        signal: AbortSignal.timeout(18000)
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
        throw new Error(`Wandbox failed (${response.status})`);
    }

    const elapsed = ((Date.now() - start) / 1000).toFixed(3);
    const compileError = String(data.compiler_error || "").trim();
    const programError = String(data.program_error || "").trim();
    const exitOk = String(data.status) === "0" && !data.signal;

    let statusId = 3;
    let statusDescription = "Accepted";
    if (compileError) {
        statusId = 6;
        statusDescription = "Compilation Error";
    } else if (!exitOk) {
        statusId = 11;
        statusDescription = data.signal ? `Runtime Error (${data.signal})` : "Runtime Error";
    }

    return {
        statusId,
        statusDescription,
        stdout: data.program_output || "",
        stderr: programError,
        compileOutput: compileError,
        time: elapsed,
        memory: null,
        engine: "wandbox"
    };
}

function formatSqlResults(execResults) {
    if (!Array.isArray(execResults) || execResults.length === 0) {
        return { text: "(0 rows)", columns: [], rows: [] };
    }
    const last = execResults[execResults.length - 1];
    const columns = last.columns || [];
    const rows = last.values || [];
    const header = columns.join(" | ");
    const body = rows.map((r) => r.map((v) => (v === null ? "NULL" : String(v))).join(" | "));
    const text = [header, ...body].join("\n").trim();
    return { text, columns, rows };
}

async function executeSql(query, setupSql = "") {
    const start = process.hrtime.bigint();
    const SQL = await getSqlEngine();
    const db = new SQL.Database();
    try {
        if (setupSql && String(setupSql).trim()) {
            db.run(String(setupSql));
        }
        const trimmed = String(query || "").trim();
        if (!trimmed) {
            return {
                statusId: 11,
                statusDescription: "Runtime Error",
                stdout: "",
                stderr: "SQL query cannot be empty.",
                compileOutput: "",
                time: "0.000",
                memory: null,
                columns: [],
                rows: [],
                engine: "sqlite-wasm"
            };
        }

        // Prevent destructive PRAGMA or ATTACH outside sandbox
        if (/\bATTACH\s+DATABASE\b/i.test(trimmed)) {
            return {
                statusId: 11,
                statusDescription: "Runtime Error",
                stdout: "",
                stderr: "ATTACH DATABASE is not permitted.",
                compileOutput: "",
                time: "0.000",
                memory: null,
                columns: [],
                rows: [],
                engine: "sqlite-wasm"
            };
        }

        const execResults = db.exec(trimmed);
        const formatted = formatSqlResults(execResults);
        const elapsed = (Number(process.hrtime.bigint() - start) / 1e9).toFixed(3);

        return {
            statusId: 3,
            statusDescription: "Accepted",
            stdout: formatted.text,
            stderr: "",
            compileOutput: "",
            time: elapsed,
            memory: null,
            columns: formatted.columns,
            rows: formatted.rows,
            engine: "sqlite-wasm"
        };
    } catch (err) {
        const elapsed = (Number(process.hrtime.bigint() - start) / 1e9).toFixed(3);
        return {
            statusId: 6,
            statusDescription: "SQL Error",
            stdout: "",
            stderr: err.message || "SQL execution error",
            compileOutput: err.message || "SQL execution error",
            time: elapsed,
            memory: null,
            columns: [],
            rows: [],
            engine: "sqlite-wasm"
        };
    } finally {
        db.close();
    }
}

async function executeCode({ language, code, stdin = "", setupSql = "" }) {
    if (language === "sql") {
        return executeSql(code, setupSql);
    }

    if (language === "python" || language === "javascript") {
        const localRes = await executeLocalScript(language, code, stdin);
        if (localRes) return localRes;
    }

    // Remote keyless execution for C, C++, Java (or Python/JS if local unavailable)
    let judgeErr = null;
    try {
        return await executeJudge0CE(language, code, stdin);
    } catch (err) {
        judgeErr = err;
    }

    try {
        return await executeWandbox(language, code, stdin);
    } catch (wandboxErr) {
        throw new Error(
            `Execution service unavailable (${judgeErr?.message || ""}; ${wandboxErr.message}).`
        );
    }
}

module.exports = {
    SUPPORTED_LANGUAGES: ["python", "javascript", "c", "cpp", "java", "sql"],
    normalizeOutput,
    executeCode,
    executeSql
};
