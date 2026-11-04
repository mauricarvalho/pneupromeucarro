// Chamadas ao site saem daqui: o service worker tem host_permissions e não passa por CORS da página do ML.
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type !== "site") return;
  fetch(msg.url, { method: msg.method || "GET", headers: { Authorization: `Bearer ${msg.token}`, "content-type": "application/json" }, body: msg.body ? JSON.stringify(msg.body) : undefined })
    .then(async (r) => reply({ ok: r.ok, status: r.status, json: await r.json().catch(() => null) }))
    .catch((e) => reply({ ok: false, status: 0, error: `${String(e)}${e && e.cause ? " / " + String(e.cause) : ""}` }));
  return true; // resposta assíncrona
});
