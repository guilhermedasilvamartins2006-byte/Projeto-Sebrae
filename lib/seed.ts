import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { calculateSimulation } from "./simulator.ts";
import { analyzeSchedule, generateSuggested5x2Schedule } from "./schedule.ts";

export const DEMO_USER_EMAIL = "demo@steescalas.com.br";
export const DEMO_USER_PASSWORD = "SteDemo!2026";

export function isDemoSeedEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.STE_SEED_DEMO_USER === "true";
}

function hashPasswordRaw(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export const SEED_TEMPLATES = [
  {
    id: "tpl-lojas-mercados",
    slug: "lojas-e-mercados",
    name: "Mercado de bairro 7 dias",
    segment: "lojas-e-mercados",
    segmentLabel: "Lojas e mercados",
    summary: "Operação diária de atendimento e caixa com revezamento contínuo entre turnos manhã e tarde.",
    openingDays: 7,
    openingHoursPerDay: 12,
    requiredPeopleAtOnce: 2,
    currentEmployees: 4,
    averageMonthlySalary: 1680,
    weeklyHourLimit: 42,
    recommendedShifts: ["08:00-16:00", "12:00-20:00"],
    tips: [
      "Mantenha pelo menos 2 folgas semanais planejadas com antecedência.",
      "Sobreponha os turnos nos horários de pico de caixa entre 12h e 16h.",
      "Valide escalas de domingo conforme convenção coletiva do comércio local.",
    ],
  },
  {
    id: "tpl-farmacias",
    slug: "farmacias",
    name: "Farmácia atendimento estendido",
    segment: "farmacias",
    segmentLabel: "Farmácias",
    summary: "Cobertura estendida de balcão e atendimento com duas faixas principais durante toda a semana.",
    openingDays: 7,
    openingHoursPerDay: 14,
    requiredPeopleAtOnce: 2,
    currentEmployees: 5,
    averageMonthlySalary: 1950,
    weeklyHourLimit: 40,
    recommendedShifts: ["07:00-15:00", "13:00-21:00"],
    tips: [
      "Considere a presença obrigatória de responsável técnico conforme legislação sanitária.",
      "Alterne finais de semana entre duplas de atendimento para reduzir desgaste.",
      "Acompanhe o saldo semanal em horas antes de aprovar horas extras.",
    ],
  },
  {
    id: "tpl-bares-restaurantes",
    slug: "bares-e-restaurantes",
    name: "Restaurante almoço e jantar",
    segment: "bares-e-restaurantes",
    segmentLabel: "Bares e restaurantes",
    summary: "Grade 5x2 para salão e cozinha com reforço de sexta a domingo e folgas concentradas em dias úteis.",
    openingDays: 6,
    openingHoursPerDay: 10,
    requiredPeopleAtOnce: 3,
    currentEmployees: 5,
    averageMonthlySalary: 1750,
    weeklyHourLimit: 42,
    recommendedShifts: ["10:00-18:00", "14:00-22:00"],
    tips: [
      "Distribua folgas em terça e quarta para proteger a capacidade no fim de semana.",
      "Separe equipes de salão e cozinha para visualizar déficits por função.",
      "Inclua encargos didáticos no simulador para estimar o custo real da transição.",
    ],
  },
  {
    id: "tpl-servicos-continuos",
    slug: "servicos-continuos",
    name: "Central de serviços e suporte",
    segment: "servicos-continuos",
    segmentLabel: "Serviços contínuos",
    summary: "Atendimento contínuo com escala previsível para recepção, suporte ao cliente ou manutenção.",
    openingDays: 7,
    openingHoursPerDay: 10,
    requiredPeopleAtOnce: 2,
    currentEmployees: 4,
    averageMonthlySalary: 2100,
    weeklyHourLimit: 40,
    recommendedShifts: ["08:00-16:00", "10:00-18:00"],
    tips: [
      "Documente passagens de turno entre manhã e tarde para evitar retrabalho.",
      "Revise indicadores de demanda por dia antes de ajustar o quadro.",
      "Use o painel para comparar cenários de 44h, 42h e 40h.",
    ],
  },
  {
    id: "tpl-mei-me-epp",
    slug: "mei-me-epp",
    name: "Pequena loja com equipe enxuta",
    segment: "mei-me-epp",
    segmentLabel: "MEIs, MEs e EPPs",
    summary: "Modelo simples para negócios de 2 a 4 pessoas que desejam migrar para 5x2 sem fechar as portas.",
    openingDays: 6,
    openingHoursPerDay: 9,
    requiredPeopleAtOnce: 1,
    currentEmployees: 2,
    averageMonthlySalary: 1550,
    weeklyHourLimit: 42,
    recommendedShifts: ["08:00-16:00", "09:00-17:00"],
    tips: [
      "Comece comparando a necessidade semanal total com a capacidade disponível.",
      "Pequenos ajustes no horário de abertura podem reduzir horas descobertas.",
      "Guarde diferentes cenários para discutir com o contador.",
    ],
  },
  {
    id: "tpl-rh-dp",
    slug: "rh-e-dp",
    name: "Estudo comparativo RH e DP",
    segment: "rh-e-dp",
    segmentLabel: "RH e departamento pessoal",
    summary: "Template de diagnóstico rápido para apresentações internas, workshops Sebrae e revisão por setor.",
    openingDays: 5,
    openingHoursPerDay: 8.5,
    requiredPeopleAtOnce: 4,
    currentEmployees: 4,
    averageMonthlySalary: 2600,
    weeklyHourLimit: 40,
    recommendedShifts: ["08:00-16:00", "09:00-17:00"],
    tips: [
      "Exporte a escala em CSV ou JSON para anexar a relatórios e atas de reunião.",
      "Reforce que divisores 220/210/200 são referências didáticas.",
      "Sempre valide regras específicas com acordos e convenções coletivas.",
    ],
  },
];

export function seedDatabase(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // Seed sector templates idempotently
  const insertTemplate = db.prepare(`
    INSERT INTO templates (
      id, slug, name, segment, segment_label, summary,
      opening_days, opening_hours_per_day, required_people_at_once,
      current_employees, average_monthly_salary, weekly_hour_limit,
      recommended_shifts_json, tips_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO NOTHING
  `);

  for (const tpl of SEED_TEMPLATES) {
    insertTemplate.run(
      tpl.id,
      tpl.slug,
      tpl.name,
      tpl.segment,
      tpl.segmentLabel,
      tpl.summary,
      tpl.openingDays,
      tpl.openingHoursPerDay,
      tpl.requiredPeopleAtOnce,
      tpl.currentEmployees,
      tpl.averageMonthlySalary,
      tpl.weeklyHourLimit,
      JSON.stringify(tpl.recommendedShifts),
      JSON.stringify(tpl.tips),
      now,
    );
  }

  // Never create the documented demo administrator or demo records in production by default.
  // Opt in only for intentionally disposable demo deployments.
  if (!isDemoSeedEnabled()) {
    return;
  }

  // Seed demo admin user idempotently
  const existingDemo = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(DEMO_USER_EMAIL) as { id: string } | undefined;

  const demoUserId = existingDemo?.id ?? "user-demo-ste";

  if (!existingDemo) {
    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, company_name, role, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      demoUserId,
      "Equipe Demo STE",
      DEMO_USER_EMAIL,
      hashPasswordRaw(DEMO_USER_PASSWORD),
      "Mercado Modelo STE",
      "admin",
      now,
    );
  }

  // Seed sample teams & employees only if demo user has none
  const teamCount = db
    .prepare("SELECT COUNT(*) AS total FROM teams WHERE user_id = ?")
    .get(demoUserId) as { total: number };

  if (Number(teamCount.total) === 0) {
    db.prepare(`
      INSERT INTO teams (id, user_id, name, segment, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      "team-demo-frente-loja",
      demoUserId,
      "Frente de Loja",
      "lojas-e-mercados",
      "Operação de caixa e atendimento ao público durante os 7 dias da semana.",
      now,
      now,
    );
    db.prepare(`
      INSERT INTO teams (id, user_id, name, segment, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      "team-demo-reposicao",
      demoUserId,
      "Reposição e Estoque",
      "lojas-e-mercados",
      "Equipe de apoio para abertura, recebimento e reposição de gôndolas.",
      now,
      now,
    );

    const insertEmployee = db.prepare(`
      INSERT INTO employees (
        id, user_id, team_id, name, role, weekly_hour_limit, monthly_salary, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const demoEmployees = [
      ["emp-demo-1", "team-demo-frente-loja", "Ana Souza", "Operadora de Caixa", 42, 1680],
      ["emp-demo-2", "team-demo-frente-loja", "Bruno Lima", "Atendente", 42, 1650],
      ["emp-demo-3", "team-demo-frente-loja", "Camila Rocha", "Líder de Turno", 40, 2150],
      ["emp-demo-4", "team-demo-reposicao", "Diego Alves", "Repositor", 42, 1620],
      ["emp-demo-5", "team-demo-reposicao", "Elisa Mendes", "Auxiliar de Estoque", 42, 1620],
    ] as const;

    for (const [id, teamId, name, role, limit, salary] of demoEmployees) {
      insertEmployee.run(id, demoUserId, teamId, name, role, limit, salary, now, now);
    }
  }

  // Seed sample simulations only if demo user has none
  const simCount = db
    .prepare("SELECT COUNT(*) AS total FROM simulations WHERE user_id = ?")
    .get(demoUserId) as { total: number };

  if (Number(simCount.total) === 0) {
    const sim1Inputs = {
      openingDays: 7,
      openingHoursPerDay: 12,
      requiredPeopleAtOnce: 2,
      currentEmployees: 4,
      averageMonthlySalary: 1680,
      includeCharges: true,
      chargesPercent: 68,
      taxSettings: {
        regime: "simples_anexo_1_3_5" as const,
        ratRate: 2,
        fap: 1,
        terceirosRate: 5.8,
        includeProvisions: true,
        includeFgtsFineProvision: true,
        vtMonthlyTotal: 220,
        vrMonthlyCompany: 0,
      },
    };
    const sim2Inputs = {
      openingDays: 6,
      openingHoursPerDay: 10,
      requiredPeopleAtOnce: 1,
      currentEmployees: 2,
      averageMonthlySalary: 1621,
      includeCharges: false,
      chargesPercent: 68,
      taxSettings: {
        regime: "lucro_presumido_real" as const,
        ratRate: 2,
        fap: 1,
        terceirosRate: 5.8,
        includeProvisions: true,
        includeFgtsFineProvision: true,
        vtMonthlyTotal: 0,
        vrMonthlyCompany: 0,
      },
    };

    const insertSim = db.prepare(`
      INSERT INTO simulations (id, user_id, name, segment, inputs_json, results_json, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertSim.run(
      "sim-demo-1",
      demoUserId,
      "Loja Principal — Transição 42h",
      "lojas-e-mercados",
      JSON.stringify(sim1Inputs),
      JSON.stringify(calculateSimulation(sim1Inputs)),
      "Estudo inicial para manter operação diária de 12h com 2 pessoas simultâneas.",
      now,
      now,
    );

    insertSim.run(
      "sim-demo-2",
      demoUserId,
      "Unidade Compacta — Sáb/Seg",
      "mei-me-epp",
      JSON.stringify(sim2Inputs),
      JSON.stringify(calculateSimulation(sim2Inputs)),
      "Cenário de loja enxuta fechando aos domingos.",
      now,
      now,
    );
  }

  // Seed sample schedules only if demo user has none
  const schedCount = db
    .prepare("SELECT COUNT(*) AS total FROM schedules WHERE user_id = ?")
    .get(demoUserId) as { total: number };

  if (Number(schedCount.total) === 0) {
    const rows1 = generateSuggested5x2Schedule({
      employees: [
        { id: "emp-demo-1", name: "Ana Souza", role: "Operadora de Caixa", weeklyHourLimit: 42 },
        { id: "emp-demo-2", name: "Bruno Lima", role: "Atendente", weeklyHourLimit: 42 },
        { id: "emp-demo-3", name: "Camila Rocha", role: "Líder de Turno", weeklyHourLimit: 40 },
      ],
      openingDays: 7,
      openingHoursPerDay: 12,
      requiredPeoplePerDay: 2,
      weeklyHourLimit: 42,
      primaryShift: "08:00-16:00",
      secondaryShift: "12:00-20:00",
    });
    const analysis1 = analyzeSchedule(rows1, {
      openingDays: 7,
      openingHoursPerDay: 12,
      requiredPeoplePerDay: 2,
      weeklyHourLimit: 42,
    });

    const rows2 = generateSuggested5x2Schedule({
      employees: [
        { id: "emp-demo-4", name: "Diego Alves", role: "Repositor", weeklyHourLimit: 42 },
        { id: "emp-demo-5", name: "Elisa Mendes", role: "Auxiliar de Estoque", weeklyHourLimit: 42 },
      ],
      openingDays: 6,
      openingHoursPerDay: 8,
      requiredPeoplePerDay: 1,
      weeklyHourLimit: 42,
      primaryShift: "08:00-16:00",
      secondaryShift: "10:00-18:00",
    });
    const analysis2 = analyzeSchedule(rows2, {
      openingDays: 6,
      openingHoursPerDay: 8,
      requiredPeoplePerDay: 1,
      weeklyHourLimit: 42,
    });

    const insertSchedule = db.prepare(`
      INSERT INTO schedules (
        id, user_id, team_id, name, segment,
        opening_days, opening_hours_per_day, required_people_per_day, weekly_hour_limit,
        rows_json, analysis_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertSchedule.run(
      "sched-demo-1",
      demoUserId,
      "team-demo-frente-loja",
      "Escala Semana — Frente de Loja",
      "lojas-e-mercados",
      7,
      12,
      2,
      42,
      JSON.stringify(rows1),
      JSON.stringify(analysis1),
      now,
      now,
    );

    insertSchedule.run(
      "sched-demo-2",
      demoUserId,
      "team-demo-reposicao",
      "Escala Semana — Reposição",
      "lojas-e-mercados",
      6,
      8,
      1,
      42,
      JSON.stringify(rows2),
      JSON.stringify(analysis2),
      now,
      now,
    );
  }

  // Seed sample leads only if empty
  const leadCount = db.prepare("SELECT COUNT(*) AS total FROM leads").get() as { total: number };
  if (Number(leadCount.total) === 0) {
    const insertLead = db.prepare(`
      INSERT INTO leads (
        id, name, email, company_name, phone, plan, billing_cycle, team_size, message, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertLead.run(
      "lead-demo-1",
      "Fernanda Costa",
      "fernanda@padariasol.example",
      "Padaria Sol Nascente",
      "(84) 99900-1122",
      "pro",
      "anual",
      "11 a 25 pessoas",
      "Queremos simular a transição de atendimento no balcão para 5x2.",
      "em_contato",
      now,
    );
    insertLead.run(
      "lead-demo-2",
      "Rafael Oliveira",
      "rafael@farmavida.example",
      "Drogaria FarmaVida",
      "(84) 98811-2233",
      "basico",
      "mensal",
      "2 a 10 pessoas",
      "Interesse no teste grátis de 7 dias para validar turnos.",
      "novo",
      now,
    );
  }
}
