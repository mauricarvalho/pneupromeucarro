import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const SITE = {
  name: "Pneu pro Meu Carro",
  url: "https://pneupromeucarro.com.br",
  description: "Descubra a medida de pneu original do seu carro e compare preços entre lojas, com etiqueta Inmetro e custo por km.",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, type: "website", locale: "pt_BR", images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE.name }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="16" cy="16" r="5" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M16 4v4M16 24v4M4 16h4M24 16h4" /></g>
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Public+Sans:wght@400;500;600&family=Azeret+Mono:wght@600;700&display=swap" />
      </head>
      <body>
        <header className="top">
          <div className="inner">
            <Link href="/" className="brand"><Logo />{SITE.name}</Link>
            <nav>
              <Link href="/pneu">Medidas</Link>
              <Link href="/marcas">Marcas</Link>
              <Link href="/sobre">Como funciona</Link>
              <Link href="/como-ganhamos-dinheiro">Como ganhamos dinheiro</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer>
          <div className="inner">
            <span>© {new Date().getFullYear()} {SITE.name}</span>
            <Link href="/sobre">Sobre</Link>
            <Link href="/como-ganhamos-dinheiro">Como ganhamos dinheiro</Link>
            <Link href="/privacidade">Privacidade</Link>
            <span>As medidas listadas são referência; confirme no manual do seu veículo ou na lateral do pneu atual.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
