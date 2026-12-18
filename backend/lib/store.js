// ============================================================
// Career Bridge — USER-SCOPED PERSISTENCE STORE
// Primary: Firebase Firestore (when configured & connected)
// Fallback/Mirror: Local JSON store in backend/data/db.json
// ============================================================

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(__dirname, "..", "data");
const LOCAL_DB_PATH = path.join(DATA_DIR, "local-store.json");

function ensureLocalStore() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_DB_PATH)) {
        fs.writeFileSync(
            LOCAL_DB_PATH,
            JSON.stringify({ collections: {} }, null, 2),
            "utf8"
        );
    }
}

function readLocalDb() {
    ensureLocalStore();
    try {
        const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" && parsed.collections
            ? parsed
            : { collections: {} };
    } catch {
        return { collections: {} };
    }
}

function writeLocalDb(db) {
    ensureLocalStore();
    const tmp = `${LOCAL_DB_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmp, LOCAL_DB_PATH);
}

function sanitizeForFirestore(val) {
    if (val === undefined) return null;
    if (val === null || typeof val !== "object") return val;
    if (Array.isArray(val)) return val.map(sanitizeForFirestore);
    if (val instanceof Date) return val.toISOString();
    const out = {};
    for (const [k, v] of Object.entries(val)) {
        if (v !== undefined) {
            out[k] = sanitizeForFirestore(v);
        }
    }
    return out;
}

class DataStore {
    constructor() {
        this.firebaseDb = null;
        this.firebaseReady = false;
    }

    attachFirestore(db) {
        this.firebaseDb = db;
        this.firebaseReady = Boolean(db);
    }

    generateId(prefix = "rec") {
        return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
    }

    async getDoc(collection, docId) {
        const key = String(docId);
        if (this.firebaseReady && this.firebaseDb) {
            try {
                const snap = await this.firebaseDb.collection(collection).doc(key).get();
                if (snap.exists) {
                    return { id: snap.id, ...snap.data() };
                }
            } catch (err) {
                console.warn(`Firestore getDoc(${collection}/${key}) failed, using local fallback:`, err.message);
            }
        }
        const db = readLocalDb();
        const col = db.collections[collection] || {};
        return col[key] ? { id: key, ...col[key] } : null;
    }

    async setDoc(collection, docId, data, merge = true) {
        const key = String(docId);
        const clean = sanitizeForFirestore({ ...data, id: key, updatedAt: new Date().toISOString() });

        // Always update local fallback mirror so reads remain consistent even if offline
        const db = readLocalDb();
        if (!db.collections[collection]) db.collections[collection] = {};
        db.collections[collection][key] = merge && db.collections[collection][key]
            ? { ...db.collections[collection][key], ...clean }
            : clean;
        writeLocalDb(db);

        if (this.firebaseReady && this.firebaseDb) {
            try {
                await this.firebaseDb.collection(collection).doc(key).set(clean, { merge });
            } catch (err) {
                console.warn(`Firestore setDoc(${collection}/${key}) failed:`, err.message);
            }
        }
        return db.collections[collection][key];
    }

    async addDoc(collection, data) {
        const id = data.id || this.generateId(collection.slice(0, 4));
        const clean = sanitizeForFirestore({
            ...data,
            id,
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        const db = readLocalDb();
        if (!db.collections[collection]) db.collections[collection] = {};
        db.collections[collection][id] = clean;
        writeLocalDb(db);

        if (this.firebaseReady && this.firebaseDb) {
            try {
                await this.firebaseDb.collection(collection).doc(id).set(clean);
            } catch (err) {
                console.warn(`Firestore addDoc(${collection}) failed:`, err.message);
            }
        }
        return clean;
    }

    async deleteDoc(collection, docId) {
        const key = String(docId);
        const db = readLocalDb();
        if (db.collections[collection]) {
            delete db.collections[collection][key];
            writeLocalDb(db);
        }
        if (this.firebaseReady && this.firebaseDb) {
            try {
                await this.firebaseDb.collection(collection).doc(key).delete();
            } catch (err) {
                console.warn(`Firestore deleteDoc(${collection}/${key}) failed:`, err.message);
            }
        }
        return true;
    }

    async listByUser(collection, userId, limit = 100) {
        const uid = String(userId);
        let items = [];
        if (this.firebaseReady && this.firebaseDb) {
            try {
                const snap = await this.firebaseDb
                    .collection(collection)
                    .where("userId", "==", uid)
                    .limit(limit)
                    .get();
                items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            } catch (err) {
                console.warn(`Firestore listByUser(${collection}) failed, using local fallback:`, err.message);
            }
        }
        if (items.length === 0) {
            const db = readLocalDb();
            const col = db.collections[collection] || {};
            items = Object.values(col).filter((item) => item && item.userId === uid);
        }
        items.sort((a, b) => String(b.createdAt || b.updatedAt || "").localeCompare(String(a.createdAt || a.updatedAt || "")));
        return items.slice(0, limit);
    }

    async findUserByEmail(email) {
        const normalized = String(email || "").trim().toLowerCase();
        if (!normalized) return null;
        if (this.firebaseReady && this.firebaseDb) {
            try {
                const snap = await this.firebaseDb
                    .collection("users")
                    .where("email", "==", normalized)
                    .limit(1)
                    .get();
                if (!snap.empty) {
                    const doc = snap.docs[0];
                    return { id: doc.id, ...doc.data() };
                }
            } catch (err) {
                console.warn("Firestore findUserByEmail failed, using local fallback:", err.message);
            }
        }
        const db = readLocalDb();
        const users = db.collections.users || {};
        return Object.values(users).find((u) => u && u.email === normalized) || null;
    }
}

module.exports = new DataStore();
