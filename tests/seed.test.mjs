import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { SCHEMA_SQL } from "../lib/db.ts";
import {
  DEMO_USER_EMAIL,
  SEED_TEMPLATES,
  isDemoSeedEnabled,
  seedDatabase,
} from "../lib/seed.ts";

function createInMemoryDb() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA_SQL);
  return db;
}

function withEnv(overrides, fn) {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    STE_SEED_DEMO_USER: process.env.STE_SEED_DEMO_USER,
  };
  try {
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    return fn();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

test("seedDatabase disables demo admin and sample leads in production by default", () => {
  withEnv({ NODE_ENV: "production", STE_SEED_DEMO_USER: undefined }, () => {
    assert.equal(isDemoSeedEnabled(), false);
    const db = createInMemoryDb();
    try {
      seedDatabase(db);
      const templates = db.prepare("SELECT COUNT(*) AS total FROM templates").get();
      const users = db.prepare("SELECT COUNT(*) AS total FROM users").get();
      const leads = db.prepare("SELECT COUNT(*) AS total FROM leads").get();
      assert.equal(Number(templates.total), SEED_TEMPLATES.length);
      assert.equal(Number(users.total), 0);
      assert.equal(Number(leads.total), 0);
    } finally {
      db.close();
    }
  });
});

test("seedDatabase creates demo admin in production when STE_SEED_DEMO_USER=true", () => {
  withEnv({ NODE_ENV: "production", STE_SEED_DEMO_USER: "true" }, () => {
    assert.equal(isDemoSeedEnabled(), true);
    const db = createInMemoryDb();
    try {
      seedDatabase(db);
      const templates = db.prepare("SELECT COUNT(*) AS total FROM templates").get();
      const demoUser = db
        .prepare("SELECT email, role FROM users WHERE email = ?")
        .get(DEMO_USER_EMAIL);
      assert.equal(Number(templates.total), SEED_TEMPLATES.length);
      assert.ok(demoUser);
      assert.equal(demoUser.email, DEMO_USER_EMAIL);
      assert.equal(demoUser.role, "admin");
    } finally {
      db.close();
    }
  });
});

test("seedDatabase creates demo admin in development by default", () => {
  withEnv({ NODE_ENV: "development", STE_SEED_DEMO_USER: undefined }, () => {
    assert.equal(isDemoSeedEnabled(), true);
    const db = createInMemoryDb();
    try {
      seedDatabase(db);
      const templates = db.prepare("SELECT COUNT(*) AS total FROM templates").get();
      const demoUser = db
        .prepare("SELECT email, role FROM users WHERE email = ?")
        .get(DEMO_USER_EMAIL);
      assert.equal(Number(templates.total), SEED_TEMPLATES.length);
      assert.ok(demoUser);
      assert.equal(demoUser.email, DEMO_USER_EMAIL);
      assert.equal(demoUser.role, "admin");
    } finally {
      db.close();
    }
  });
});
