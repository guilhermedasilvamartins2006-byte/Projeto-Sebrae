import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "STE Escalas — planeje sua operação 5x2 com clareza",
    template: "%s | STE Escalas",
  },
  description:
    "Plataforma para simulação de cobertura, comparação de cenários 44h/42h/40h e montagem interativa de escalas 5x2.",
  applicationName: "STE Escalas",
  openGraph: {
    title: "STE Escalas — planeje sua operação 5x2 com clareza",
    description:
      "Simule cobertura, organize equipes e monte escalas 5x2 com validação visual.",
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07192e",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();
  const initialUser = user
    ? { id: user.id, name: user.name, email: user.email, role: user.role }
    : null;

  return (
    <html lang="pt-BR">
      <body>
        <a className="skip-link" href="#conteudo-principal">
          Pular para o conteúdo principal
        </a>
        <div className="app-frame">
          <SiteHeader initialUser={initialUser} />
          <main id="conteudo-principal" className="app-main">
            {children}
          </main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
