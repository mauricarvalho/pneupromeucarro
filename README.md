# pneupromeucarro — "qual pneu serve no meu carro, e onde está mais barato"

Agregador vertical de pneus por veículo, monetizado por afiliação. MVP solo: núcleo determinístico
(parser de medida, base carro→medida, ranking por perfil), adaptadores de loja plugáveis e o LLM
apenas na camada de explicação/resumo de reviews.

## Estado atual (03/11/2026)
- `src/core/tireSize.js` — parser tolerante de medidas ("205/55R16 91V", "205 55 16", "P205/55R16 XL"), diâmetro, tolerância ±3%, slugs SEO. Testado.
- `src/core/vehicles.js` + `data/vehicles.csv` — 188 versões de 100+ modelos com medida original e nível de confiança. **Semente: conferir linha a linha no manual antes do go-live** (ver `confianca`).
- `src/core/ranking.js` — ranking determinístico por perfil (`economia`, `chuva`, `estrada`, `cidade`) usando preço unitário com frete rateado, etiqueta Inmetro (A–G), ruído e reviews com encolhimento bayesiano. Sempre devolve `reasons[]` para o LLM explicar.
- `src/adapters/` — `DatafeedAdapter` (Awin/Lomadee/Rakuten CSV), `MercadoLivreAdapter` (busca pública + links de afiliado por SKU), `AmazonAdapter` (cliente injetável para a Creators API). Todos filtram medida divergente e pneus de moto.
- `src/cli.js` — demo offline: `node src/cli.js --marca Chevrolet --modelo Onix --ano 2022 --perfil chuva`.
- `test/` — 14 testes (`npm test`).
- `docs/afiliados.md` — redes, comissões e regras por loja.

Nada aqui chamou API externa ainda (ambiente sem rede): os adaptadores foram testados com fixtures.

## Arquitetura alvo (4 semanas, ~6h/semana)
```
cron diário ──► ingest feeds (Awin/Lomadee/Rakuten) ──► SQLite (offers por medida)
               ingest ML (busca por medida) ─────────┘
               Inmetro PBE (tabela) ─────────────────► labels por marca/modelo/medida
Next.js (SSG) ──► /pneu/205-55-r16          (página por medida, SEO cauda longa)
                  /carro/chevrolet/onix/2022 (página por veículo → medidas → ofertas)
                  /alerta (e-mail/Telegram quando o preço cair)   ← assinatura opcional
LLM (batch) ──► resumo de reviews por modelo de pneu + texto do veredito por perfil
```

## Próximos passos, em ordem
1. **Dados** — conferir `vehicles.csv` (começar pelas 40 linhas `baixa`); baixar a tabela Inmetro PBE de pneus e criar `data/labels.csv` (marca, linha, medida, energia, molhado, dB).
2. **Afiliação** — cadastrar na Awin (Casas Bahia) e Lomadee (PneuStore); baixar o primeiro datafeed e rodar `DatafeedAdapter.ingest`.
3. **Páginas** — gerar estaticamente as ~300 medidas mais comuns + páginas por veículo; title/description a partir dos dados; FAQ gerada por LLM com revisão.
4. **Validação de demanda** — Search Console + R$ 300 em Google Ads só em páginas de medida (não de loja, para não violar regra do ML).
5. **Alerta de preço** — assinatura R$ 9/mês; é o que segura o usuário entre uma troca de pneu e outra.

## Avisos
- Medida alternativa ≠ homologada. Só exibir alternativas quando houver fonte do fabricante; `isWithinTolerance` sinaliza, não autoriza.
- Placa: não armazenar vinculada ao usuário; resolver modelo e descartar (LGPD).
- Comissões e APIs mudam; os adaptadores isolam isso.
