"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/ui/Icon";

interface DashboardSidebarProps {
  userName: string;
  companyName: string;
  role: "user" | "admin";
}

interface SidebarLink {
  href: string;
  label: string;
  icon: IconName;
  adminOnly?: boolean;
}

const links: SidebarLink[] = [
  { href: "/painel", label: "Visão Geral", icon: "chart" },
  { href: "/painel/simulacoes", label: "Minhas Simulações", icon: "sliders" },
  { href: "/painel/equipes", label: "Equipes & Pessoas", icon: "users" },
  { href: "/painel/escalas", label: "Escalas 5x2", icon: "calendar" },
  { href: "/tributacao", label: "Tributação 2026", icon: "shield" },
  { href: "/modelos", label: "Modelos por Setor", icon: "layers" },
  { href: "/painel/leads", label: "Solicitações / Leads", icon: "building", adminOnly: true },
];

export default function DashboardSidebar({
  userName,
  companyName,
  role,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const visibleLinks = links.filter((link) => !link.adminOnly || role === "admin");

  return (
    <aside className="dashboard-sidebar" aria-label="Menu do painel">
      <div className="dashboard-sidebar__profile">
        <span className="dashboard-sidebar__avatar" aria-hidden="true">
          {userName.charAt(0).toUpperCase()}
        </span>
        <div>
          <strong>{userName}</strong>
          <span>{companyName || "Minha operação"}</span>
        </div>
      </div>

      <nav className="dashboard-sidebar__nav">
        {visibleLinks.map((link) => {
          const active =
            link.href === "/painel"
              ? pathname === "/painel"
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`dashboard-sidebar__link ${active ? "dashboard-sidebar__link--active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon name={link.icon} size={18} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="dashboard-sidebar__quick">
        <Link href="/simulador" className="button button--primary button--small button--full">
          <Icon name="plus" size={16} /> Nova simulação
        </Link>
        <Link href="/escalas" className="button button--outline button--small button--full">
          <Icon name="calendar" size={16} /> Nova escala 5x2
        </Link>
      </div>
    </aside>
  );
}
