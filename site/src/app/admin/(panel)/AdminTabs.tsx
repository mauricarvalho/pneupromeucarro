"use client";
import { useState, type ReactNode } from "react";

/** Abas no padrão da tela de SEO. Os conteúdos vêm como filhos (um por aba, na mesma ordem); podem ser componentes de servidor. */
export default function AdminTabs({ tabs, children, initial }: { tabs: { id: string; label: string }[]; children: ReactNode[]; initial?: string }) {
  const [tab, setTab] = useState(initial || tabs[0].id);
  const i = Math.max(0, tabs.findIndex((t) => t.id === tab));
  return (
    <section className="adm-sec seo">
      <div className="seo-tabs" role="tablist">{tabs.map((t) => <button key={t.id} role="tab" type="button" aria-selected={t.id === tab} className={t.id === tab ? "on" : ""} onClick={() => setTab(t.id)}>{t.label}</button>)}</div>
      <div>{children[i]}</div>
    </section>
  );
}
