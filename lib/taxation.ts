import { sanitizeCsvCell } from "./schedule.ts";

export type TaxRegimeId =
  | "simples_anexo_1_3_5"
  | "simples_anexo_4"
  | "lucro_presumido_real"
  | "mei";

export interface TaxRegimeMeta {
  id: TaxRegimeId;
  name: string;
  shortName: string;
  description: string;
  legalBasis: string;
  cppRate: number;
  defaultRatRate: number;
  defaultTerceirosRate: number;
  fgtsRate: number;
  allowsCustomRat: boolean;
  allowsCustomTerceiros: boolean;
  maxRecommendedEmployees?: number;
}

export const MINIMUM_WAGE_2026 = 1621.0;
export const INSS_CEILING_2026 = 8475.55;
export const INSS_MAX_CONTRIBUTION_2026 = 988.09;
export const IRRF_SIMPLIFIED_DEDUCTION_2026 = 607.2;
export const WEEKS_PER_MONTH = 52 / 12; // ~4.3333

export const TAX_REGIMES: TaxRegimeMeta[] = [
  {
    id: "simples_anexo_1_3_5",
    name: "Simples Nacional — Anexos I, II, III e V",
    shortName: "Simples I/II/III/V",
    description:
      "Comércio, indústria e maioria dos serviços. CPP (INSS patronal), RAT e Terceiros já estão incluídos na guia DAS.",
    legalBasis: "LC nº 123/2006, art. 13",
    cppRate: 0,
    defaultRatRate: 0,
    defaultTerceirosRate: 0,
    fgtsRate: 8,
    allowsCustomRat: false,
    allowsCustomTerceiros: false,
  },
  {
    id: "simples_anexo_4",
    name: "Simples Nacional — Anexo IV",
    shortName: "Simples Anexo IV",
    description:
      "Construção civil, vigilância, limpeza e advocacia. Paga CPP (20%) e RAT×FAP por fora do DAS; dispensado de Terceiros (Sistema S).",
    legalBasis: "LC nº 123/2006, art. 18, § 5º-C",
    cppRate: 20,
    defaultRatRate: 2,
    defaultTerceirosRate: 0,
    fgtsRate: 8,
    allowsCustomRat: true,
    allowsCustomTerceiros: false,
  },
  {
    id: "lucro_presumido_real",
    name: "Lucro Presumido / Lucro Real",
    shortName: "Presumido / Real",
    description:
      "Recolhimento integral sobre a folha via DCTFWeb/DARF: CPP (20%), RAT×FAP (1%–3%), Terceiros/Sistema S (~5,8%) e FGTS (8%).",
    legalBasis: "Lei nº 8.212/1991, art. 22",
    cppRate: 20,
    defaultRatRate: 2,
    defaultTerceirosRate: 5.8,
    fgtsRate: 8,
    allowsCustomRat: true,
    allowsCustomTerceiros: true,
  },
  {
    id: "mei",
    name: "MEI — Microempreendedor Individual",
    shortName: "MEI (1 emp.)",
    description:
      "Regime simplificado com recolhimento patronal unificado de 3% de INSS + 8% de FGTS (11% direto) via DAE/eSocial.",
    legalBasis: "LC nº 123/2006, art. 18-C, § 1º, III",
    cppRate: 3,
    defaultRatRate: 0,
    defaultTerceirosRate: 0,
    fgtsRate: 8,
    allowsCustomRat: false,
    allowsCustomTerceiros: false,
    maxRecommendedEmployees: 1,
  },
];

export const TAX_REGIME_MAP: Record<TaxRegimeId, TaxRegimeMeta> = TAX_REGIMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TaxRegimeId, TaxRegimeMeta>,
);

export function isValidTaxRegime(value: string): value is TaxRegimeId {
  return value in TAX_REGIME_MAP;
}

export interface TaxSettings {
  regime: TaxRegimeId;
  ratRate: number; // 1 a 3
  fap: number; // 0.5 a 2.0
  terceirosRate: number; // 0 a 10
  includeProvisions: boolean;
  includeFgtsFineProvision: boolean;
  vtMonthlyTotal: number; // custo total VT por funcionário/mês
  vrMonthlyCompany: number; // valor VA/VR empresa por funcionário/mês
}

