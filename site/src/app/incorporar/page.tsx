import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";
export const revalidate = 86400;
export const metadata: Metadata = { title: "Incorpore a calculadora de pneus no seu site", description: "Widget gratuito: calculadora de medidas de pneu e conversor de polegadas para blogs, fóruns e lojas. Copie o código e cole.", alternates: { canonical: "./" } };
export default async function Incorporar() {
  const site = await getSite();
  const code = (path: string, h: number) => `<iframe src="${site.url}/embed/${path}" width="100%" height="${h}" style="border:0;border-radius:12px" loading="lazy" title="Calculadora de pneus"></iframe>\n<p><a href="${site.url}/calculadora">Calculadora de pneus</a> por Pneu pro Meu Carro</p>`;
  return (
    <>
      <section className="hero"><div className="inner"><p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Incorporar</p><h1>Incorpore no seu site</h1><p className="lead">Gratuito para blogs, fóruns, oficinas e lojas. Cole o código; o widget se atualiza sozinho. Pedimos só que o link de crédito fique visível.</p></div></section>
      <main><div className="inner">
        <section><h2>Calculadora de medidas</h2><iframe src="/embed/calculadora?a=185-65-r15" width="100%" height={620} style={{ border: 0, borderRadius: 12, background: "var(--panel)" }} title="Calculadora de pneus" /><pre className="code-block">{code("calculadora?a=185-65-r15", 620)}</pre></section>
        <section><h2>Conversor polegadas ↔ métrico</h2><iframe src="/embed/conversor" width="100%" height={520} style={{ border: 0, borderRadius: 12, background: "var(--panel)" }} title="Conversor de medidas" /><pre className="code-block">{code("conversor", 520)}</pre></section>
        <p className="trust">Quer os dados de preço no seu site (tabela por medida, atualizada todo dia)? Veja <Link href="/dados">Dados</Link> ou fale com a gente em <Link href="/sobre">Sobre</Link>.</p>
      </div></main>
    </>
  );
}
