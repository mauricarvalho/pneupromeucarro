import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

import { getSite, SITE_DEFAULT } from "@/lib/site";
import Script from "next/script";

/** Mantido para sitemap/robots; a configuração viva vem de getSite(). */
export const SITE = SITE_DEFAULT;

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return {
    metadataBase: new URL(site.url),
    title: { default: site.title, template: `%s | ${site.name}` },
    description: site.description,
    alternates: { canonical: "./" }, // canonical relativo: cada página aponta para si mesma no domínio canônico
    verification: site.gsc ? { google: site.gsc } : undefined,
    openGraph: { siteName: site.name, type: "website", locale: "pt_BR", images: [{ url: "/og.png", width: 1200, height: 630, alt: site.name }] },
    twitter: { card: "summary_large_image", images: ["/og.png"] },
  };
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="16" cy="16" r="5" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M16 4v4M16 24v4M4 16h4M24 16h4" /></g>
    </svg>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Public+Sans:wght@400;500;600&family=Azeret+Mono:wght@600;700&display=swap" />
      </head>
      <body>
        {site.ga4 ? (<><Script src={`https://www.googletagmanager.com/gtag/js?id=${site.ga4}`} strategy="afterInteractive" /><Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${site.ga4}',{anonymize_ip:true})`}</Script></>) : null}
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
