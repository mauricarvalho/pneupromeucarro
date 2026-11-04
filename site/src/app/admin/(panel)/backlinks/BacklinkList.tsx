"use client";
import { useState } from "react";
import AdminTabs from "../AdminTabs";
import CopyBlock from "@/components/CopyBlock";
import type { BacklinkGroup } from "@/lib/backlinks";

export default function BacklinkList({ groups, initialDone }: { groups: BacklinkGroup[]; initialDone: string[] }) {
  const [done, setDone] = useState(() => new Set(initialDone));
  const [open, setOpen] = useState<string | null>(null);
  async function toggle(id: string) {
    const next = new Set(done); next.has(id) ? next.delete(id) : next.add(id); setDone(next);
    await fetch("/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entries: { site_backlinks_done: [...next].join(",") } }) });
  }
  return (
    <AdminTabs tabs={groups.map((g) => ({ id: g.id, label: `${g.label} · ${g.items.filter((i) => done.has(i.id)).length}/${g.items.length}` }))}>
      {groups.map((g) => (
        <div key={g.id} className="bl-group">
          <p className="muted" style={{ margin: 0 }}>{g.intro}</p>
          {g.items.map((it) => (
            <div key={it.id} className={`bl-row${done.has(it.id) ? " done" : ""}`}>
              <label className="bl-check"><input type="checkbox" checked={done.has(it.id)} onChange={() => toggle(it.id)} /></label>
              <div className="bl-main">
                <div className="bl-head"><b>{it.name}</b><span className="muted">~{it.minutes} min · campo: <em>{it.field}</em>{it.nofollow ? <> · <em className="tag">nofollow</em></> : null}</span></div>
                <p>{it.what}</p>
                {open === it.id && it.text ? <CopyBlock text={it.text} label="Copiar texto" /> : null}
              </div>
              <div className="bl-actions">
                <a className="go small" href={it.url} target="_blank" rel="noopener">Abrir ↗</a>
                {it.text ? <button type="button" className="lnk" onClick={() => setOpen(open === it.id ? null : it.id)}>{open === it.id ? "fechar texto" : "ver texto"}</button> : null}
              </div>
            </div>
          ))}
        </div>
      ))}
    </AdminTabs>
  );
}
