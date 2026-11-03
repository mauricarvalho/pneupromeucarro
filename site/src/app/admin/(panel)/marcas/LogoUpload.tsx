"use client";
import { useState } from "react";

export default function LogoUpload({ slug, label, thumb, hasLogo, items, sizes }: { slug: string; label: string; thumb: string | null; hasLogo: boolean; items: number; sizes: number }) {
  const [has, setHas] = useState(hasLogo);
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState("");
  async function upload(file: File) {
    const fd = new FormData(); fd.set("slug", slug); fd.set("file", file);
    const r = await fetch("/api/admin/logo", { method: "POST", body: fd });
    setMsg(r.ok ? "Salvo." : await r.text());
    if (r.ok) { setHas(true); setV((x) => x + 1); }
  }
  async function remove() {
    const r = await fetch(`/api/admin/logo?slug=${slug}`, { method: "DELETE" });
    if (r.ok) { setHas(false); setMsg("Removido."); }
  }
  return (
    <div className="brow">
      <span />
      {has ? <img src={`/logos/${slug}?v=${v}`} alt={label} width={56} height={56} /> : thumb ? <img src={thumb} alt="" width={56} height={56} /> : <span className="noimg" />}
      <span className="what"><span className="brand">{label}</span><span className="title">{items} anúncios, {sizes} medidas. /marca/{slug}</span><span className="meta">{msg}</span></span>
      <span className="price" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <label className="go small" style={{ cursor: "pointer" }}>{has ? "Trocar" : "Subir logo"}<input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
        {has ? <button type="button" className="lnk" onClick={remove}>remover</button> : null}
      </span>
    </div>
  );
}
