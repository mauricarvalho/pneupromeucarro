// Roda dentro da página do gerador do Mercado Afiliados, com a sessão do usuário.
// Busca a fila no site (lotes de 30), chama o createLink como a própria página faz e grava o resultado no site.
(() => {
  if (document.getElementById("pmc-linker")) return;
  const box = document.createElement("div");
  box.id = "pmc-linker";
  box.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:99999;font:14px/1.4 Arial,sans-serif;background:#111315;color:#f4f4f1;border-radius:12px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.3);min-width:260px;max-width:340px";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b style="font-size:15px">Pneu pro Meu Carro</b><button id="pmc-cfg" title="Configurar" style="background:none;border:0;color:#c9ccd1;cursor:pointer;font-size:16px">⚙</button></div>
    <div id="pmc-status" style="color:#c9ccd1;margin:6px 0 10px">Pronto para gerar os links da fila.</div>
    <button id="pmc-run" style="width:100%;font:700 15px Arial,sans-serif;background:#ff6a00;color:#111315;border:0;border-radius:8px;padding:10px;cursor:pointer">Gerar links da fila</button>`;
  document.body.appendChild(box);
  const status = box.querySelector("#pmc-status"), run = box.querySelector("#pmc-run");
  const say = (t) => { status.textContent = t; };
  const site = (url, token, method, body) => new Promise((res, rej) => chrome.runtime.sendMessage({ type: "site", url, token, method, body }, (r) => {
    if (chrome.runtime.lastError) return rej(new Error(chrome.runtime.lastError.message));
    if (!r || !r.ok) return rej(new Error(r?.error || `site respondeu ${r?.status} (token errado ou endereço errado?)`));
    res(r.json);
  }));

  async function cfg(force) {
    const s = await chrome.storage.sync.get(["site", "token"]);
    let { site, token } = s;
    if (force || !site) site = prompt("Endereço do site (sem barra no fim):", site || "https://pneupromeucarro.com.br") || site;
    if (force || !token) token = prompt("ADMIN_TOKEN do site (fica salvo só neste navegador):", token || "") || token;
    if (site) site = site.replace(/\/$/, "");
    await chrome.storage.sync.set({ site, token });
    return { site, token };
  }
  box.querySelector("#pmc-cfg").onclick = () => cfg(true);

  run.onclick = async () => {
    const { site: siteUrl, token } = await cfg(false);
    if (!siteUrl || !token) return say("Configure o endereço e o token (⚙).");
    run.disabled = true; run.textContent = "Gerando…";
    const tag = (document.querySelector("select,input[name=tag]") || {}).value || "cama8244823";
    let ok = 0, rej = 0, lotes = 0, remaining = null;
    try {
      for (;;) {
        const b = await site(`${siteUrl}/api/admin/next-batch?n=30`, token, "GET");
        remaining = b.remaining;
        if (!b.items || !b.items.length) break;
        say(`Lote ${lotes + 1}: ${b.items.length} anúncios (${remaining} na fila)…`);
        const r = await fetch("/affiliate-program/api/v2/affiliates/createLink", { method: "POST", credentials: "include", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ urls: b.items.map((i) => i.url), tag }) }).then((r) => { if (r.status === 401 || r.status === 403) throw new Error("sessão do Mercado Afiliados expirada: faça login e clique de novo"); return r.json(); });
        const g = await site(`${siteUrl}/api/admin/import`, token, "POST", { result: r, batchIds: b.items.map((i) => i.id) });
        ok += g.imported || 0; rej += g.rejected || 0; lotes++;
        say(`${lotes} lotes · ${ok} links gravados · ${rej} fora do programa`);
        if (g.parsed === 0) { say("O gerador respondeu num formato inesperado; parei. Avise o suporte do site."); break; }
        if (lotes >= 80) break;
        await new Promise((x) => setTimeout(x, 3500 + Math.random() * 2500));
      }
      say(`Pronto: ${lotes} lotes, ${ok} links gravados, ${rej} fora do programa. Agora, no admin: Operações → Regenerar páginas.`);
    } catch (e) {
      say(`Erro: ${e.message}`);
    } finally {
      run.disabled = false; run.textContent = "Gerar links da fila";
    }
  };
})();
