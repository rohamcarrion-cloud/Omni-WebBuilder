import mysql from "mysql2/promise";
import { ident } from "./schema.js";
import { config } from "../config.js";

function sqlType(type) {
  if (type === "number") return "DOUBLE";
  if (type === "boolean") return "TINYINT(1)";
  if (type === "datetime") return "VARCHAR(40)";
  return "TEXT";
}

export async function createMysqlAdapter(databaseName) {
  const admin = await mysql.createConnection({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
    multipleStatements: true,
  });
  const dbName = ident(databaseName);
  try {
    await admin.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  } finally {
    await admin.end();
  }

  const pool = mysql.createPool({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
    database: dbName,
    waitForConnections: true,
    connectionLimit: 5,
  });

  async function ensureMeta() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS omni_collections (
        name VARCHAR(64) PRIMARY KEY,
        label VARCHAR(128),
        fields JSON NOT NULL
      )
    `);
  }

  await ensureMeta();

  return {
    driver: "mysql",
    async close() {
      await pool.end();
    },
    async migrate(schema) {
      await ensureMeta();
      for (const collection of schema.collections) {
        const name = ident(collection.name);
        const columns = [
          "id VARCHAR(64) PRIMARY KEY",
          "created_at VARCHAR(40) NOT NULL",
          "updated_at VARCHAR(40) NOT NULL",
          ...collection.fields.map((field) => `\`${ident(field.name)}\` ${sqlType(field.type)}`),
        ];
        await pool.query(`CREATE TABLE IF NOT EXISTS \`${name}\` (${columns.join(", ")})`);
        const [existing] = await pool.query(`SHOW COLUMNS FROM \`${name}\``);
        const names = existing.map((row) => row.Field);
        for (const field of collection.fields) {
          if (!names.includes(field.name)) {
            await pool.query(
              `ALTER TABLE \`${name}\` ADD COLUMN \`${ident(field.name)}\` ${sqlType(field.type)}`,
            );
          }
        }
        await pool.query(
          `INSERT INTO omni_collections (name, label, fields) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE label = VALUES(label), fields = VALUES(fields)`,
          [name, collection.label || name, JSON.stringify(collection.fields)],
        );
      }
    },
    async listCollections() {
      const [rows] = await pool.query(`SELECT name, label, fields FROM omni_collections ORDER BY name`);
      return rows.map((row) => ({
        name: row.name,
        label: row.label,
        fields: typeof row.fields === "string" ? JSON.parse(row.fields) : row.fields,
      }));
    },
    async listRecords(collection, { query = "", limit = 200 } = {}) {
      const [rows] = await pool.query(
        `SELECT * FROM \`${ident(collection)}\` ORDER BY updated_at DESC LIMIT ?`,
        [limit],
      );
      if (!query) return rows;
      const needle = query.toLowerCase();
      return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
    },
    async getRecord(collection, id) {
      const [rows] = await pool.query(`SELECT * FROM \`${ident(collection)}\` WHERE id = ?`, [id]);
      return rows[0] || null;
    },
    async createRecord(collection, data) {
      const id = data.id || crypto.randomUUID();
      const now = new Date().toISOString();
      const payload = { ...data, id, created_at: now, updated_at: now };
      const keys = Object.keys(payload);
      await pool.query(
        `INSERT INTO \`${ident(collection)}\` (${keys.map((key) => `\`${ident(key)}\``).join(", ")})
         VALUES (${keys.map(() => "?").join(", ")})`,
        keys.map((key) => payload[key] ?? null),
      );
      return this.getRecord(collection, id);
    },
    async updateRecord(collection, id, data) {
      const current = await this.getRecord(collection, id);
      if (!current) return null;
      const next = { ...data, updated_at: new Date().toISOString() };
      delete next.id;
      delete next.created_at;
      const keys = Object.keys(next);
      if (!keys.length) return current;
      await pool.query(
        `UPDATE \`${ident(collection)}\` SET ${keys.map((key) => `\`${ident(key)}\` = ?`).join(", ")} WHERE id = ?`,
        [...keys.map((key) => next[key] ?? null), id],
      );
      return this.getRecord(collection, id);
    },
    async deleteRecord(collection, id) {
      const [result] = await pool.query(`DELETE FROM \`${ident(collection)}\` WHERE id = ?`, [id]);
      return result.affectedRows > 0;
    },
  };
}
