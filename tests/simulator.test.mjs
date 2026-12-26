import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateSimulation,
  DEFAULT_SIMULATION_INPUTS,
  formatCurrency,
  formatHours,
  validateSimulationInputs,
} from "../lib/simulator.ts";

test("calculateSimulation computes 44h, 42h, and 40h scenarios accurately", () => {
  const result = calculateSimulation(DEFAULT_SIMULATION_INPUTS);
  assert.ok(result);
  assert.equal(result.requiredWeeklyHours, 84);
  assert.equal(result.scenarios.length, 3);

  const s44 = result.scenarios.find((s) => s.weeklyHours === 44);
  const s42 = result.scenarios.find((s) => s.weeklyHours === 42);
  const s40 = result.scenarios.find((s) => s.weeklyHours === 40);

  assert.equal(s44.divisor, 220);
  assert.equal(s44.availableWeeklyHours, 88);
  assert.equal(s44.uncoveredHours, 0);
  assert.equal(s44.spareHours, 4);

  assert.equal(s42.divisor, 210);
  assert.equal(s42.availableWeeklyHours, 84);
  assert.equal(s42.uncoveredHours, 0);
  assert.equal(s42.spareHours, 0);

  assert.equal(s40.divisor, 200);
  assert.equal(s40.availableWeeklyHours, 80);
  assert.equal(s40.uncoveredHours, 4);
  assert.equal(s40.grossSalaryEquivalent, (4 / 40) * DEFAULT_SIMULATION_INPUTS.averageMonthlySalary);
});

test("calculateSimulation applies optional didactic charges percent", () => {
  const result = calculateSimulation({
    openingDays: 7,
    openingHoursPerDay: 12,
    requiredPeopleAtOnce: 1,
    currentEmployees: 1,
    averageMonthlySalary: 2000,
    includeCharges: true,
    chargesPercent: 50,
  });
  assert.ok(result);
  const s40 = result.scenarios.find((s) => s.weeklyHours === 40);
  assert.equal(s40.chargesPercentApplied, 50);
  assert.equal(s40.uncoveredHours, 44);
  assert.equal(s40.grossSalaryEquivalent, 2200);
  assert.equal(s40.estimatedWithCharges, 3300);
});

test("validateSimulationInputs rejects invalid values and bad charges percent", () => {
  const errors = validateSimulationInputs({
    openingDays: 8,
    openingHoursPerDay: 0,
    requiredPeopleAtOnce: 1,
    currentEmployees: 2,
    averageMonthlySalary: 1500,
    includeCharges: true,
    chargesPercent: 150,
  });
  assert.ok(errors.length >= 3);
  assert.equal(
    calculateSimulation({ ...DEFAULT_SIMULATION_INPUTS, openingDays: 0 }),
    null,
  );
});

test("format helpers return pt-BR strings", () => {
  assert.match(formatCurrency(1500), /1\.500,00/);
  assert.equal(formatHours(42.5), "42,5");
});
