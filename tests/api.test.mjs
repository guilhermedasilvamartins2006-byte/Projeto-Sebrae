import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3457;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function getCookie(res) {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

async function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Server did not become ready in time");
}

test("API integration suite: health, auth, CRUD, isolation, templates, leads, CSV export", async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ste-api-test-"));
  const dbPath = path.join(tmpDir, "test.db");

  const proc = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(PORT)],
    {
      env: {
        ...process.env,
        STE_DB_PATH: dbPath,
        STE_COOKIE_SECURE: "false",
        STE_SEED_DEMO_USER: "true",
        NODE_ENV: "production",
      },
      stdio: "ignore",
    },
  );

  t.after(async () => {
    if (proc.exitCode === null) {
      proc.kill("SIGTERM");
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          proc.kill("SIGKILL");
          resolve();
        }, 3000);
        proc.once("exit", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  await waitForServer();

  // 0. SSR routes respond with expected status codes
  for (const route of [
    "/",
    "/simulador",
    "/escalas",
    "/modelos",
    "/tributacao",
    "/planos",
    "/como-funciona",
    "/duvidas",
    "/login",
    "/cadastro",
  ]) {
    const res = await fetch(`${BASE_URL}${route}`);
    assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`);
  }
  const panelRedirect = await fetch(`${BASE_URL}/painel`, { redirect: "manual" });
  assert.equal(panelRedirect.status, 307);

  // 1. Health check
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, "ok");
  assert.equal(health.database.engine, "sqlite");

  // 2. Templates filtering
  const tplAll = await (await fetch(`${BASE_URL}/api/templates`)).json();
  assert.ok(tplAll.templates.length >= 6);
  const tplFarm = await (await fetch(`${BASE_URL}/api/templates?segment=farmacias`)).json();
  assert.equal(tplFarm.templates.length, 1);
  assert.equal(tplFarm.templates[0].slug, "farmacias");

  // 3. Unauthenticated private access returns 401
  assert.equal((await fetch(`${BASE_URL}/api/simulations`)).status, 401);
  assert.equal((await fetch(`${BASE_URL}/api/teams`)).status, 401);
  assert.equal((await fetch(`${BASE_URL}/api/schedules`)).status, 401);
  assert.equal((await fetch(`${BASE_URL}/api/leads`)).status, 401);

  // 4. Register User A
  const regA = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Alice Teste",
      email: "alice@example.com",
      password: "StrongPassword123!",
      companyName: "Loja Alice",
    }),
  });
  assert.equal(regA.status, 201);
  const cookieA = getCookie(regA);
  assert.ok(cookieA.startsWith("ste_session="));

  // Duplicate register returns 409
  const regDup = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Alice Dup",
      email: "alice@example.com",
      password: "StrongPassword123!",
    }),
  });
  assert.equal(regDup.status, 409);

  // 5. Auth /me
  const meA = await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: cookieA } });
  assert.equal(meA.status, 200);
  assert.equal((await meA.json()).user.email, "alice@example.com");

  // 6. Simulations CRUD for User A
  const simCreate = await fetch(`${BASE_URL}/api/simulations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookieA },
    body: JSON.stringify({
      name: "Cenário Alice",
      segment: "lojas-e-mercados",
      inputs: {
        openingDays: 7,
        openingHoursPerDay: 12,
        requiredPeopleAtOnce: 1,
        currentEmployees: 2,
        averageMonthlySalary: 1621,
        includeCharges: true,
        chargesPercent: 50,
        taxSettings: {
          regime: "lucro_presumido_real",
          ratRate: 2,
          fap: 1,
          terceirosRate: 5.8,
          includeProvisions: true,
          includeFgtsFineProvision: true,
          vtMonthlyTotal: 200,
          vrMonthlyCompany: 0,
        },
      },
    }),
  });
  assert.equal(simCreate.status, 201);
  const simCreatedJson = await simCreate.json();
  const simId = simCreatedJson.simulation.id;
  assert.equal(simCreatedJson.simulation.results.currentTeamCost.regime, "lucro_presumido_real");

  const simPatch = await fetch(`${BASE_URL}/api/simulations/${simId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookieA },
    body: JSON.stringify({
      name: "Cenário Alice Atualizado",
      segment: "farmacias",
      inputs: {
        openingDays: 7,
        openingHoursPerDay: 12,
        requiredPeopleAtOnce: 1,
        currentEmployees: 2,
        averageMonthlySalary: 1800,
      },
    }),
  });
  assert.equal(simPatch.status, 200);
  assert.equal((await simPatch.json()).simulation.name, "Cenário Alice Atualizado");

  // 7. Team + Employee CRUD
  const teamCreate = await fetch(`${BASE_URL}/api/teams`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookieA },
    body: JSON.stringify({ name: "Equipe Caixa", segment: "lojas-e-mercados" }),
  });
  assert.equal(teamCreate.status, 201);
  const teamId = (await teamCreate.json()).team.id;

  const empCreate = await fetch(`${BASE_URL}/api/employees`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookieA },
    body: JSON.stringify({
      teamId,
      name: "=INJECT(1)",
      role: "Caixa",
      weeklyHourLimit: 42,
      monthlySalary: 1600,
    }),
  });
  assert.equal(empCreate.status, 201);
  const empId = (await empCreate.json()).employee.id;

  // 8. Schedule generate + save + CSV/JSON export
  const genRes = await fetch(`${BASE_URL}/api/schedules/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      employees: [{ id: empId, name: "=INJECT(1)", role: "Caixa" }],
      openingDays: 7,
      openingHoursPerDay: 8,
      requiredPeoplePerDay: 1,
      weeklyHourLimit: 42,
    }),
  });
  assert.equal(genRes.status, 200);
  const genData = await genRes.json();

  const schedCreate = await fetch(`${BASE_URL}/api/schedules`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookieA },
    body: JSON.stringify({
      name: "Escala Teste",
      teamId,
      segment: "lojas-e-mercados",
      openingDays: 7,
      openingHoursPerDay: 8,
      requiredPeoplePerDay: 1,
      weeklyHourLimit: 42,
      rows: genData.rows,
    }),
  });
  assert.equal(schedCreate.status, 201);
  const schedId = (await schedCreate.json()).schedule.id;

  const csvRes = await fetch(`${BASE_URL}/api/schedules/${schedId}/export?format=csv`, {
    headers: { Cookie: cookieA },
  });
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.headers.get("content-type") ?? "", /text\/csv/);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes(`"'=INJECT(1)"`));

  // 9. Register User B -> verify strict IDOR isolation + non-admin leads 403
  const regB = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Bob Isolado",
      email: "bob@example.com",
      password: "StrongPassword123!",
    }),
  });
  const cookieB = getCookie(regB);
  assert.equal(
    (await fetch(`${BASE_URL}/api/simulations/${simId}`, { headers: { Cookie: cookieB } })).status,
    404,
  );
  assert.equal(
    (await fetch(`${BASE_URL}/api/schedules/${schedId}`, { headers: { Cookie: cookieB } })).status,
    404,
  );
  assert.equal(
    (await fetch(`${BASE_URL}/api/leads`, { headers: { Cookie: cookieB } })).status,
    403,
  );

  // 10. Public POST /api/leads + Admin GET /api/leads
  const leadPost = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Carlos Lead",
      email: "carlos@empresa.com",
      companyName: "Empório Carlos",
      plan: "pro",
      billingCycle: "anual",
    }),
  });
  assert.equal(leadPost.status, 201);

  const demoLogin = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "demo@steescalas.com.br", password: "SteDemo!2026" }),
  });
  assert.equal(demoLogin.status, 200);
  const demoCookie = getCookie(demoLogin);
  const leadsGet = await fetch(`${BASE_URL}/api/leads`, { headers: { Cookie: demoCookie } });
  assert.equal(leadsGet.status, 200);
  const leadsData = await leadsGet.json();
  assert.ok(leadsData.leads.some((l) => l.email === "carlos@empresa.com"));

  // 11. Delete simulation + logout
  assert.equal(
    (await fetch(`${BASE_URL}/api/simulations/${simId}`, { method: "DELETE", headers: { Cookie: cookieA } })).status,
    200,
  );
  assert.equal((await fetch(`${BASE_URL}/api/auth/logout`, { method: "POST", headers: { Cookie: cookieA } })).status, 200);
  assert.equal((await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: cookieA } })).status, 401);
});
