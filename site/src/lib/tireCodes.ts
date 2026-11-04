// Tabelas normativas (ETRTO/ISO 4000-1): índice de carga → kg por pneu; símbolo de velocidade → km/h.
export const LOAD_INDEX: Record<number, number> = {};
const L = [45,46.2,47.5,48.7,50,51.5,53,54.5,56,58,60,61.5,63,65,67,69,71,73,75,77.5,80,82.5,85,87.5,90,92.5,95,97.5,100,103,106,109,112,115,118,121,125,128,132,136,140,145,150,155,160,165,170,175,180,185,190,195,200,206,212,218,224,230,236,243,250,257,265,272,280,290,300,307,315,325,335,345,355,365,375,387,400,412,425,437,450,462,475,487,500,515,530,545,560,580,600,615,630,650,670,690,710,730,750,775,800,825,850,875,900,925,950,975,1000,1030,1060,1090,1120,1150,1180,1215,1250,1285,1320,1360,1400,1450,1500,1550,1600,1650,1700,1750,1800,1850,1900,1950,2000,2060,2120,2180,2240,2300,2360,2430,2500,2575,2650,2725,2800,2900,3000,3075,3150,3250,3350,3450,3550,3650,3750,3875,4000];
L.forEach((kg, i) => { LOAD_INDEX[i] = kg; }); // índice 0 = 45 kg … 150 = 3.350 kg (padrão ETRTO)

export const SPEED_SYMBOL: Record<string, number> = { A1: 5, A2: 10, A3: 15, A4: 20, A5: 25, A6: 30, A7: 35, A8: 40, B: 50, C: 60, D: 65, E: 70, F: 80, G: 90, J: 100, K: 110, L: 120, M: 130, N: 140, P: 150, Q: 160, R: 170, S: 180, T: 190, U: 200, H: 210, V: 240, W: 270, Y: 300, ZR: 240 };

/** "88H" → { load: 88, kg: 560, speed: "H", kmh: 210 } */
export function parseService(s: string) {
  const m = /^(\d{2,3})\s*([A-Z]{1,2}\d?)$/i.exec(s.trim().toUpperCase().replace("(", "").replace(")", ""));
  if (!m) return null;
  const load = +m[1], speed = m[2];
  const kg = LOAD_INDEX[load], kmh = SPEED_SYMBOL[speed];
  if (kg == null || kmh == null) return null;
  return { load, kg, speed, kmh };
}

/** Código DOT: os 4 últimos dígitos são semana (2) + ano (2), desde 2000. Antes de 2000 eram 3 dígitos. */
export function parseDot(code: string) {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m4 = /(\d{4})$/.exec(clean);
  if (!m4) return null;
  const week = +m4[1].slice(0, 2), yy = +m4[1].slice(2);
  if (week < 1 || week > 53) return null;
  const year = 2000 + yy;
  const now = new Date();
  if (year > now.getFullYear() + 1) return null;
  // semana ISO aproximada → data (segunda-feira da semana)
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 864e5 + (week - 1) * 7 * 864e5);
  const ageYears = (now.getTime() - monday.getTime()) / (365.25 * 864e5);
  return { week, year, date: monday, ageYears };
}