export const DEFAULT_TAX_SETTINGS: TaxSettings = {
  regime: "simples_anexo_1_3_5",
  ratRate: 2,
  fap: 1,
  terceirosRate: 5.8,
  includeProvisions: true,
  includeFgtsFineProvision: true,
  vtMonthlyTotal: 0,
  vrMonthlyCompany: 0,
};

export interface InssBracketDetail {
  rangeLabel: string;
  ratePercent: number;
  baseInBracket: number;
  amount: number;
}

export interface EmployeeInssResult {
  total: number;
  effectiveRate: number;
  brackets: InssBracketDetail[];
}

export const INSS_BRACKETS_2026 = [
  { min: 0, max: 1621.0, rate: 0.075, label: "Até R$ 1.621,00" },
  { min: 1621.0, max: 2902.84, rate: 0.09, label: "R$ 1.621,01 a R$ 2.902,84" },
  { min: 2902.84, max: 4354.27, rate: 0.12, label: "R$ 2.902,85 a R$ 4.354,27" },
  { min: 4354.27, max: 8475.55, rate: 0.14, label: "R$ 4.354,28 a R$ 8.475,55" },
] as const;

export function calculateEmployeeInss2026(grossSalary: number): EmployeeInssResult {
  const safeGross = Math.max(0, Number.isFinite(grossSalary) ? grossSalary : 0);
  let sum = 0;
  const brackets: InssBracketDetail[] = [];

  for (const bracket of INSS_BRACKETS_2026) {
    const baseInBracket = Math.max(0, Math.min(safeGross, bracket.max) - bracket.min);
    const amount = round2(baseInBracket * bracket.rate);
    sum += amount;
    brackets.push({
      rangeLabel: bracket.label,
      ratePercent: bracket.rate * 100,
      baseInBracket: round2(baseInBracket),
      amount,
    });
  }

  const total = Math.min(INSS_MAX_CONTRIBUTION_2026, round2(sum));
  const effectiveRate = safeGross > 0 ? round2((total / safeGross) * 100) : 0;

  return { total, effectiveRate, brackets };
}

export const IRRF_BRACKETS_2026 = [
  { max: 2428.8, rate: 0, deduction: 0, label: "Até R$ 2.428,80" },
  { max: 2826.65, rate: 0.075, deduction: 182.16, label: "R$ 2.428,81 a R$ 2.826,65" },
  { max: 3751.05, rate: 0.15, deduction: 394.16, label: "R$ 2.826,66 a R$ 3.751,05" },
  { max: 4664.68, rate: 0.225, deduction: 675.49, label: "R$ 3.751,06 a R$ 4.664,68" },
  { max: Number.POSITIVE_INFINITY, rate: 0.275, deduction: 908.73, label: "Acima de R$ 4.664,68" },
] as const;

export interface EmployeeIrrfResult {
  irrf: number;
  baseIrrf: number;
  reductionApplied: number;
  taxableBase: number;
  deductionUsed: number;
  exemptReason: string | null;
}

export function calculateEmployeeIrrf2026(
  grossSalary: number,
  inssEmployee: number,
): EmployeeIrrfResult {
  const safeGross = Math.max(0, Number.isFinite(grossSalary) ? grossSalary : 0);
  const deductionUsed = Math.max(inssEmployee, IRRF_SIMPLIFIED_DEDUCTION_2026);
  const taxableBase = round2(Math.max(0, safeGross - deductionUsed));

  const bracket = IRRF_BRACKETS_2026.find((b) => taxableBase <= b.max) ?? IRRF_BRACKETS_2026[4];
  const baseIrrf = round2(Math.max(0, taxableBase * bracket.rate - bracket.deduction));

  if (safeGross <= 5000.0) {
    return {
      irrf: 0,
      baseIrrf,
      reductionApplied: baseIrrf,
      taxableBase,
      deductionUsed,
      exemptReason: "Isenção total (Lei nº 15.270/2025 — rendimentos até R$ 5.000,00)",
    };
  }

  if (safeGross <= 7350.0) {
    const rawReduction = round2(Math.max(0, 978.62 - 0.133145 * safeGross));
    const reductionApplied = round2(Math.min(baseIrrf, rawReduction));
    const irrf = round2(Math.max(0, baseIrrf - rawReduction));
    return {
      irrf,
      baseIrrf,
      reductionApplied,
      taxableBase,
      deductionUsed,
      exemptReason: `Redutor parcial aplicado (Lei nº 15.270/2025: -R$ ${rawReduction.toFixed(2).replace(".", ",")})`,
    };
  }

  return {
    irrf: baseIrrf,
    baseIrrf,
    reductionApplied: 0,
    taxableBase,
    deductionUsed,
    exemptReason: null,
  };
}

