"use client";
import { useState } from "react";

type P = { id: string; size: string; title: string; permalink: string; price: number; quantity: number };

/** Geração de links em 3 passos. A extensão faz tudo com um clique dentro do gerador do ML; o script de console é o plano B. */
export default function AdminPanel({ token, pending, site }: { token: string; pending: P[]; site: string }) {
  const [copied, setCopied] = useState("");
  const script = `(async()=>{const S=${JSON.stringify(site)},T=${JSON.stringify(token)};const tag=(document.querySelector("select,input[name=tag]")||{}).value||"cama8244823";let ok=0,rej=0,lotes=0;for(;;){const b=await fetch(S+"/api/admin/next-batch?n=30",{headers:{Authorization:"Bearer "+T}}).then(r=>r.json());if(!b.items||!b.items.length)break;console.log("lote",lotes+1,"restam",b.remaining);const r=await fetch("/affiliate-program/api/v2/affiliates/createLink",{method:"POST",credentials:"include",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify({urls:b.items.map(i=>i.url),tag})}).then(r=>r.json());const g=await fetch(S+"/api/admin/import",{method:"POST",headers:{Authorization:"Bearer "+T,"content-type":"application/json"},body:JSON.stringify({result:r,batchIds:b.items.map(i=>i.id)})}).then(r=>r.json());ok+=g.imported||0;rej+=g.rejected||0;lotes++;console.log(g);if(g.parsed===0||lotes>=80)break;await new Promise(x=>setTimeout(x,4000+Math.random()*2500));}alert("Pronto: "+lotes+" lotes, "+ok+" links gravados, "+rej+" fora do programa.");})();`;
  const copy = async (what: string, text: string) => { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(""), 1500); };
  const bySize = new Map<string, number>();
  for (const p of pending) bySize.set(p.size, (bySize.get(p.size) || 0) + 1);

  return (
    <div className="adm-ops">
      <details className="fold"><summary>Guia visual (4 passos)</summary><a href="/extensao-guia.png" target="_blank" rel="noopener"><img src="/extensao-guia.png" alt="Guia em 4 passos: baixar a extensão, carregar no Chrome, clicar no botão laranja no gerador do Mercado Afiliados, regenerar páginas no admin" style={{ width: "100%", borderRadius: 8, border: "1px solid var(--line)" }} /></a></details>
      <section className="adm-sec">
        <h2>1. Instale a extensão (uma vez)</h2>
        <ol className="plain">
          <li><a href="/pneupromeucarro-extensao.zip" download>Baixe a extensão</a> e descompacte numa pasta que você não vá apagar.</li>
          <li>No Chrome, abra <code>chrome://extensions</code>, ligue <b>Modo do desenvolvedor</b> (canto superior direito) e clique em <b>Carregar sem compactação</b> → escolha a pasta.</li>
          <li>No primeiro uso ela pede o endereço do site e o token: <button type="button" className="lnk" onClick={() => copy("token", token)}>{copied === "token" ? "token copiado" : "copiar token"}</button>.</li>
        </ol>
      </section>

      <section className="adm-sec">
        <h2>2. Gere os links</h2>
        <p className="muted">Abra o gerador do Mercado Afiliados logado. Um botão laranja <b>Gerar links da fila</b> aparece no canto da página; clique e acompanhe o progresso ali. {pending.length} anúncios na fila agora, em {bySize.size} medidas — leva uns {Math.max(1, Math.ceil(pending.length / 30 * 7 / 60))} min.</p>
        <div><a className="go" href="https://www.mercadolivre.com.br/afiliados/linkbuilder" target="_blank" rel="noopener">Abrir o gerador do Mercado Afiliados</a></div>
      </section>

      <section className="adm-sec">
        <h2>3. Publique</h2>
        <p className="muted">Quando a extensão disser "Pronto", vá em <a href="/admin/operacoes">Atualizar dados</a> → <b>Regenerar páginas</b>. Os anúncios fora do programa são apagados no próximo crawl e não voltam.</p>
      </section>

      <details className="fold">
        <summary>Sem extensão: script no console (plano B)</summary>
        <ol className="plain">
          <li><button type="button" className="lnk" onClick={() => copy("script", script)}>{copied === "script" ? "script copiado" : "copiar script"}</button></li>
          <li>Na aba do gerador do ML: F12 → aba <b>Console</b> → cole → Enter. Se o Chrome pedir, digite <code>allow pasting</code> antes.</li>
          <li>Ele roda os lotes sozinho e avisa no fim.</li>
        </ol>
      </details>

      <details className="fold">
        <summary>Fila atual ({pending.length})</summary>
        <div className="tablewrap"><table><thead><tr><th>Medida</th><th>Na fila</th></tr></thead><tbody>{[...bySize.entries()].map(([s, n]) => <tr key={s}><td>{s}</td><td>{n}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}
