"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BrandMark from "@/components/ui/BrandMark";
import Icon from "@/components/ui/Icon";

interface NavUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}

interface SiteHeaderProps {
  initialUser: NavUser | null;
}

const navigation = [
  { label: "Início", href: "/" },
  { label: "Simulador", href: "/simulador" },
  { label: "Escalas", href: "/escalas" },
  { label: "Modelos", href: "/modelos" },
  { label: "Planos", href: "/planos" },
  { label: "Como funciona", href: "/como-funciona" },
  { label: "Dúvidas", href: "/duvidas" },
];

export default function SiteHeader({ initialUser }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(initialUser);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="site-header">
      <div className="shell site-header__inner">
        <Link className="brand" href="/" aria-label="STE Escalas — página inicial">
          <BrandMark />
          <span className="brand__divider" aria-hidden="true" />
          <span className="brand__word">Escalas</span>
          <span className="brand__badge">5x2</span>
        </Link>

        <nav className="desktop-nav" aria-label="Navegação principal">
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`desktop-nav__link ${active ? "desktop-nav__link--active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="site-header__actions">
          {user ? (
            <>
              <Link
                href="/painel"
                className={`button button--small button--outline ${isActive("/painel") ? "button--active" : ""}`}
              >
                <Icon name="user" size={16} /> Painel
              </Link>
              <button
                type="button"
                className="button button--small button--ghost"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <Icon name="logout" size={16} /> Sair
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="button button--small button--ghost">
                Entrar
              </Link>
              <Link href="/cadastro" className="button button--small button--primary">
                Criar conta
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={mobileOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((current) => !current)}
        >
          <Icon name={mobileOpen ? "x" : "menu"} size={22} />
        </button>
      </div>

      {mobileOpen ? (
        <div className="mobile-drawer" role="dialog" aria-label="Menu de navegação">
          <nav className="mobile-drawer__nav">
            {navigation.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`mobile-drawer__link ${active ? "mobile-drawer__link--active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mobile-drawer__actions">
            {user ? (
              <>
                <Link href="/painel" className="button button--primary button--full">
                  <Icon name="user" size={17} /> Ir para o Painel ({user.name.split(" ")[0]})
                </Link>
                <button
                  type="button"
                  className="button button--outline button--full"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  <Icon name="logout" size={17} /> Sair da conta
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="button button--outline button--full">
                  Entrar
                </Link>
                <Link href="/cadastro" className="button button--primary button--full">
                  Criar conta grátis
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
