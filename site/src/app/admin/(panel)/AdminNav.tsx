"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Painel" },
  { href: "/admin/afiliados", label: "Afiliados e links" },
  { href: "/admin/links", label: "Fila de links ML" },
  { href: "/admin/marcas", label: "Marcas e logos" },
  { href: "/admin/campanhas", label: "Campanhas" },
  { href: "/admin/campanhas", label: "Campanhas" },
  { href: "/admin/seo", label: "SEO" },
  { href: "/admin/google", label: "Google" },
  { href: "/admin/ia", label: "IA" },
  { href: "/admin/ia", label: "IA" },
  { href: "/admin/operacoes", label: "Operações" },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="adm-nav">
      {ITEMS.map((i) => <Link key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>{i.label}</Link>)}
    </nav>
  );
}
