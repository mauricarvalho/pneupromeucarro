// Roda dentro da página do gerador do Mercado Afiliados, com a sessão do usuário.
// Busca a fila no site (lotes de 30), chama o createLink como a própria página faz e grava o resultado no site.
(() => {
  if (document.getElementById("pmc-linker")) return;
  const box = document.createElement("div");
  box.id = "pmc-linker";
  box.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:99999;font:14px/1.4 Arial,sans-serif;background:#111315;color:#f4f4f1;border-radius:12px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.3);min-width:260px;max-width:340px";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b style="font-size:15px">Pneu pro Meu Carro</b><button id="pmc-cfg" title="Configurar" style="background:none;border:0;color:#c9ccd1;cursor:pointer;font-size:16px">⚙</button></div>
    <div id="pmc-status" style="color:#c9ccd1;margin:6px 0 10px">Pronto para gerar os links da fila.</div>
    <button id="pmc-run" style="width:100%;font:700 15px Arial,sans-serif;background:#ff6a00;color:#111315;border:0;border-radius:8px;padding:10px;cursor:pointer">Gerar links da fila</button>
    <button id="pmc-test" style="width:100%;margin-top:6px;font:13px Arial,sans-serif;background:transparent;color:#c9ccd1;border:1px solid #3a3f45;border-radius:8px;padding:7px;cursor:pointer">Testar conexão</button>`;
  document.body.appendChild(box);
  const status = box.querySelector("#pmc-status"), run = box.querySelector("#pmc-run");
  const say = (t) => { status.textContent = t; };
  // 1) pelo service worker (sem CORS); 2) se falhar, direto da página (o site libera a origem do ML).
  const viaBg = (url, token, method, body) => new Promise((res, rej) => chrome.runtime.sendMessage({ type: "site", url, token, method, body }, (r) => {
    if (chrome.runtime.lastError) return rej(new Error(chrome.runtime.lastError.message));
    if (!r || !r.ok) return rej(new Error(r?.error || `HTTP ${r?.status}`));
    res(r.json);
  }));
  const viaPage = async (url, token, method, body) => {
    const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  };
  const site = async (url, token, method, body) => {
    try { return await viaBg(url, token, method, body); }
    catch (e1) {
      try { return await viaPage(url, token, method, body); }
      catch (e2) { throw new Error(`não consegui falar com ${url.replace(/\/api.*$/, "")} (${e1.message} / ${e2.message}). Confira o endereço e o token em ⚙; 401 = token errado.`); }
    }
  };

  async function cfg(force) {
    const s = await chrome.storage.sync.get(["site", "token"]);
    let { site, token } = s;
    if (force || !site) site = prompt("Endereço do site (sem barra no fim):", site || "https://pneupromeucarro.com.br") || site;
    if (force || !token) token = prompt("ADMIN_TOKEN do site (fica salvo só neste navegador):", token || "") || token;
    if (site) { site = site.trim().replace(/\/+$/, ""); if (!/^https?:\/\//i.test(site)) site = "https://" + site; site = site.replace(/^(https?:\/\/[^/]+).*$/i, "$1"); }
    if (token) token = token.trim();
    await chrome.storage.sync.set({ site, token });
    return { site, token };
  }
  box.querySelector("#pmc-cfg").onclick = () => cfg(true);
  box.querySelector("#pmc-test").onclick = async () => {
    const { site: siteUrl, token } = await cfg(false);
    const out = [];
    const t = async (label, fn) => { try { const r = await fn(); out.push(`${label}: ok${r ? " " + r : ""}`); } catch (e) { out.push(`${label}: FALHOU (${e.message})`); } say(out.join(" · ")); };
    await t("1 página→site público", async () => { const r = await fetch(`${siteUrl}/api/health`); return `HTTP ${r.status}`; });
    await t("2 extensão→site público", async () => { const r = await viaBg(`${siteUrl}/api/health`, "", "GET"); return r && r.ok ? "" : JSON.stringify(r); });
    await t("3 extensão→site com token", async () => { const r = await viaBg(`${siteUrl}/api/admin/next-batch?n=1`, token, "GET"); return `${r.remaining} na fila`; });
    await t("4 ML gerador", async () => { const r = await fetch("/affiliate-program/api/v2/affiliates/createLink", { method: "POST", credentials: "include", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ urls: [], tag: "x" }) }); return `HTTP ${r.status}`; });
  };

  run.onclick = async () => {
    const { site: siteUrl, token } = await cfg(false);
    if (!siteUrl || !token) return say("Configure o endereço e o token (⚙).");
    run.disabled = true; run.textContent = "Gerando…"; say(`Conectando a ${siteUrl}…`);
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
