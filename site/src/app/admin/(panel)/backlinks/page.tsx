import { getSettings } from "@/lib/db";
import { getSite } from "@/lib/site";
import { marketReport } from "@/lib/marketReport";
import { GROUPS, fillBacklink } from "@/lib/backlinks";
import BacklinkList from "./BacklinkList";

export const dynamic = "force-dynamic";

/** Checklist de backlinks que dependem só do dono: onde ir, em que campo colar, texto pronto, feito/não feito. */
export default async function Backlinks() {
  const [saved, site, r] = await Promise.all([getSettings(["site_backlinks_done"]), getSite(), marketReport().catch(() => null)]);
  const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const min185 = r?.bySize.find((s) => s.size === "185/65 R15")?.now;
  const prem = r?.byTier.find((t) => t.tier === "premium")?.vsEntry;
  const vars = { site: site.url.replace(/^https?:\/\//, ""), url: site.url, min185: min185 ? brl(min185) : "R$ —", prem: prem ? prem.toFixed(1).replace(".", ",") : "—" };
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, text: i.text ? fillBacklink(i.text, vars) : undefined, what: fillBacklink(i.what, vars) })) }));
  const total = GROUPS.reduce((n, g) => n + g.items.length, 0);
  const done = new Set((saved.site_backlinks_done || "").split(",").filter(Boolean));
  return (
    <>
      <h1>Backlinks</h1>
      <p className="muted">Só ações que você faz sozinho, sem depender de moderador ou de resposta de alguém. Cada linha: onde ir, em que campo colar o link e o texto pronto (já com os números de hoje). Marque como feito para acompanhar.</p>
      <div className="adm-cards">
        <div><b>{done.size}/{total}</b><span>ações feitas</span></div>
        <div><b>{groups.flatMap((g) => g.items).filter((i) => !done.has(i.id)).reduce((n, i) => n + i.minutes, 0)} min</b><span>tempo estimado do que falta</span></div>
        <div><b>{vars.min185}</b><span>185/65 R15 hoje (entra nos textos)</span></div>
        <div><b>{vars.prem}×</b><span>premium vs. entrada (entra nos textos)</span></div>
      </div>
      <BacklinkList groups={groups} initialDone={[...done]} />
      <section className="adm-sec">
        <h2>Como medir</h2>
        <ul className="plain">
          <li>Search Console → Links → "Principais sites com links": novos domínios aparecem em 2–6 semanas.</li>
          <li>GA4 → Aquisição → origem "referral": tráfego que veio dos perfis e artigos.</li>
          <li>Links marcados <em className="tag">nofollow</em> não passam autoridade, mas trazem visitas e fazem o Google descobrir o site mais rápido. Valem, só não são o foco.</li>
        </ul>
      </section>
    </>
  );
}
