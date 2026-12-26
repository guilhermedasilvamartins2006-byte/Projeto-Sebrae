import Link from "next/link";
import BrandMark from "@/components/ui/BrandMark";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="site-footer__grid">
          <div className="site-footer__brand-block">
            <Link className="brand" href="/" aria-label="STE Escalas — início">
              <BrandMark />
              <span className="brand__divider" aria-hidden="true" />
              <span className="brand__word">Escalas</span>
              <span className="brand__badge">5x2</span>
            </Link>
            <p className="site-footer__tagline">
              Planejamento de cobertura, simulação financeira e escalas 5x2 para pequenos negócios,
              varejo, serviços e equipes de RH/DP.
            </p>
            <span className="site-footer__demo-pill">Ambiente demonstrativo · SQLite local</span>
          </div>

          <div className="site-footer__column">
            <h3>Produto</h3>
            <ul>
              <li><Link href="/simulador">Simulador 5x2</Link></li>
              <li><Link href="/tributacao">Tributação e Encargos</Link></li>
              <li><Link href="/escalas">Montador de Escalas</Link></li>
              <li><Link href="/modelos">Modelos por Setor</Link></li>
              <li><Link href="/planos">Planos e Contato</Link></li>
            </ul>
          </div>

          <div className="site-footer__column">
            <h3>Recursos</h3>
            <ul>
              <li><Link href="/como-funciona">Como funciona</Link></li>
              <li><Link href="/duvidas">Dúvidas frequentes</Link></li>
              <li><Link href="/planos#contato">Solicitar teste de 7 dias</Link></li>
            </ul>
          </div>

          <div className="site-footer__column">
            <h3>Conta</h3>
            <ul>
              <li><Link href="/painel">Painel</Link></li>
              <li><Link href="/login">Entrar</Link></li>
              <li><Link href="/cadastro">Criar conta</Link></li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© 2026 STE Escalas · Projeto Sebrae</span>
          <span>
            Resultados didáticos para apoio ao planejamento. Não substituem assessoria contábil ou jurídica.
          </span>
        </div>
      </div>
    </footer>
  );
}
