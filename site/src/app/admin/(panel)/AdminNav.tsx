"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const GROUPS: { title?: string; items: { href: string; label: string }[] }[] = [
  { items: [{ href: "/admin", label: "Painel" }] },
  { title: "Catálogo", items: [{ href: "/admin/marcas", label: "Marcas e logos" }] },
  { title: "Receita", items: [{ href: "/admin/afiliados", label: "Afiliados" }, { href: "/admin/links", label: "Fila de links do ML" }] },
  { title: "Marketing", items: [{ href: "/admin/campanhas", label: "Campanhas" }, { href: "/admin/seo", label: "SEO" }] },
  { title: "Integrações", items: [{ href: "/admin/google", label: "Google" }, { href: "/admin/ia", label: "IA" }, { href: "/admin/email", label: "E-mail" }] },
  { title: "Sistema", items: [{ href: "/admin/operacoes", label: "Operações" }] },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="adm-nav">
      {GROUPS.map((g, i) => (
        <div key={i} className="adm-group">
          {g.title ? <span className="adm-gt">{g.title}</span> : null}
          {g.items.map((it) => <Link key={it.href} href={it.href} aria-current={path === it.href ? "page" : undefined}>{it.label}</Link>)}
        </div>
      ))}
    </nav>
  );
}