export type TaxItemCategory = "guia_mensal" | "provisao" | "beneficio";

export interface TaxBreakdownItem {
  key: string;
  label: string;
  category: TaxItemCategory;
  ratePercent: number;
  monthlyAmount: number;
  annualAmount: number;
  legalBasis: string;
}

export interface LegalAlert {
  severity: "info" | "warning" | "error";
  title: string;
  message: string;
  legalBasis: string;
}

export interface EmployeePayrollSummary {
  grossSalary: number;
  inssEmployee: number;
  inssEffectiveRate: number;
  irrfEmployee: number;
  irrfReductionApplied: number;
  irrfExemptReason: string | null;
  vtEmployeeDiscount: number;
  estimatedNetSalary: number;
}

export interface EmployerCostBreakdown {
  regime: TaxRegimeId;
  regimeName: string;
  regimeShortName: string;
  legalBasis: string;
  headcount: number;
  grossSalaryBase: number;
  items: TaxBreakdownItem[];
  directTaxesMonthly: number;
  provisionsMonthly: number;
  benefitsMonthly: number;
  totalChargesMonthly: number;
  totalChargesPercent: number;
  totalEmployerMonthly: number;
  totalEmployerAnnual: number;
  costMultiplier: number;
  employeePayroll: EmployeePayrollSummary;
  legalAlerts: LegalAlert[];
}

