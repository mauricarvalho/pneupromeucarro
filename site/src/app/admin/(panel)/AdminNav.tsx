"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const GROUPS: { title?: string; items: { href: string; label: string }[] }[] = [
  { items: [{ href: "/admin", label: "Painel" }] },
  // Os dados: buscar anúncios, corrigir o que veio errado, dar link de afiliado.
  { title: "Anúncios", items: [{ href: "/admin/operacoes", label: "Atualizar dados" }, { href: "/admin/links", label: "Links de afiliado (ML)" }, { href: "/admin/anomalias", label: "Preços estranhos" }, { href: "/admin/marcas", label: "Marcas e logos" }, { href: "/admin/modelos", label: "Modelos a confirmar" }] },
  // O que o visitante fez.
  { title: "Resultados", items: [{ href: "/admin/cliques", label: "Cliques nas ofertas" }, { href: "/admin/email", label: "Alertas de preço (e-mail)" }] },
  // Trazer visitante.
  { title: "Divulgação", items: [{ href: "/admin/campanhas", label: "Campanhas (Ads)" }, { href: "/admin/seo", label: "SEO" }, { href: "/admin/backlinks", label: "Backlinks" }, { href: "/admin/prospeccao", label: "Prospecção de links" }, { href: "/admin/social", label: "Posts sociais" }, { href: "/admin/comunidade", label: "Comunidades" }] },
  // Chaves e contas externas; mexe pouco.
  { title: "Configurações", items: [{ href: "/admin/afiliados", label: "Programas de afiliado" }, { href: "/admin/google", label: "Google" }, { href: "/admin/ia", label: "IA" }] },
];

/** Desktop: lista agrupada na sidebar. Celular: barra com a seção atual e botão Menu que abre a mesma lista por cima. */
export default function AdminNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  const current = GROUPS.flatMap((g) => g.items).find((i) => i.href === path)?.label || "Admin";
  return (
    <>
      <button type="button" className="adm-menu-btn" aria-expanded={open} aria-controls="adm-nav" onClick={() => setOpen((v) => !v)}>
        <span>{current}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
      </button>
      <nav id="adm-nav" className={`adm-nav${open ? " open" : ""}`}>
        {GROUPS.map((g, i) => (
          <div key={i} className="adm-group">
            {g.title ? <span className="adm-gt">{g.title}</span> : null}
            {g.items.map((it) => <Link key={it.href} href={it.href} aria-current={path === it.href ? "page" : undefined}>{it.label}</Link>)}
          </div>
        ))}
      </nav>
    </>
  );
}
