"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const GROUPS: { title?: string; items: { href: string; label: string }[] }[] = [
  { items: [{ href: "/admin", label: "Painel" }] },
  { title: "Catálogo", items: [{ href: "/admin/anomalias", label: "Anomalias" }, { href: "/admin/marcas", label: "Marcas e logos" }, { href: "/admin/modelos", label: "Modelos a confirmar" }] },
  { title: "Receita", items: [{ href: "/admin/cliques", label: "Cliques nas ofertas" }, { href: "/admin/comunidade", label: "Comunidades" }, { href: "/admin/afiliados", label: "Afiliados" }, { href: "/admin/links", label: "Fila de links do ML" }] },
  { title: "Marketing", items: [{ href: "/admin/campanhas", label: "Campanhas" }, { href: "/admin/seo", label: "SEO" }, { href: "/admin/backlinks", label: "Backlinks" }] },
  { title: "Integrações", items: [{ href: "/admin/google", label: "Google" }, { href: "/admin/ia", label: "IA" }, { href: "/admin/email", label: "E-mail e alertas" }] },
  { title: "Sistema", items: [{ href: "/admin/operacoes", label: "Operações" }] },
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