export interface OvertimeAlternative {
  uncoveredWeeklyHours: number;
  uncoveredMonthlyHours: number;
  overtimeHourlyRate: number;
  overtimeBaseMonthly: number;
  dsrMonthly: number;
  employerChargesOnOvertime: number;
  totalMonthly: number;
  totalAnnual: number;
  hiringMonthly: number;
  monthlyDifference: number; // positivo = HE mais cara que contratar
  cheaperOption: "contratar" | "hora_extra" | "empate";
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getEffectiveRates(settings: TaxSettings) {
  const meta = TAX_REGIME_MAP[settings.regime] ?? TAX_REGIME_MAP.simples_anexo_1_3_5;
  const cppRate = meta.cppRate;
  const ratRate = meta.allowsCustomRat ? Math.max(1, Math.min(3, settings.ratRate)) : 0;
  const fap = meta.allowsCustomRat ? Math.max(0.5, Math.min(2, settings.fap)) : 1;
  const effectiveRat = round2(ratRate * fap);
  const terceirosRate = meta.allowsCustomTerceiros
    ? Math.max(0, Math.min(10, settings.terceirosRate))
    : 0;
  const fgtsRate = meta.fgtsRate;
  return { meta, cppRate, ratRate, fap, effectiveRat, terceirosRate, fgtsRate };
}

export function calculateEmployerCostBreakdown(
  grossSalaryBase: number,
  settings: TaxSettings,
  headcount = 1,
): EmployerCostBreakdown {
  const safeBase = Math.max(0, Number.isFinite(grossSalaryBase) ? grossSalaryBase : 0);
  const safeHeadcount = Math.max(0, Number.isFinite(headcount) ? headcount : 1);
  const { meta, cppRate, ratRate, fap, effectiveRat, terceirosRate, fgtsRate } =
    getEffectiveRates(settings);

  const items: TaxBreakdownItem[] = [];
  const pushItem = (
    key: string,
    label: string,
    category: TaxItemCategory,
    ratePercent: number,
    monthlyRaw: number,
    legalBasis: string,
  ) => {
    const monthlyAmount = round2(monthlyRaw);
    items.push({
      key,
      label,
      category,
      ratePercent: round2(ratePercent),
      monthlyAmount,
      annualAmount: round2(monthlyAmount * 12),
      legalBasis,
    });
  };

  // 1. Encargos diretos mensais (guias DCTFWeb / FGTS Digital / DAE)
  pushItem(
    "cpp",
    "INSS Patronal (CPP)",
    "guia_mensal",
    cppRate,
    safeBase * (cppRate / 100),
    meta.id === "simples_anexo_1_3_5"
      ? "Incluso no DAS (LC 123/2006, art. 13)"
      : meta.id === "mei"
        ? "LC 123/2006, art. 18-C, § 1º, III"
        : "Lei nº 8.212/1991, art. 22, I",
  );

  if (meta.allowsCustomRat) {
    pushItem(
      "rat",
      `RAT / GILRAT (${ratRate}% × FAP ${fap.toFixed(2).replace(".", ",")})`,
      "guia_mensal",
      effectiveRat,
      safeBase * (effectiveRat / 100),
      "Lei nº 8.212/1991, art. 22, II / Decreto nº 3.048/1999",
    );
  } else {
    pushItem(
      "rat",
      "RAT / GILRAT",
      "guia_mensal",
      0,
      0,
      meta.id === "mei" ? "Dispensado no MEI (LC 123/2006)" : "Incluso no DAS (LC 123/2006)",
    );
  }

  pushItem(
    "terceiros",
    "Terceiros (Sistema S / INCRA / Sal.-Educ.)",
    "guia_mensal",
    terceirosRate,
    safeBase * (terceirosRate / 100),
    meta.allowsCustomTerceiros
      ? "Lei nº 8.212/1991 + Salário-Educação + Sistema S"
      : "Dispensado para optantes do Simples Nacional / MEI",
  );

  pushItem(
    "fgts",
    "FGTS Mensal",
    "guia_mensal",
    fgtsRate,
    safeBase * (fgtsRate / 100),
    "Lei nº 8.036/1990, art. 15",
  );

  const directTaxesMonthly = round2(
    items.filter((i) => i.category === "guia_mensal").reduce((s, i) => s + i.monthlyAmount, 0),
  );

  // 2. Provisões trabalhistas obrigatórias
  const thirteenthRate = (1 / 12) * 100; // 8.3333%
  const vacationRate = ((1 + 1 / 3) / 12) * 100; // 11.1111%
  const provisionBaseRate = thirteenthRate + vacationRate; // 19.4444%
  const fgtsOnProvisionsRate = (fgtsRate / 100) * provisionBaseRate;
  const patronalTotalRate = cppRate + effectiveRat + terceirosRate;
  const patronalOnProvisionsRate = (patronalTotalRate / 100) * provisionBaseRate;

  if (settings.includeProvisions) {
    pushItem(
      "decimo_terceiro",
      "Provisão 13º Salário (1/12)",
      "provisao",
      thirteenthRate,
      safeBase * (thirteenthRate / 100),
      "Lei nº 4.090/1962",
    );
    pushItem(
      "ferias",
      "Provisão Férias + 1/3 Constitucional",
      "provisao",
      vacationRate,
      safeBase * (vacationRate / 100),
      "CF/88, art. 7º, XVII · CLT, art. 129",
    );
    pushItem(
      "fgts_provisoes",
      "Reflexo FGTS sobre 13º e Férias+1/3",
      "provisao",
      fgtsOnProvisionsRate,
      safeBase * (fgtsOnProvisionsRate / 100),
      "Lei nº 8.036/1990, art. 15",
    );
    if (patronalOnProvisionsRate > 0) {
      pushItem(
        "patronal_provisoes",
        "Reflexo CPP/RAT/Terceiros sobre 13º e Férias+1/3",
        "provisao",
        patronalOnProvisionsRate,
        safeBase * (patronalOnProvisionsRate / 100),
        "Lei nº 8.212/1991, art. 28",
      );
    }
  }

  if (settings.includeFgtsFineProvision) {
    const baseFgtsForFine = fgtsRate + (settings.includeProvisions ? fgtsOnProvisionsRate : 0);
    const fineRate = 0.4 * baseFgtsForFine;
    pushItem(
      "multa_fgts",
      "Provisão Multa Rescisória FGTS (40%)",
      "provisao",
      fineRate,
      safeBase * (fineRate / 100),
      "Lei nº 8.036/1990, art. 18, § 1º",
    );
  }

  const provisionsMonthly = round2(
    items.filter((i) => i.category === "provisao").reduce((s, i) => s + i.monthlyAmount, 0),
  );

  // 3. Benefícios opcionais (parcela empresa)
  const perEmployeeGross = safeHeadcount > 0 ? safeBase / safeHeadcount : safeBase;
  const vtEmployeeDiscountPerPerson =
    settings.vtMonthlyTotal > 0 ? Math.min(settings.vtMonthlyTotal, perEmployeeGross * 0.06) : 0;
  const vtCompanyPerPerson = Math.max(0, settings.vtMonthlyTotal - vtEmployeeDiscountPerPerson);
  const vtCompanyTotal = round2(vtCompanyPerPerson * safeHeadcount);
  const vrCompanyTotal = round2(Math.max(0, settings.vrMonthlyCompany) * safeHeadcount);

  if (vtCompanyTotal > 0) {
    pushItem(
      "vt_empresa",
      "Vale-Transporte (parcela empresa acima de 6%)",
      "beneficio",
      safeBase > 0 ? (vtCompanyTotal / safeBase) * 100 : 0,
      vtCompanyTotal,
      "Lei nº 7.418/1985",
    );
  }
  if (vrCompanyTotal > 0) {
    pushItem(
      "vr_empresa",
      "Vale-Alimentação / Refeição (PAT)",
      "beneficio",
      safeBase > 0 ? (vrCompanyTotal / safeBase) * 100 : 0,
      vrCompanyTotal,
      "Lei nº 6.321/1976 (opcional / CCT)",
    );
  }

  const benefitsMonthly = round2(vtCompanyTotal + vrCompanyTotal);

  const totalChargesMonthly = round2(directTaxesMonthly + provisionsMonthly + benefitsMonthly);
  const totalChargesPercent = safeBase > 0 ? round2((totalChargesMonthly / safeBase) * 100) : 0;
  const totalEmployerMonthly = round2(safeBase + totalChargesMonthly);
  const totalEmployerAnnual = round2(totalEmployerMonthly * 12);
  const costMultiplier = safeBase > 0 ? round2(totalEmployerMonthly / safeBase) : 1;

  // 4. Demonstrativo informativo da folha do empregado (1 colaborador)
  const inssRes = calculateEmployeeInss2026(perEmployeeGross);
  const irrfRes = calculateEmployeeIrrf2026(perEmployeeGross, inssRes.total);
  const vtEmpDiscount = round2(vtEmployeeDiscountPerPerson);
  const estimatedNetSalary = round2(
    Math.max(0, perEmployeeGross - inssRes.total - irrfRes.irrf - vtEmpDiscount),
  );

  // 5. Alertas jurídicos relevantes
  const legalAlerts: LegalAlert[] = [];
  if (perEmployeeGross > 0 && perEmployeeGross < MINIMUM_WAGE_2026) {
    legalAlerts.push({
      severity: "error",
      title: "Abaixo do Salário Mínimo 2026",
      message: `O salário informado (R$ ${perEmployeeGross.toFixed(2).replace(".", ",")}) está abaixo do salário mínimo nacional de 2026 (R$ 1.621,00).`,
      legalBasis: "CF/88, art. 7º, IV · Decreto Salário Mínimo 2026",
    });
  }
  if (meta.id === "mei" && safeHeadcount > 1) {
    legalAlerts.push({
      severity: "warning",
      title: "Limite de empregados no MEI",
      message: `O cálculo considera ${safeHeadcount} pessoa(s), mas a regra geral do MEI limita a contratação a 1 empregado recebendo piso ou salário mínimo.`,
      legalBasis: "LC nº 123/2006, art. 18-C",
    });
  }
  legalAlerts.push({
    severity: "info",
    title: "Regras de escala 5x2 e domingos",
    message:
      "Respeite intervalo mínimo de 11h entre jornadas, limite de 8h diárias (salvo compensação/CCT) e revezamento dominical ao menos 1x a cada 3 semanas no comércio.",
    legalBasis: "CLT, arts. 66 e 386 · Lei nº 10.101/2000, art. 6º",
  });

  return {
    regime: meta.id,
    regimeName: meta.name,
    regimeShortName: meta.shortName,
    legalBasis: meta.legalBasis,
    headcount: safeHeadcount,
    grossSalaryBase: round2(safeBase),
    items,
    directTaxesMonthly,
    provisionsMonthly,
    benefitsMonthly,
    totalChargesMonthly,
    totalChargesPercent,
    totalEmployerMonthly,
    totalEmployerAnnual,
    costMultiplier,
    employeePayroll: {
      grossSalary: round2(perEmployeeGross),
      inssEmployee: inssRes.total,
      inssEffectiveRate: inssRes.effectiveRate,
      irrfEmployee: irrfRes.irrf,
      irrfReductionApplied: irrfRes.reductionApplied,
      irrfExemptReason: irrfRes.exemptReason,
      vtEmployeeDiscount: vtEmpDiscount,
      estimatedNetSalary,
    },
    legalAlerts,
  };
}

export function calculateOvertimeAlternative(input: {
  uncoveredWeeklyHours: number;
  hourlyReference: number;
  settings: TaxSettings;
  hiringMonthlyCost: number;
}): OvertimeAlternative {
  const uncoveredMonthlyHours = round2(Math.max(0, input.uncoveredWeeklyHours) * WEEKS_PER_MONTH);
  const overtimeHourlyRate = round2(input.hourlyReference * 1.5);
  const overtimeBaseMonthly = round2(uncoveredMonthlyHours * overtimeHourlyRate);
  const dsrMonthly = round2(overtimeBaseMonthly / 6); // reflexo DSR estimado (1/6)
  const taxableOvertimeBase = overtimeBaseMonthly + dsrMonthly;

  const { cppRate, effectiveRat, terceirosRate, fgtsRate } = getEffectiveRates(input.settings);
  let totalRate = cppRate + effectiveRat + terceirosRate + fgtsRate;
  if (input.settings.includeProvisions) {
    const provRate = ((1 + 1 + 1 / 3) / 12) * 100;
    totalRate += provRate + ((cppRate + effectiveRat + terceirosRate + fgtsRate) / 100) * provRate;
  }
  if (input.settings.includeFgtsFineProvision) {
    totalRate += 0.4 * (fgtsRate + (input.settings.includeProvisions ? (fgtsRate / 100) * (((1 + 1 + 1 / 3) / 12) * 100) : 0));
  }

  const employerChargesOnOvertime = round2(taxableOvertimeBase * (totalRate / 100));
  const totalMonthly = round2(taxableOvertimeBase + employerChargesOnOvertime);
  const totalAnnual = round2(totalMonthly * 12);
  const hiringMonthly = round2(input.hiringMonthlyCost);
  const monthlyDifference = round2(totalMonthly - hiringMonthly);

  let cheaperOption: OvertimeAlternative["cheaperOption"] = "empate";
  if (monthlyDifference > 1) cheaperOption = "contratar";
  else if (monthlyDifference < -1) cheaperOption = "hora_extra";

  return {
    uncoveredWeeklyHours: round2(Math.max(0, input.uncoveredWeeklyHours)),
    uncoveredMonthlyHours,
    overtimeHourlyRate,
    overtimeBaseMonthly,
    dsrMonthly,
    employerChargesOnOvertime,
    totalMonthly,
    totalAnnual,
    hiringMonthly,
    monthlyDifference,
    cheaperOption,
  };
}

export function exportTaxReportToCsv(title: string, breakdown: EmployerCostBreakdown): string {
  const header = [
    "Relatorio",
    "Regime Tributario",
    "Fator",
    "Categoria",
    "Aliquota (%)",
    "Valor Mensal (R$)",
    "Valor Anual (R$)",
    "Base Legal",
  ];

  const categoryLabels: Record<TaxItemCategory, string> = {
    guia_mensal: "Guia mensal",
    provisao: "Provisao trabalhista",
    beneficio: "Beneficio opcional",
  };

  const lines = [header.map(sanitizeCsvCell).join(",")];

  lines.push(
    [
      title,
      breakdown.regimeName,
      "Salario Bruto Base",
      "Base",
      "100.00",
      breakdown.grossSalaryBase.toFixed(2),
      (breakdown.grossSalaryBase * 12).toFixed(2),
      "CLT / Contrato",
    ]
      .map(sanitizeCsvCell)
      .join(","),
  );

  for (const item of breakdown.items) {
    lines.push(
      [
        title,
        breakdown.regimeName,
        item.label,
        categoryLabels[item.category],
        item.ratePercent.toFixed(2),
        item.monthlyAmount.toFixed(2),
        item.annualAmount.toFixed(2),
        item.legalBasis,
      ]
        .map(sanitizeCsvCell)
        .join(","),
    );
  }

  lines.push(
    [
      title,
      breakdown.regimeName,
      "CUSTO TOTAL EMPRESA",
      "Total",
      (breakdown.costMultiplier * 100).toFixed(2),
      breakdown.totalEmployerMonthly.toFixed(2),
      breakdown.totalEmployerAnnual.toFixed(2),
      breakdown.legalBasis,
    ]
      .map(sanitizeCsvCell)
      .join(","),
  );

  return lines.join("\r\n");
}
