import express from "express";
import cors from "cors";
import multer from "multer";
import bcrypt from "bcryptjs";
import { DatabaseSync } from "node:sqlite";
import mysql from "mysql2/promise";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectDir = process.env.OMNI_PROJECT_DIR || resolve(process.cwd(), "..");
const manifest = JSON.parse(readFileSync(resolve(projectDir, "omni.json"), "utf8"));
const port = Number(process.env.PORT || 5600);
mkdirSync(resolve(projectDir, "uploads"), { recursive: true });
mkdirSync(resolve(projectDir, "data"), { recursive: true });

function ident(name) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error("Invalid identifier");
  return name;
}

async function openDb() {
  if (manifest.database === "mysql") {
    const pool = mysql.createPool({
      host: process.env.MYSQL_HOST || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || 3307),
      user: process.env.MYSQL_USER || "omni",
      password: process.env.MYSQL_PASSWORD || "omni",
      database: `omni_${String(manifest.id).replaceAll("-", "").slice(0, 24)}`,
    });
    return {
      async all(sql, params = []) {
        const [rows] = await pool.query(sql, params);
        return rows;
      },
      async get(sql, params = []) {
        const rows = await this.all(sql, params);
        return rows[0] || null;
      },
      async run(sql, params = []) {
        await pool.query(sql, params);
      },
    };
  }

  const db = new DatabaseSync(resolve(projectDir, "data/app.sqlite"));
  return {
    async all(sql, params = []) {
      return db.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return db.prepare(sql).get(...params) || null;
    },
    async run(sql, params = []) {
      db.prepare(sql).run(...params);
    },
  };
}

const db = await openDb();
const app = express();
const upload = multer({ dest: resolve(projectDir, "uploads") });
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(resolve(projectDir, "uploads")));

function tokenFrom(req) {
  return (req.headers.authorization || "").replace(/^Bearer /, "");
}

async function currentUser(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const session = await db.get(`SELECT * FROM sessions WHERE token = ?`, [token]);
  if (!session) return null;
  return db.get(`SELECT id, email, name FROM users WHERE id = ?`, [session.user_id]);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, database: manifest.database });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || password.length < 8) {
      res.status(400).json({ error: "Email and a password of at least 8 characters are required" });
      return;
    }
    const existing = await db.get(`SELECT id FROM users WHERE email = ?`, [email]);
    if (existing) {
      res.status(409).json({ error: "That email is already registered" });
      return;
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.run(
      `INSERT INTO users (id, created_at, updated_at, email, password_hash, name) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, now, now, email, bcrypt.hashSync(password, 10), req.body.name || ""],
    );
    const token = crypto.randomUUID();
    await db.run(
      `INSERT INTO sessions (id, created_at, updated_at, user_id, token, expires_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), now, now, id, token, new Date(Date.now() + 86400000 * 14).toISOString()],
    );
    res.json({ token, user: { id, email, name: req.body.name || "" } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = await db.get(`SELECT * FROM users WHERE email = ?`, [email]);
    if (!user || !bcrypt.compareSync(String(req.body.password || ""), user.password_hash)) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    const now = new Date().toISOString();
    const token = crypto.randomUUID();
    await db.run(
      `INSERT INTO sessions (id, created_at, updated_at, user_id, token, expires_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), now, now, user.id, token, new Date(Date.now() + 86400000 * 14).toISOString()],
    );
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/auth/me", async (req, res) => {
  const user = await currentUser(req);
  if (!user) {
    res.status(401).json({ error: "Not signed in" });
    return;
  }
  res.json({ user });
});

app.get("/api/collections/:name", async (req, res) => {
  try {
    const rows = await db.all(`SELECT * FROM ${ident(req.params.name)} ORDER BY updated_at DESC`);
    res.json({ records: rows });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/collections/:name", async (req, res) => {
  try {
    if (manifest.auth) {
      const user = await currentUser(req);
      if (!user) {
        res.status(401).json({ error: "Sign in required" });
        return;
      }
    }
    const collection = (manifest.schema?.collections || []).find((item) => item.name === req.params.name);
    if (!collection) {
      res.status(404).json({ error: "Unknown collection" });
      return;
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const fields = collection.fields.map((field) => field.name);
    const values = fields.map((field) => req.body[field] ?? null);
    await db.run(
      `INSERT INTO ${ident(collection.name)} (id, created_at, updated_at, ${fields.map(ident).join(", ")})
       VALUES (?, ?, ?, ${fields.map(() => "?").join(", ")})`,
      [id, now, now, ...values],
    );
    res.json({ record: await db.get(`SELECT * FROM ${ident(collection.name)} WHERE id = ?`, [id]) });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/uploads", upload.single("file"), (req, res) => {
  res.json({ path: `/uploads/${req.file.filename}`, filename: req.file.originalname });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Project API on ${port}`);
});
