import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { ident } from "./schema.js";

function sqlType(type) {
  if (type === "number") return "REAL";
  if (type === "boolean") return "INTEGER";
  return "TEXT";
}

export function createSqliteAdapter(filePath) {
  mkdirSync(dirname(filePath), { recursive: true });
  const db = new Database(filePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  function ensureMeta() {
    db.exec(`
      CREATE TABLE IF NOT EXISTS omni_collections (
        name TEXT PRIMARY KEY,
        label TEXT,
        fields TEXT NOT NULL
      );
    `);
  }

  ensureMeta();

  return {
    driver: "sqlite",
    async close() {
      db.close();
    },
    async migrate(schema) {
      ensureMeta();
      for (const collection of schema.collections) {
        const name = ident(collection.name);
        const columns = [
          "id TEXT PRIMARY KEY",
          "created_at TEXT NOT NULL",
          "updated_at TEXT NOT NULL",
          ...collection.fields.map((field) => `${ident(field.name)} ${sqlType(field.type)}`),
        ];
        db.exec(`CREATE TABLE IF NOT EXISTS ${name} (${columns.join(", ")})`);
        const existing = db.prepare(`PRAGMA table_info(${name})`).all().map((row) => row.name);
        for (const field of collection.fields) {
          if (!existing.includes(field.name)) {
            db.exec(`ALTER TABLE ${name} ADD COLUMN ${ident(field.name)} ${sqlType(field.type)}`);
          }
        }
        db.prepare(
          `INSERT INTO omni_collections (name, label, fields) VALUES (?, ?, ?)
           ON CONFLICT(name) DO UPDATE SET label = excluded.label, fields = excluded.fields`,
        ).run(name, collection.label || name, JSON.stringify(collection.fields));
      }
    },
    async listCollections() {
      return db.prepare(`SELECT name, label, fields FROM omni_collections ORDER BY name`).all().map((row) => ({
        name: row.name,
        label: row.label,
        fields: JSON.parse(row.fields),
      }));
    },
    async listRecords(collection, { query = "", limit = 200 } = {}) {
      const name = ident(collection);
      const rows = db.prepare(`SELECT * FROM ${name} ORDER BY updated_at DESC LIMIT ?`).all(limit);
      if (!query) return rows;
      const needle = query.toLowerCase();
      return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
    },
    async getRecord(collection, id) {
      return db.prepare(`SELECT * FROM ${ident(collection)} WHERE id = ?`).get(id) || null;
    },
    async createRecord(collection, data) {
      const name = ident(collection);
      const id = data.id || crypto.randomUUID();
      const now = new Date().toISOString();
      const payload = { ...data, id, created_at: now, updated_at: now };
      const keys = Object.keys(payload).filter((key) => key !== undefined);
      const placeholders = keys.map(() => "?").join(", ");
      db.prepare(`INSERT INTO ${name} (${keys.map(ident).join(", ")}) VALUES (${placeholders})`).run(
        ...keys.map((key) => payload[key] ?? null),
      );
      return this.getRecord(collection, id);
    },
    async updateRecord(collection, id, data) {
      const name = ident(collection);
      const current = await this.getRecord(collection, id);
      if (!current) return null;
      const next = { ...data, updated_at: new Date().toISOString() };
      delete next.id;
      delete next.created_at;
      const keys = Object.keys(next);
      if (!keys.length) return current;
      db.prepare(
        `UPDATE ${name} SET ${keys.map((key) => `${ident(key)} = ?`).join(", ")} WHERE id = ?`,
      ).run(...keys.map((key) => next[key] ?? null), id);
      return this.getRecord(collection, id);
    },
    async deleteRecord(collection, id) {
      const result = db.prepare(`DELETE FROM ${ident(collection)} WHERE id = ?`).run(id);
      return result.changes > 0;
    },
  };
}
