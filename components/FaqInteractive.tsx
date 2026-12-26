"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Icon from "@/components/ui/Icon";

const faqs = [
  {
    category: "Simulador & Cálculos",
    question: "Os resultados substituem um cálculo oficial de folha de pagamento?",
    answer:
      "Não. Os divisores 220/210/200 e o percentual de encargos opcional são referências didáticas para comparar cenários. Encargos, DSR, adicionais e convenções coletivas devem ser confirmados com RH ou contabilidade.",
  },
  {
    category: "Simulador & Cálculos",
    question: "Por que mesmo redistribuindo turnos ainda aparecem horas descobertas?",
    answer:
      "Redistribuir turnos altera quando cada pessoa trabalha, mas não aumenta a capacidade semanal total da equipe. Se a necessidade da loja supera as horas disponíveis, o simulador aponta o déficit exato.",
  },
  {
    category: "Escala 5x2",
    question: "Como funciona a sugestão automática de escala 5x2?",
    answer:
      "O gerador distribui 5 dias de trabalho e 2 folgas semanais por colaborador, alternando pares de folga e turnos (manhã/tarde) para ampliar a cobertura ao longo da semana.",
  },
  {
    category: "Escala 5x2",
    question: "O montador garante conformidade legal trabalhista?",
    answer:
      "Não. Ele sinaliza alertas básicos — como menos de 2 folgas na semana, dias sem cobertura ou excesso acima do limite configurado — mas a escala final deve respeitar legislação e acordos aplicáveis.",
  },
  {
    category: "Planos & Conta",
    question: "Preciso criar conta para usar o simulador e o montador?",
    answer:
      "Não. Você pode explorar livremente o simulador, modelos e montador 5x2. A conta é necessária apenas para salvar simulações, equipes e escalas no banco local do painel.",
  },
  {
    category: "Planos & Conta",
    question: "Como solicito o teste grátis de 7 dias?",
    answer:
      "Acesse a página de Planos, escolha entre cobrança mensal ou anual (-20%) e preencha o formulário de contato. Sua solicitação é registrada imediatamente no sistema.",
  },
  {
    category: "Privacidade & Segurança",
    question: "Onde ficam salvos os meus dados nesta versão?",
    answer:
      "Os dados são armazenados localmente em SQLite (arquivo data/ste.db), com senhas protegidas via scrypt + salt e sessões em cookies HttpOnly. Cada conta vê apenas os próprios registros.",
  },
];

const categories = ["Todas", "Simulador & Cálculos", "Escala 5x2", "Planos & Conta", "Privacidade & Segurança"];

export default function FaqInteractive() {
  const [category, setCategory] = useState("Todas");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((item) => {
      const matchCat = category === "Todas" || item.category === category;
      const matchQuery =
        !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [category, query]);

  return (
    <div className="stack-lg">
      <div className="panel stack-md">
        <div className="field">
          <label htmlFor="faq-search">Pesquisar dúvida</label>
          <input
            id="faq-search"
            className="input"
            placeholder="Digite uma palavra-chave (ex.: folha, folgas, SQLite, plano)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="chip-group">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${category === cat ? "chip--active" : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <Icon name="search" size={26} />
          <h3>Nenhuma pergunta encontrada</h3>
          <p>Tente outro termo ou fale conosco pela página de planos.</p>
        </div>
      ) : (
        <div className="faq-list">
          {filtered.map((item, idx) => (
            <details key={item.question} className="faq-item" open={idx === 0}>
              <summary>
                <span>{item.question}</span>
                <span className="badge badge--info">{item.category}</span>
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      )}

      <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: 0 }}>Ainda ficou com alguma dúvida?</h3>
          <p className="panel__subtitle">Envie uma mensagem pelo formulário de contato comercial ou teste grátis.</p>
        </div>
        <Link href="/planos#contato" className="button button--primary button--small">
          Falar com a equipe <Icon name="arrow-right" size={15} />
        </Link>
      </div>
    </div>
  );
}
