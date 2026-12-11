import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "STE Escalas — planeje sua operação com clareza",
  description:
    "Explore uma demonstração interativa para entender cobertura, equipe e estimativas de custo na transição para escalas 5x2.",
  applicationName: "Escala 5x2",
  openGraph: {
    title: "STE Escalas — planeje sua operação com clareza",
    description:
      "Compare cenários de cobertura e veja como pequenas mudanças afetam a sua operação.",
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07192e",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <aside className="demo-watermark" aria-label="Esta é uma versão de demonstração">
          <svg className="demo-watermark__icon" aria-hidden="true" viewBox="0 0 16 16" fill="none">
            <rect x="1.5" y="2" width="13" height="9.5" rx="2" />
            <path d="M5.5 14h5M8 11.5V14" />
            <circle cx="8" cy="6.75" r="1.5" />
          </svg>
          <span>DEMO</span>
        </aside>
      </body>
    </html>
  );
}
