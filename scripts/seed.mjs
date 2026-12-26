import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const dbPath = process.env.STE_DB_PATH
  ? path.isAbsolute(process.env.STE_DB_PATH)
    ? process.env.STE_DB_PATH
    : path.resolve(process.cwd(), process.env.STE_DB_PATH)
  : path.resolve(process.cwd(), "data", "ste.db");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

// Ensure tables exist and seed via lightweight duplicate-safe SQL
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, company_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS simulations (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, segment TEXT NOT NULL,
  inputs_json TEXT NOT NULL, results_json TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, segment TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, team_id TEXT NOT NULL, name TEXT NOT NULL,
  role TEXT NOT NULL, weekly_hour_limit REAL NOT NULL DEFAULT 42,
  monthly_salary REAL NOT NULL DEFAULT 1500, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, team_id TEXT, name TEXT NOT NULL,
  segment TEXT NOT NULL, opening_days INTEGER NOT NULL, opening_hours_per_day REAL NOT NULL,
  required_people_per_day INTEGER NOT NULL, weekly_hour_limit REAL NOT NULL,
  rows_json TEXT NOT NULL, analysis_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, segment TEXT NOT NULL,
  segment_label TEXT NOT NULL, summary TEXT NOT NULL, opening_days INTEGER NOT NULL,
  opening_hours_per_day REAL NOT NULL, required_people_at_once INTEGER NOT NULL,
  current_employees INTEGER NOT NULL, average_monthly_salary REAL NOT NULL,
  weekly_hour_limit REAL NOT NULL, recommended_shifts_json TEXT NOT NULL,
  tips_json TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, company_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '', plan TEXT NOT NULL, billing_cycle TEXT NOT NULL,
  team_size TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'novo', created_at TEXT NOT NULL
);
`);

const now = new Date().toISOString();
const seedDemoUser =
  process.env.NODE_ENV !== "production" || process.env.STE_SEED_DEMO_USER === "true";

if (seedDemoUser) {
  const existingDemo = db.prepare("SELECT id FROM users WHERE email = ?").get("demo@steescalas.com.br");
  if (!existingDemo) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync("SteDemo!2026", salt, 64).toString("hex");
    db.prepare(
      "INSERT INTO users (id, name, email, password_hash, company_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run("user-demo-ste", "Equipe Demo STE", "demo@steescalas.com.br", `scrypt:${salt}:${hash}`, "Mercado Modelo STE", "admin", now);
  }
  console.log(`Banco SQLite inicializado em ${dbPath}. Conta demo garantida; os demais dados demo serão garantidos automaticamente na inicialização da aplicação.`);
} else {
  console.log(`Banco SQLite inicializado em ${dbPath}. Conta demo/admin ignorada em produção (defina STE_SEED_DEMO_USER=true apenas para demonstrações descartáveis).`);
}
db.close();
