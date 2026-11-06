import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

import { getSite, SITE_DEFAULT } from "@/lib/site";
import Script from "next/script";
import Track from "@/components/Track";
import { getGoogleConfig } from "@/lib/google";

/** Mantido para sitemap/robots; a configuração viva vem de getSite(). */
export const SITE = SITE_DEFAULT;

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return {
    metadataBase: new URL(site.url),
    title: { default: site.title, template: `%s | ${site.name}` },
    description: site.description,
    alternates: { canonical: "./" }, // canonical relativo: cada página aponta para si mesma no domínio canônico
    verification: { ...(site.gsc ? { google: site.gsc } : {}), other: { lomadee: ["2324685"] } }, // metatag de verificação do canal no Lomadee
    openGraph: { siteName: site.name, type: "website", locale: "pt_BR", images: [{ url: site.ogImage, width: 1200, height: 630, alt: site.name }] },
    twitter: { card: "summary_large_image", images: [site.ogImage], ...(site.twitter ? { site: `@${site.twitter}` } : {}) },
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
  const g = await getGoogleConfig().catch(() => null);
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600;700&display=swap" />
      </head>
      <body>
        {g?.gtm ? <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${g.gtm}');`}</Script> : null}
        {g?.adsId && !site.ga4 ? (<><Script src={`https://www.googletagmanager.com/gtag/js?id=${g.adsId}`} strategy="afterInteractive" /><Script id="ads" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${g.adsId}')`}</Script></>) : null}
        <Track adsId={g?.adsId} adsLabel={g?.adsLabel} />
        {/* Opt-out do dono: quem já abriu /admin neste navegador tem a flag pmc_noga e não entra nas métricas (GA4 e Ads). */}
        {site.ga4 || g?.adsId ? <Script id="noga" strategy="beforeInteractive">{`try{if(localStorage.getItem('pmc_noga')==='1'||document.cookie.indexOf('pmc_noga=1')>-1){${site.ga4 ? `window['ga-disable-${site.ga4}']=true;` : ""}${g?.adsId ? `window['ga-disable-${g.adsId}']=true;` : ""}}}catch(e){}`}</Script> : null}
        {site.ga4 ? (<><Script src={`https://www.googletagmanager.com/gtag/js?id=${site.ga4}`} strategy="afterInteractive" /><Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${site.ga4}',{anonymize_ip:true});${g?.adsId ? `gtag('config','${g.adsId}');` : ""}`}</Script></>) : null}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
          { "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, email: "contato@pneupromeucarro.com.br", contactPoint: { "@type": "ContactPoint", email: "contato@pneupromeucarro.com.br", contactType: "customer support", availableLanguage: "pt-BR" }, logo: new URL(site.logo, site.url).toString(), ...(site.sameAs.length ? { sameAs: site.sameAs } : {}) },
          { "@context": "https://schema.org", "@type": "WebSite", name: site.name, alternateName: ["Pneu pro Meu Carro", "pneupromeucarro"], url: site.url, potentialAction: { "@type": "SearchAction", target: `${site.url}/pneu?q={search_term_string}`, "query-input": "required name=search_term_string" } },
        ]) }} />
        <header className="top">
          <div className="inner">
            <Link href="/" className="brand"><Logo />{SITE.name}</Link>
            <nav>
              <Link href="/marcas">Marcas</Link>
              <Link href="/pneu">Medidas</Link>
              <Link href="/ferramentas">Ferramentas</Link>
              <Link href="/sobre">Como funciona</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer>
          <div className="inner">
            <span>© {new Date().getFullYear()} {SITE.name}</span>
            <Link href="/sobre">Sobre</Link>
            <Link href="/ferramentas">Ferramentas</Link>
            <Link href="/dados">Dados</Link>
            <Link href="/precos">Painel de preços</Link>
            <Link href="/incorporar">Incorporar</Link>
            <Link href="/como-ganhamos-dinheiro">Como ganhamos dinheiro</Link>
            <Link href="/privacidade">Privacidade</Link>
            <a href="mailto:contato@pneupromeucarro.com.br">contato@pneupromeucarro.com.br</a>
            <span>As medidas listadas são referência; confirme no manual do seu veículo ou na lateral do pneu atual.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
