// ============================================================
// Career Bridge — GEMINI AI SERVICE
// Uses exclusively the GEMINI_API_KEY configured in backend/.env.
// ============================================================

const GEMINI_MODELS = [
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite",
    "gemini-3.1-flash-lite-preview"
];

function parseAIJson(text) {
    if (typeof text !== "string" || !text.trim()) {
        throw new Error("AI returned an empty response.");
    }
    try {
        return JSON.parse(text);
    } catch {
        const cleaned = text
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();
        try {
            return JSON.parse(cleaned);
        } catch {
            // Try extracting outermost JSON object or array
            const objStart = cleaned.indexOf("{");
            const objEnd = cleaned.lastIndexOf("}");
            if (objStart >= 0 && objEnd > objStart) {
                return JSON.parse(cleaned.slice(objStart, objEnd + 1));
            }
            const arrStart = cleaned.indexOf("[");
            const arrEnd = cleaned.lastIndexOf("]");
            if (arrStart >= 0 && arrEnd > arrStart) {
                return JSON.parse(cleaned.slice(arrStart, arrEnd + 1));
            }
            throw new Error("AI returned invalid JSON.");
        }
    }
}

async function askGemini(prompt, options = {}) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "PASTE_YOUR_API_KEY_HERE") {
        const err = new Error("GEMINI_API_KEY is missing in backend/.env.");
        err.code = "AI_CONFIG_MISSING";
        err.statusCode = 500;
        throw err;
    }

    const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 45000;
    const responseSchema = options.responseSchema || null;
    const thinkingLevel = options.thinkingLevel || "low";
    const expectJson = options.expectJson !== false;
    const maxAttemptsPerModel = 2;

    let lastError = null;
    let sawTimeout = false;
    let sawRateLimit = false;

    for (const model of GEMINI_MODELS) {
        let useSchemaForModel = Boolean(responseSchema && expectJson);
        let useThinkingConfig = Boolean(thinkingLevel);

        for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt++) {
            try {
                const generationConfig = {
                    ...(expectJson ? { responseMimeType: "application/json" } : {}),
                    ...(useThinkingConfig ? { thinkingConfig: { thinkingLevel } } : {}),
                    ...(useSchemaForModel ? { responseSchema } : {})
                };

                const response = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "x-goog-api-key": apiKey
                        },
                        signal: AbortSignal.timeout(timeoutMs),
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }, ...(Array.isArray(options.attachments) ? options.attachments : [])] }],
                            generationConfig
                        })
                    }
                );

                const responseText = await response.text();

                if (response.ok) {
                    const result = JSON.parse(responseText);
                    const text =
                        result?.candidates?.[0]?.content?.parts
                            ?.map((part) => part.text || "")
                            .join("") || "";

                    if (!text) {
                        const emptyErr = new Error(`${model} returned an empty response.`);
                        emptyErr.code = "AI_EMPTY_RESPONSE";
                        throw emptyErr;
                    }
                    return text;
                }

                if (response.status === 400 && (useSchemaForModel || useThinkingConfig)) {
                    useSchemaForModel = false;
                    useThinkingConfig = false;
                    continue;
                }

                if (response.status === 404) {
                    lastError = new Error(`Model ${model} unavailable (404).`);
                    break;
                }

                if (response.status === 503) {
                    lastError = new Error(`${model} is temporarily overloaded (503).`);
                    if (attempt < maxAttemptsPerModel) {
                        await new Promise((r) => setTimeout(r, 800));
                        continue;
                    }
                    break;
                }

                if (response.status === 429) {
                    sawRateLimit = true;
                    lastError = new Error("Gemini API rate limit exceeded (429).");
                    const isDailyQuota = /PerDay|exceeded your current quota/i.test(responseText);
                    if (!isDailyQuota && attempt < maxAttemptsPerModel) {
                        await new Promise((r) => setTimeout(r, 1200));
                        continue;
                    }
                    break;
                }

                if ([500, 502, 504].includes(response.status)) {
                    lastError = new Error(`${model} returned HTTP ${response.status}.`);
                    if (attempt < maxAttemptsPerModel) {
                        await new Promise((r) => setTimeout(r, 1000));
                        continue;
                    }
                    break;
                }

                const fatalErr = new Error(`Gemini API request failed with HTTP ${response.status}.`);
                fatalErr.code = response.status === 401 || response.status === 403 ? "AI_AUTH_ERROR" : "AI_REQUEST_ERROR";
                fatalErr.statusCode = 502;
                throw fatalErr;
            } catch (error) {
                if (error.code === "AI_AUTH_ERROR" || error.code === "AI_REQUEST_ERROR") {
                    throw error;
                }
                if (error.name === "TimeoutError" || error.name === "AbortError") {
                    sawTimeout = true;
                    lastError = new Error(`AI service timed out after ${Math.round(timeoutMs / 1000)}s.`);
                    lastError.code = "AI_TIMEOUT";
                    break;
                }
                lastError = error;
                if (attempt < maxAttemptsPerModel) {
                    await new Promise((r) => setTimeout(r, 900));
                    continue;
                }
                break;
            }
        }
    }

    if (sawTimeout) {
        const err = new Error("AI analysis timed out while waiting for a response. Please try again.");
        err.code = "AI_TIMEOUT";
        err.statusCode = 504;
        throw err;
    }
    if (sawRateLimit) {
        const err = new Error("AI service is temporarily rate-limited. Please wait a moment and retry.");
        err.code = "AI_RATE_LIMIT";
        err.statusCode = 503;
        throw err;
    }
    const err = new Error(lastError?.message || "Gemini AI is temporarily unavailable.");
    err.code = "AI_UNAVAILABLE";
    err.statusCode = 502;
    throw err;
}

module.exports = {
    GEMINI_MODELS,
    askGemini,
    parseAIJson
};
