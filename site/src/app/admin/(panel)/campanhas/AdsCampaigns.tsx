"use client";
import { useEffect, useState } from "react";
import type { AdsCampaign } from "@/lib/ads";

const brl = (v: number) => "R$ " + v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** Campanhas da conta do Google Ads com pausar/ativar e orçamento. Só aparece quando a API está conectada. */
export default function AdsCampaigns({ refreshKey = 0 }: { refreshKey?: number }) {
  const [rows, setRows] = useState<AdsCampaign[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  async function load() {
    const r = await fetch("/api/admin/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "list" }) });
    const j = await r.json().catch(() => ({}));
    if (j.error) { setErr(j.error); setRows([]); } else { setErr(""); setRows(j.campaigns || []); }
  }
  useEffect(() => { load(); }, [refreshKey]);
  async function act(body: Record<string, unknown>, id: string) {
    setBusy(id);
    const r = await fetch("/api/admin/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (j.error) setErr(j.error);
    setBusy(""); await load();
  }
  if (rows === null) return <p className="muted">carregando campanhas do Google Ads…</p>;
  return (
    <>
      <p className="muted" style={{ margin: 0 }}><button className="lnk" type="button" onClick={() => { setRows(null); load(); }}>atualizar agora</button> · métricas dos últimos 30 dias; o Google consolida cliques e custo com até ~3 h de atraso.</p>
      {err ? <p style={{ color: "var(--bad)" }}>{err}</p> : null}
      {rows.length ? (
        <div className="tablewrap"><table>
          <thead><tr><th>Campanha</th><th>Status</th><th>Orç./dia</th><th>CPC máx.</th><th>Cliques 30d</th><th>Impr.</th><th>CTR</th><th>Custo</th><th>Conv.</th><th></th></tr></thead>
          <tbody>{rows.map((c) => (
            <tr key={c.id}>
              <td>{c.name}<div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11 }}>{c.id}</div></td>
              <td><span className={`pill ${c.status === "ENABLED" ? "ok" : "no"}`}>{c.status === "ENABLED" ? "ativa" : c.status === "PAUSED" ? "pausada" : c.status.toLowerCase()}</span></td>
              <td>{brl(c.budget)}</td><td>{c.cpcCeiling != null ? brl(c.cpcCeiling) : "—"}</td>
              <td>{c.clicks}</td><td>{c.impressions}</td><td>{(c.ctr * 100).toFixed(1)}%</td><td>{brl(c.cost)}</td><td>{c.conversions}</td>
              <td style={{ whiteSpace: "nowrap" }}>
                <button className="lnk" type="button" disabled={busy === c.id} onClick={() => act({ action: "status", id: c.id, status: c.status === "ENABLED" ? "PAUSED" : "ENABLED" }, c.id)}>{c.status === "ENABLED" ? "pausar" : "ativar"}</button>
                {" · "}
                <button className="lnk" type="button" disabled={busy === c.id} onClick={() => { const b = prompt("Orçamento por dia (R$)", String(c.budget)); if (!b) return; const cpc = prompt("CPC máximo (R$)", String(c.cpcCeiling ?? 1.5)); act({ action: "budget", id: c.id, budget: +b.replace(",", "."), cpc: cpc ? +cpc.replace(",", ".") : undefined }, c.id); }}>orçamento</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : !err ? <p className="muted">Nenhuma campanha na conta ainda.</p> : null}
    </>
  );
}
