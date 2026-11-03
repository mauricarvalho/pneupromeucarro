# Pneu pro Meu Carro — site público

Next.js 15 (App Router), 100% estático: 864 páginas geradas no build a partir de `data/vehicles.csv`
(home, 50 páginas de medida, ~800 páginas carro/ano, institucionais, sitemap e robots).

## Rodar local
```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # gera as páginas; precisa passar sem erro antes de publicar
```

## Publicar (uma vez)
1. **GitHub**: crie o repositório `pneupromeucarro` (privado) e suba a pasta inteira do projeto (a raiz que contém `site/`, `src/`, `data/`).
2. **Vercel**: Add New → Project → importe o repositório. Em *Root Directory* escolha `site`. Framework: Next.js (detecta sozinho). Deploy.
3. **Domínio**: no projeto da Vercel → Settings → Domains → adicione `pneupromeucarro.com.br` e `www.pneupromeucarro.com.br`. A Vercel mostra os registros DNS.
4. **Registro.br**: no painel do domínio, em DNS, crie os registros que a Vercel indicou (normalmente um `A` para o apex apontando ao IP da Vercel e um `CNAME` do `www` para `cname.vercel-dns.com`). Propaga em minutos a algumas horas.
5. **Search Console**: adicione a propriedade do domínio e envie `https://pneupromeucarro.com.br/sitemap.xml`.

Depois disso, todo `git push` na branch principal republica o site.

## Onde cada coisa mora
- `data/vehicles.csv` — base carro → medida (editar aqui; o build regenera tudo).
- `src/lib/vehicles.ts`, `src/lib/tireSize.ts` — leitura da base e parser de medida.
- `src/app/pneu/[medida]` — página por medida. `src/app/carro/[marca]/[modelo]/[ano]` — página por veículo.
- `src/components/VehiclePicker.tsx` — seletor marca/modelo/ano (client).
- `src/app/layout.tsx` — `SITE` (nome, URL, descrição) e cabeçalho/rodapé.

## Próximas fases (não estão neste pacote)
- Ingestão de datafeeds (Lomadee/PneuStore, Awin/Carrefour) e busca ML → Postgres (Neon) via GitHub Actions.
- Blocos "em breve" viram listas de ofertas com etiqueta Inmetro e custo por km.
- Alerta de preço e assinatura.
