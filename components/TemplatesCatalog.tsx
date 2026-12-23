"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import type { TemplateRecord } from "@/lib/repositories";
import { formatCurrency } from "@/lib/simulator";
import { SEGMENT_OPTIONS } from "@/lib/validation";

interface TemplatesCatalogProps {
  initialTemplates: TemplateRecord[];
}

export default function TemplatesCatalog({ initialTemplates }: TemplatesCatalogProps) {
  const [segment, setSegment] = useState("todos");
  const [search, setSearch] = useState("");
  const [templates, setTemplates] = useState<TemplateRecord[]>(initialTemplates);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (segment !== "todos") params.set("segment", segment);
        if (search.trim()) params.set("q", search.trim());
        const res = await fetch(`/api/templates?${params.toString()}`, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          setTemplates(data.templates as TemplateRecord[]);
        }
      } catch {
        // abort ignored
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [segment, search]);

  return (
    <div className="stack-lg">
      <div className="panel stack-md">
        <div className="form-grid" style={{ gridTemplateColumns: "minmax(220px, 340px) 1fr", alignItems: "center" }}>
          <div className="field">
            <label htmlFor="tpl-search">Buscar modelo</label>
            <div style={{ position: "relative" }}>
              <input
                id="tpl-search"
                className="input"
                placeholder="Ex.: farmácia, mercado, restaurante..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label>Filtrar por segmento</label>
            <div className="chip-group">
              <button
                type="button"
                className={`chip ${segment === "todos" ? "chip--active" : ""}`}
                onClick={() => setSegment("todos")}
              >
                Todos
              </button>
              {SEGMENT_OPTIONS.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  className={`chip ${segment === item.slug ? "chip--active" : ""}`}
                  onClick={() => setSegment(item.slug)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="panel__subtitle">Carregando modelos...</p>
      ) : templates.length === 0 ? (
        <div className="empty-state">
          <Icon name="search" size={28} />
          <h3>Nenhum modelo encontrado</h3>
          <p>Tente limpar a busca ou selecionar outro segmento.</p>
          <button
            type="button"
            className="button button--outline"
            onClick={() => {
              setSegment("todos");
              setSearch("");
            }}
          >
            Mostrar todos os modelos
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {templates.map((tpl) => (
            <article key={tpl.id} className="panel stack-md">
              <div className="panel__header" style={{ marginBottom: 0 }}>
                <div>
                  <span className="badge badge--info">{tpl.segmentLabel}</span>
                  <h2 style={{ marginTop: 10 }}>{tpl.name}</h2>
                </div>
                <span className="badge badge--success">{tpl.weeklyHourLimit}h / sem</span>
              </div>

              <p style={{ margin: 0, color: "var(--muted)" }}>{tpl.summary}</p>

              <div className="form-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
                <div className="hero-card__metric-box">
                  <strong style={{ fontSize: "1.2rem" }}>{tpl.openingDays}d</strong>
                  <small>por semana</small>
                </div>
                <div className="hero-card__metric-box">
                  <strong style={{ fontSize: "1.2rem" }}>{tpl.openingHoursPerDay}h</strong>
                  <small>por dia</small>
                </div>
                <div className="hero-card__metric-box">
                  <strong style={{ fontSize: "1.2rem" }}>{tpl.currentEmployees}</strong>
                  <small>equipe base</small>
                </div>
                <div className="hero-card__metric-box">
                  <strong style={{ fontSize: "1.05rem" }}>{formatCurrency(tpl.averageMonthlySalary)}</strong>
                  <small>salário médio</small>
                </div>
              </div>

              <div>
                <p className="eyebrow" style={{ marginBottom: 6 }}>Turnos sugeridos</p>
                <div className="chip-group">
                  {tpl.recommendedShifts.map((shift) => (
                    <span key={shift} className="badge badge--info">{shift}</span>
                  ))}
                </div>
              </div>

              <ul style={{ margin: 0, paddingLeft: 18, color: "var(--muted)", fontSize: "0.88rem" }}>
                {tpl.tips.map((tip) => (
                  <li key={tip} style={{ marginBottom: 4 }}>{tip}</li>
                ))}
              </ul>

              <div className="action-row">
                <Link href={`/simulador?template=${tpl.slug}`} className="button button--primary button--small">
                  Usar no Simulador <Icon name="arrow-right" size={15} />
                </Link>
                <Link href={`/escalas?template=${tpl.slug}`} className="button button--outline button--small">
                  Criar Escala 5x2
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
