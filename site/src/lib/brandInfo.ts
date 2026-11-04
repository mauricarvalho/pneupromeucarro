// Fatos estáveis por marca (origem, grupo, posicionamento). Usados no texto "Pneu X é bom?" e no FAQ.
export const BRAND_INFO: Record<string, { country: string; group?: string; since?: number; note: string }> = {
  PIRELLI: { country: "Itália", group: "Pirelli (controle ChemChina)", since: 1872, note: "fábricas no Brasil (Campinas, Gravataí, Feira de Santana); fornecedora original de várias montadoras" },
  GOODYEAR: { country: "Estados Unidos", since: 1898, note: "fábrica em Americana (SP); linhas Assurance e EfficientGrip muito usadas como original de fábrica" },
  BRIDGESTONE: { country: "Japão", since: 1931, note: "fábricas em Santo André e Camaçari; dona da Firestone" },
  FIRESTONE: { country: "Estados Unidos", group: "Bridgestone", since: 1900, note: "linha de entrada do grupo Bridgestone, produzida no Brasil" },
  MICHELIN: { country: "França", since: 1889, note: "fábricas no Rio de Janeiro e Resende; referência em durabilidade (Primacy, Pilot)" },
  CONTINENTAL: { country: "Alemanha", since: 1871, note: "fábrica em Camaçari (BA); dona da Barum e General Tire" },
  DUNLOP: { country: "Reino Unido", group: "Sumitomo Rubber", note: "fábrica em Fazenda Rio Grande (PR)" },
  HANKOOK: { country: "Coreia do Sul", since: 1941, note: "entre as 7 maiores do mundo; fornece original para Hyundai, VW e BMW" },
  YOKOHAMA: { country: "Japão", since: 1917, note: "forte em pneus de SUV e picape (Geolandar)" },
  KUMHO: { country: "Coreia do Sul", group: "Doublestar", note: "original de fábrica em Hyundai e Kia" },
  TOYO: { country: "Japão", note: "importado; forte em picapes e esportivos" },
  FALKEN: { country: "Japão", group: "Sumitomo Rubber", note: "marca de valor do grupo Dunlop no Japão" },
  BFGOODRICH: { country: "Estados Unidos", group: "Michelin", note: "referência em off-road (All-Terrain KO2)" },
  GENERAL: { country: "Estados Unidos", group: "Continental", note: "marca de valor do grupo Continental" },
  COOPER: { country: "Estados Unidos", group: "Goodyear", note: "adquirida pela Goodyear em 2021" },
  NEXEN: { country: "Coreia do Sul", note: "original de fábrica em Hyundai, Kia e Fiat na Europa" },
  MAXXIS: { country: "Taiwan", group: "Cheng Shin Rubber", note: "uma das 10 maiores do mundo; forte em moto e off-road" },
  WESTLAKE: { country: "China", group: "Zhongce Rubber (ZC Rubber)", note: "maior fabricante chinesa; Westlake é a marca de entrada mais vendida no Brasil" },
  GOODRIDE: { country: "China", group: "Zhongce Rubber (ZC Rubber)", note: "mesma fábrica da Westlake" },
  LINGLONG: { country: "China", since: 1975, note: "fábrica na Sérvia e Tailândia; original em alguns modelos VW e GM na China" },
  TRIANGLE: { country: "China", note: "entre as maiores da China; linha TE301/TR292 comum no Brasil" },
  SAILUN: { country: "China", note: "fábricas no Vietnã e Camboja; dona das marcas Rovelo e Blacklion" },
  GITI: { country: "Singapura", note: "produção na China e Indonésia; original em VW e Chevrolet na Ásia" },
  KENDA: { country: "Taiwan", note: "forte em moto, bike e carro de entrada" },
  NANKANG: { country: "Taiwan", note: "importado; linha esportiva (NS-2R) conhecida em track day" },
  LANDSAIL: { country: "China", group: "Sentury Tire", note: "mesma fábrica da Delinte" },
  DELINTE: { country: "China", group: "Sentury Tire", note: "fábrica na Tailândia; marca de entrada muito presente no Mercado Livre" },
  DOUBLESTAR: { country: "China", note: "controladora da Kumho" },
  XBRI: { country: "China (marca brasileira)", group: "Sunset Tires Corporation (capital brasileiro)", note: "produzida em fábricas terceiras na China, Vietnã, Tailândia e Camboja; fábrica própria em Ponta Grossa (PR) prevista para 2026–2027" },
  ITARO: { country: "China (marca brasileira)", group: "PneuStore / CantuStore", note: "marca própria da PneuStore, produzida na Ásia (China, Tailândia); vendida com exclusividade pela loja" },
  SPEEDMAX: { country: "Vietnã (marca brasileira)", group: "CantuStore", note: "marca própria do grupo CantuStore, fabricada pela Danang Rubber (Vietnã)" }, SUNSET: { country: "China (marca brasileira)", group: "Sunset Tires Corporation", note: "mesmo grupo da Xbri; produção na Ásia" },
  APLUS: { country: "China", note: "linha de entrada" }, SUNFULL: { country: "China", note: "linha de entrada" }, HIFLY: { country: "China", group: "Unicorn Tire", note: "linha de entrada" },
  ROADX: { country: "China", group: "Sailun", note: "marca do grupo Sailun" }, AUSTONE: { country: "China", group: "Shandong Wanda Boto", note: "linha de entrada" },
  BARUM: { country: "República Tcheca", group: "Continental", note: "marca de entrada do grupo Continental" }, SEIBERLING: { country: "Estados Unidos", group: "Bridgestone", note: "marca de entrada do grupo Bridgestone no Brasil" },
  FORMULA: { country: "Itália", group: "Pirelli", note: "marca de entrada da Pirelli" },
  PRINX: { country: "China", group: "Prinx Chengshan", note: "marca do grupo Chengshan, fábrica na Tailândia" }, CHENGSHAN: { country: "China", group: "Prinx Chengshan", note: "linha de entrada" },
  MAXZEZ: { country: "China", note: "linha de entrada" }, BRANSALES: { country: "China", note: "linha de entrada" }, ROVELO: { country: "China", group: "Sailun", note: "marca do grupo Sailun" },
  "GOLDEN CROWN": { country: "China", note: "linha de entrada" }, ROADKING: { country: "China", note: "linha de entrada" }, BLACKARROW: { country: "China", note: "linha de entrada" }, DURABLE: { country: "China", note: "linha de entrada" },
  SUNWIDE: { country: "China", note: "linha de entrada" }, IRONHEAD: { country: "China", note: "linha de entrada" }, "VENOM POWER": { country: "China", note: "linha de entrada" }, GALLANT: { country: "China", note: "linha de entrada" }, MILEKING: { country: "China", note: "linha de entrada" },
  "JK TYRE": { country: "Índia", since: 1974, note: "maior fabricante indiana; importado" }, LAUFENN: { country: "Coreia do Sul", group: "Hankook", note: "marca de entrada da Hankook" }, RADAR: { country: "Singapura", group: "Omni United", note: "linha de valor" },
  COMFORSER: { country: "China", note: "linha de entrada" }, APTANY: { country: "China", group: "Wanli", note: "linha de entrada" }, WANLI: { country: "China", note: "linha de entrada" }, HABILEAD: { country: "China", group: "Kapsen", note: "linha de entrada" }, KAPSEN: { country: "China", note: "linha de entrada" },
  HAIDA: { country: "China", note: "linha de entrada" }, BLACKLION: { country: "China", group: "Sailun", note: "marca do grupo Sailun" }, SPORTRAK: { country: "China", note: "linha de entrada" }, MASSIMO: { country: "China", note: "linha de entrada" }, OVATION: { country: "China", note: "linha de entrada" },
  AUTOGREEN: { country: "China", note: "linha de entrada" }, GOLDWAY: { country: "China", note: "linha de entrada" }, ROADMARCH: { country: "China", note: "linha de entrada" }, NEREUS: { country: "China", note: "linha de entrada" }, FARROAD: { country: "China", note: "linha de entrada" },
  WINDFORCE: { country: "China", note: "linha de entrada" }, ARIVO: { country: "China", note: "linha de entrada" }, TORQUE: { country: "China", note: "linha de entrada" }, KINFOREST: { country: "China", note: "linha de entrada" }, GREENMAX: { country: "China", group: "Linglong", note: "marca do grupo Linglong" },
  DURUN: { country: "China", note: "linha de entrada" }, CHAOYANG: { country: "China", group: "Zhongce Rubber (ZC Rubber)", note: "marca do grupo ZC Rubber" }, FORCELAND: { country: "China", note: "linha de entrada" }, ROADCRUZA: { country: "China", note: "linha de entrada" }, LANVIGATOR: { country: "China", note: "linha de entrada" },
  COMPASAL: { country: "China", note: "linha de entrada" }, DELMAX: { country: "China", note: "linha de entrada" }, MILEVER: { country: "China", note: "linha de entrada" }, JOYROAD: { country: "China", note: "linha de entrada" }, CACHLAND: { country: "China", note: "linha de entrada" },
};
/** Bandeira (emoji) por país de origem. "China (marca brasileira)" mostra as duas. */
const FLAG: Record<string, string> = { "Vietnã": "🇻🇳", "Itália": "🇮🇹", "Estados Unidos": "🇺🇸", "Japão": "🇯🇵", "França": "🇫🇷", "Alemanha": "🇩🇪", "Reino Unido": "🇬🇧", "Coreia do Sul": "🇰🇷", "Taiwan": "🇹🇼", "China": "🇨🇳", "Singapura": "🇸🇬", "Índia": "🇮🇳", "República Tcheca": "🇨🇿", "Brasil": "🇧🇷" };
export function brandFlag(brand: string): { flag: string; country: string } | null {
  const i = BRAND_INFO[brand.toUpperCase()]; if (!i) return null;
  const base = i.country.replace(/ \(.*\)$/, ""); const br = /brasileira/.test(i.country);
  return { flag: (FLAG[base] || "") + (br ? "🇧🇷" : ""), country: br ? `Marca brasileira, fabricada na ${base}` : `Origem: ${i.country}` };
}
export const brandInfo = (brand: string) => BRAND_INFO[brand.toUpperCase()] || null;
