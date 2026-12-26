"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import Icon from "@/components/ui/Icon";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
  showDemoLogin?: boolean;
}

export default function AuthForm({
  mode,
  nextPath = "/painel",
  showDemoLogin = false,
}: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/painel";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, companyName, email, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível concluir a operação.");
      }

      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo() {
    setEmail("demo@steescalas.com.br");
    setPassword("SteDemo!2026");
    setError(null);
  }

  return (
    <div className="auth-wrap shell">
      <div className="auth-card">
        <p className="eyebrow">{mode === "login" ? "Acesso à plataforma" : "Nova conta"}</p>
        <h1>{mode === "login" ? "Entrar no STE Escalas" : "Crie sua conta gratuita"}</h1>
        <p className="auth-card__subtitle">
          {mode === "login"
            ? "Acesse suas simulações salvas, equipes cadastradas e escalas 5x2."
            : "Salve seus estudos de cobertura, gerencie equipes e exporte escalas."}
        </p>

        {error ? (
          <div className="alert alert--error" role="alert" style={{ marginBottom: 16 }}>
            <Icon name="alert" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" ? (
            <>
              <div className="field">
                <label htmlFor="auth-name">Nome completo</label>
                <input
                  id="auth-name"
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>
              <div className="field">
                <label htmlFor="auth-company">Empresa (opcional)</label>
                <input
                  id="auth-company"
                  className="input"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex.: Mercado Central"
                />
              </div>
            </>
          ) : null}

          <div className="field">
            <label htmlFor="auth-email">E-mail</label>
            <input
              id="auth-email"
              type="email"
              className="input"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@empresa.com.br"
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Senha</label>
            <input
              id="auth-password"
              type="password"
              className="input"
              required
              minLength={mode === "register" ? 8 : 1}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Mínimo 8 caracteres" : "Sua senha"}
            />
          </div>

          <button type="submit" className="button button--primary button--full" disabled={submitting}>
            {submitting
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar no painel"
                : "Criar conta e acessar painel"}
          </button>

          {mode === "login" && showDemoLogin ? (
            <button type="button" className="button button--outline button--full" onClick={fillDemo}>
              <Icon name="sparkles" size={16} /> Preencher conta demonstração
            </button>
          ) : null}
        </form>

        <p className="field__hint" style={{ marginTop: 18, textAlign: "center" }}>
          {mode === "login" ? (
            <>
              Ainda não tem conta? <Link href="/cadastro" className="text-link">Cadastre-se</Link>
            </>
          ) : (
            <>
              Já possui conta? <Link href="/login" className="text-link">Entrar</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
