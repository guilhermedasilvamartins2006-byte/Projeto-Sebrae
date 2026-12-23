import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeSchedule,
  exportScheduleToCsv,
  generateSuggested5x2Schedule,
  parseShiftHours,
  sanitizeCsvCell,
} from "../lib/schedule.ts";

test("parseShiftHours handles normal shifts, overnight shifts, and rest", () => {
  assert.equal(parseShiftHours("08:00-16:00"), 8);
  assert.equal(parseShiftHours("08:00-16:30"), 8.5);
  assert.equal(parseShiftHours("22:00-06:00"), 8);
  assert.equal(parseShiftHours("Folga"), 0);
  assert.equal(parseShiftHours(""), 0);
});

test("generateSuggested5x2Schedule gives at least 2 rest days per employee", () => {
  const rows = generateSuggested5x2Schedule({
    employees: [
      { id: "1", name: "Ana", role: "Caixa" },
      { id: "2", name: "Bruno", role: "Atendente" },
      { id: "3", name: "Camila", role: "Líder" },
    ],
    openingDays: 7,
    openingHoursPerDay: 12,
    requiredPeoplePerDay: 1,
    weeklyHourLimit: 42,
  });
  assert.equal(rows.length, 3);

  const analysis = analyzeSchedule(rows, {
    openingDays: 7,
    openingHoursPerDay: 12,
    requiredPeoplePerDay: 1,
    weeklyHourLimit: 42,
  });
  for (const summary of analysis.employeeSummaries) {
    assert.ok(summary.restDays >= 2, `Expected >=2 rest days for ${summary.employeeName}`);
  }
});

test("analyzeSchedule flags rest violation and zero coverage", () => {
  const analysis = analyzeSchedule(
    [
      {
        id: "1",
        employeeName: "Teste",
        role: "Operador",
        weeklyHourLimit: 40,
        shifts: {
          seg: "08:00-16:00",
          ter: "08:00-16:00",
          qua: "08:00-16:00",
          qui: "08:00-16:00",
          sex: "08:00-16:00",
          sab: "08:00-16:00",
          dom: "Folga",
        },
      },
    ],
    { openingDays: 7, openingHoursPerDay: 8, requiredPeoplePerDay: 1, weeklyHourLimit: 40 },
  );

  assert.equal(analysis.isBalanced5x2, false);
  assert.ok(analysis.alerts.some((a) => a.code === "REST_VIOLATION"));
  assert.ok(analysis.alerts.some((a) => a.code === "HOURS_EXCEEDED"));
  assert.ok(analysis.alerts.some((a) => a.code === "ZERO_COVERAGE"));
});

test("sanitizeCsvCell protects against formula injection", () => {
  assert.equal(sanitizeCsvCell("=SUM(A1:A2)"), `"'=SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell("+cmd|'/C calc'"), `"'+cmd|'/C calc'"`);
  assert.equal(sanitizeCsvCell("-100"), `"'-100"`);
  assert.equal(sanitizeCsvCell("@RISK"), `"'@RISK"`);
  assert.equal(sanitizeCsvCell('Normal "quoted"'), '"Normal ""quoted"""');

  const rows = generateSuggested5x2Schedule({
    employees: [{ id: "1", name: "=MALICIOUS()", role: "Caixa" }],
    openingDays: 5,
    openingHoursPerDay: 8,
    requiredPeoplePerDay: 1,
    weeklyHourLimit: 40,
  });
  const analysis = analyzeSchedule(rows, {
    openingDays: 5,
    openingHoursPerDay: 8,
    requiredPeoplePerDay: 1,
    weeklyHourLimit: 40,
  });
  const csv = exportScheduleToCsv("Escala", rows, analysis);
  assert.ok(csv.includes(`"'=MALICIOUS()"`));
});
