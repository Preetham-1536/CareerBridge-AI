// ============================================================
// Career Bridge — AUTHENTICATION, RATE LIMITING & SECURITY
// ============================================================

const crypto = require("crypto");

function createPasswordHash(password) {
    return new Promise((resolve, reject) => {
        const salt = crypto.randomBytes(16).toString("hex");
        crypto.scrypt(password, salt, 64, (error, derivedKey) => {
            if (error) return reject(error);
            resolve(`${salt}:${derivedKey.toString("hex")}`);
        });
    });
}

function verifyPassword(password, storedHash) {
    return new Promise((resolve, reject) => {
        const [salt, savedKeyHex] = String(storedHash || "").split(":");
        if (!salt || !savedKeyHex) return resolve(false);
        crypto.scrypt(password, salt, 64, (error, derivedKey) => {
            if (error) return reject(error);
            const savedKey = Buffer.from(savedKeyHex, "hex");
            if (savedKey.length !== derivedKey.length) return resolve(false);
            resolve(crypto.timingSafeEqual(savedKey, derivedKey));
        });
    });
}

function createAuthToken(user) {
    const secret = process.env.AUTH_TOKEN_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("AUTH_TOKEN_SECRET must be at least 32 characters in backend/.env.");
    }
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({
        sub: String(user.id),
        email: user.email,
        iat: now,
        exp: now + (7 * 24 * 60 * 60)
    })).toString("base64url");
    const unsigned = `${header}.${payload}`;
    const signature = crypto.createHmac("sha256", secret).update(unsigned).digest("base64url");
    return `${unsigned}.${signature}`;
}

function verifyAuthToken(token) {
    const secret = process.env.AUTH_TOKEN_SECRET;
    if (!secret || secret.length < 32) return null;
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const unsigned = `${parts[0]}.${parts[1]}`;
    const expected = crypto.createHmac("sha256", secret).update(unsigned).digest();
    let received;
    try {
        received = Buffer.from(parts[2], "base64url");
    } catch {
        return null;
    }
    if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
    try {
        const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
        if (!payload.sub || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
        return payload;
    } catch {
        return null;
    }
}

function extractBearerToken(req) {
    const authorization = String(req.headers.authorization || "");
    if (authorization.startsWith("Bearer ")) {
        return authorization.slice(7).trim();
    }
    return "";
}

function optionalAuth(req, res, next) {
    const token = extractBearerToken(req);
    if (token) {
        const payload = verifyAuthToken(token);
        if (payload) {
            req.user = { id: payload.sub, email: payload.email };
        }
    }
    next();
}

function requireAuth(req, res, next) {
    const token = extractBearerToken(req);
    const payload = verifyAuthToken(token);
    if (!payload) {
        return res.status(401).json({
            success: false,
            message: "Authentication required. Please sign in to continue."
        });
    }
    req.user = { id: payload.sub, email: payload.email };
    next();
}

function securityHeaders(req, res, next) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
}

function createRateLimiter({ windowMs = 60000, max = 60, message = "Too many requests. Please slow down." } = {}) {
    const hits = new Map();
    setInterval(() => {
        const cutoff = Date.now() - windowMs;
        for (const [key, entry] of hits.entries()) {
            if (entry.resetAt < cutoff) hits.delete(key);
        }
    }, Math.max(30000, windowMs)).unref();

    return (req, res, next) => {
        const key = `${req.user?.id || req.ip || "anon"}:${req.baseUrl}${req.path}`;
        const now = Date.now();
        let entry = hits.get(key);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }
        entry.count++;
        if (entry.count > max) {
            return res.status(429).json({
                success: false,
                message
            });
        }
        next();
    };
}

module.exports = {
    createPasswordHash,
    verifyPassword,
    createAuthToken,
    verifyAuthToken,
    optionalAuth,
    requireAuth,
    securityHeaders,
    createRateLimiter
};
