# Programas de afiliado para pneus — levantamento 03/11/2026

Status verificado por busca pública; confirmar no painel de cada rede antes de contar com a comissão.

| Loja | Rede | Comissão | Cookie | Observações |
|---|---|---|---|---|
| PneuStore | Lomadee (ativa); FlexOffers (encerrada) | até 3% CPA | 30 dias | Transação só valida com uso do cupom `PNEUSTORE`; SEM (ads em buscador) limitado; SEO permitido; cashback não. Maior loja especializada do país. |
| Casas Bahia | Awin (merchant 17629) | 3% todas as categorias | — | Programa oficial via Awin; aceita CPF e CNPJ. |
| Magazine Luiza | Parceiro Magalu (próprio) | automotivo ~2,5% (histórico) | — | Confirmar tabela atual no portal Parceiro Magalu. |
| Connect Parts | Rakuten Advertising | não publicado | — | Maior loja de acessórios/peças online; tem pneus. |
| Carrefour | FlexOffers / outras | não publicado | — | Verificar se o programa BR continua ativo. |
| Mercado Livre | Mercado Afiliados (próprio) | Automotivo 2–6% (tabela varia por campanha) | — | Proíbe anúncio de link em buscadores; link gerado no painel (sem API pública de link). Cadastro aberto a CPF. |
| Amazon BR | Associados (próprio) | Automotivo: ver tabela oficial | 24h | PA-API descontinuada em 15/05/2026 → migrar para Creators API. Link = URL + `tag=`. |
| Shopee | Shopee Afiliados (próprio) | por categoria, sobe com nível | 7 dias | Open API GraphQL (HMAC) após aprovação manual (5–15 dias). Ticket médio baixo para pneus. |
| Loja do Mecânico | programa próprio (G-Points) | pontos convertíveis | — | Nicho de ferramentas/autopeças; vale testar. |

## Ordem recomendada de integração
1. **Awin (Casas Bahia)** — datafeed CSV diário, link pronto na coluna `aw_deep_link`, 3% sem cupom. É o adaptador `DatafeedAdapter`.
2. **Lomadee (PneuStore)** — maior catálogo de pneus; exige cupom na finalização → mostrar o cupom ao lado do botão.
3. **Mercado Livre** — maior volume; gerar links no painel para os ~200 SKUs mais buscados e guardar em `data/affiliate_links.json`.
4. **Amazon** — só após ter vendas (a conta é encerrada sem vendas em 180 dias).
5. **Rakuten (Connect Parts)** e **Parceiro Magalu** — segunda onda.

## Regras que derrubam a conta
- Não comprar pelo próprio link; não repetir IP/dispositivo em compras.
- ML: nenhum link de afiliado em anúncio de busca (Google/Bing).
- Divulgar cupom da PneuStore só onde a Lomadee permite.
- Emitir NFS-e sobre comissões (PJ) — Shopee passou a exigir uma nota por marca na comissão extra (ago/2026).
