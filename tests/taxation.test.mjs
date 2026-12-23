import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateEmployeeInss2026,
  calculateEmployeeIrrf2026,
  calculateEmployerCostBreakdown,
  calculateOvertimeAlternative,
  DEFAULT_TAX_SETTINGS,
  exportTaxReportToCsv,
  INSS_MAX_CONTRIBUTION_2026,
  MINIMUM_WAGE_2026,
} from "../lib/taxation.ts";
import { calculateSimulation } from "../lib/simulator.ts";

test("calculateEmployerCostBreakdown computes Simples I/II/III/V accurately", () => {
  const b = calculateEmployerCostBreakdown(2000, {
    ...DEFAULT_TAX_SETTINGS,
    regime: "simples_anexo_1_3_5",
    includeProvisions: true,
    includeFgtsFineProvision: true,
  }, 1);

  assert.equal(b.items.find((i) => i.key === "cpp").monthlyAmount, 0);
  assert.equal(b.items.find((i) => i.key === "fgts").monthlyAmount, 160);
  assert.equal(b.directTaxesMonthly, 160);
  assert.ok(b.provisionsMonthly > 400);
  assert.ok(b.totalEmployerMonthly > 2560);
  assert.equal(b.legalAlerts.some((a) => a.title.includes("Salário Mínimo")), false);
});

test("calculateEmployerCostBreakdown computes Lucro Presumido/Real and Simples Anexo IV", () => {
  const presumido = calculateEmployerCostBreakdown(2000, {
    ...DEFAULT_TAX_SETTINGS,
    regime: "lucro_presumido_real",
    ratRate: 2,
    fap: 1.5,
    terceirosRate: 5.8,
    includeProvisions: false,
    includeFgtsFineProvision: false,
  }, 1);
  // CPP 20% = 400, RAT 2%*1.5 = 3% = 60, Terceiros 5.8% = 116, FGTS 8% = 160 => 736
  assert.equal(presumido.directTaxesMonthly, 736);
  assert.equal(presumido.totalEmployerMonthly, 2736);

  const anexo4 = calculateEmployerCostBreakdown(2000, {
    ...DEFAULT_TAX_SETTINGS,
    regime: "simples_anexo_4",
    ratRate: 2,
    fap: 1,
    includeProvisions: false,
    includeFgtsFineProvision: false,
  }, 1);
  // CPP 20% = 400, RAT 2% = 40, Terceiros 0, FGTS 8% = 160 => 600
  assert.equal(anexo4.directTaxesMonthly, 600);
  assert.equal(anexo4.totalEmployerMonthly, 2600);
});

test("calculateEmployerCostBreakdown computes MEI 3% CPP + 8% FGTS and >1 employee alert", () => {
  const mei = calculateEmployerCostBreakdown(MINIMUM_WAGE_2026 * 2, {
    ...DEFAULT_TAX_SETTINGS,
    regime: "mei",
    includeProvisions: false,
    includeFgtsFineProvision: false,
  }, 2);
  // 11% direct on 3242 = 356.62
  assert.equal(mei.directTaxesMonthly, 356.62);
  assert.ok(mei.legalAlerts.some((a) => a.title.includes("Limite de empregados no MEI")));
});

test("calculateEmployeeInss2026 handles progressive brackets and 2026 ceiling", () => {
  const min = calculateEmployeeInss2026(1621.0);
  // eSocial / INSS truncamento da faixa 1: 1621 * 7.5% = 121.575 -> 121.57
  assert.equal(min.total, 121.57);

  const high = calculateEmployeeInss2026(15000.0);
  assert.equal(high.total, INSS_MAX_CONTRIBUTION_2026);
});

test("calculateEmployeeIrrf2026 enforces Lei 15.270/2025 exemption and reducer", () => {
  const inss5k = calculateEmployeeInss2026(5000).total;
  const irrf5k = calculateEmployeeIrrf2026(5000, inss5k);
  assert.equal(irrf5k.irrf, 0);
  assert.match(irrf5k.exemptReason ?? "", /5\.000,00/);

  const inss6k = calculateEmployeeInss2026(6000).total;
  const irrf6k = calculateEmployeeIrrf2026(6000, inss6k);
  // rawReduction = 978.62 - 0.133145 * 6000 = 179.75
  assert.equal(irrf6k.reductionApplied, 179.75);
  assert.equal(irrf6k.irrf, Math.round((irrf6k.baseIrrf - 179.75) * 100) / 100);

  const inss10k = calculateEmployeeInss2026(10000).total;
  const irrf10k = calculateEmployeeIrrf2026(10000, inss10k);
  assert.equal(irrf10k.reductionApplied, 0);
  assert.equal(irrf10k.irrf, irrf10k.baseIrrf);
});

test("VT discount caps at 6% and below minimum wage triggers error alert", () => {
  const b = calculateEmployerCostBreakdown(1000, {
    ...DEFAULT_TAX_SETTINGS,
    regime: "simples_anexo_1_3_5",
    includeProvisions: false,
    includeFgtsFineProvision: false,
    vtMonthlyTotal: 200,
    vrMonthlyCompany: 300,
  }, 1);
  // VT employee discount capped at 6% of 1000 = 60 -> company pays 140 + 300 VR = 440
  assert.equal(b.employeePayroll.vtEmployeeDiscount, 60);
  assert.equal(b.benefitsMonthly, 440);
  assert.ok(b.legalAlerts.some((a) => a.severity === "error" && a.title.includes("Salário Mínimo")));
});

test("calculateOvertimeAlternative and simulator integration work together", () => {
  const sim = calculateSimulation({
    openingDays: 7,
    openingHoursPerDay: 12,
    requiredPeopleAtOnce: 1,
    currentEmployees: 2,
    averageMonthlySalary: 2000,
    taxSettings: {
      ...DEFAULT_TAX_SETTINGS,
      regime: "lucro_presumido_real",
    },
  });
  assert.ok(sim?.currentTeamCost);
  const s40 = sim.scenarios.find((s) => s.weeklyHours === 40);
  assert.ok(s40.taxBreakdown);
  assert.ok(s40.overtimeAlternative);
  assert.equal(s40.overtimeAlternative.cheaperOption, "contratar");

  const ot = calculateOvertimeAlternative({
    uncoveredWeeklyHours: 4,
    hourlyReference: 10,
    settings: DEFAULT_TAX_SETTINGS,
    hiringMonthlyCost: 260,
  });
  assert.ok(ot.totalMonthly > ot.overtimeBaseMonthly);
});

test("exportTaxReportToCsv protects against formula injection", () => {
  const b = calculateEmployerCostBreakdown(2000, DEFAULT_TAX_SETTINGS, 1);
  const csv = exportTaxReportToCsv("=DANGER()", b);
  assert.ok(csv.includes(`"'=DANGER()"`));
  assert.ok(csv.includes("CUSTO TOTAL EMPRESA"));
});
