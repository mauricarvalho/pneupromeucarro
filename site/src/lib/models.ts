import { BY_BRAND } from "./brandDict";
// Dicionário de modelos por marca. Cada entrada: nome canônico + apelidos como aparecem nos títulos (maiúsculas, sem acento).
// Casa o apelido mais longo primeiro. Quem não casa recebe um nome limpo do título e `known: false` (fila para cadastro no admin).
const M: Record<string, [string, ...string[]][]> = {
  PIRELLI: [["Cinturato P1", "CINTURATO P1", "P1 CINTURATO", "P1 VERDE", "P1"], ["Cinturato P7", "CINTURATO P7", "P7 CINTURATO", "P7"], ["P400 Evo", "P400 EVO", "P400"], ["Formula Evo", "FORMULA EVO"], ["Formula Energy", "FORMULA ENERGY"], ["Formula Spider", "FORMULA SPIDER"], ["Powergy", "POWERGY"], ["Scorpion ATR", "SCORPION ATR"], ["Scorpion Verde", "SCORPION VERDE"], ["Scorpion HT", "SCORPION HT"], ["Scorpion All Terrain Plus", "SCORPION ALL TERRAIN", "SCORPION AT+"], ["Scorpion STR", "SCORPION STR"], ["Scorpion", "SCORPION"], ["P Zero", "P ZERO", "PZERO"], ["Chrono", "CHRONO"]],
  GOODYEAR: [["Kelly Edge Touring", "KELLY EDGE TOURING", "EDGE TOURING"], ["Kelly Edge Sport", "KELLY EDGE SPORT", "EDGE SPORT"], ["Kelly Edge", "KELLY EDGE", "KELLY"], ["Direction 2 Touring", "DIRECTION 2 TOURING", "DIRECTION2 TOURING", "DIRECTION 2"], ["Direction Touring", "DIRECTION TOURING"], ["Direction Sport", "DIRECTION SPORT"], ["EfficientGrip Performance 2", "EFFICIENTGRIP PERFORMANCE 2", "EFFICIENT GRIP PERFORMANCE 2"], ["EfficientGrip Performance", "EFFICIENTGRIP PERFORMANCE", "EFFICIENT GRIP PERFORMANCE", "EFFICIENTGRIP"], ["Assurance MaxLife", "ASSURANCE MAXLIFE", "MAXLIFE"], ["Assurance", "ASSURANCE"], ["Eagle Sport", "EAGLE SPORT"], ["Eagle F1 Asymmetric", "EAGLE F1 ASYMMETRIC", "EAGLE F1"], ["Wrangler AT Adventure", "WRANGLER AT ADVENTURE", "AT ADVENTURE"], ["Wrangler Armortrac", "WRANGLER ARMORTRAC", "ARMORTRAC"], ["Wrangler Workhorse", "WRANGLER WORKHORSE", "WORKHORSE"], ["Wrangler Territory", "WRANGLER TERRITORY"], ["Wrangler", "WRANGLER"]],
  BRIDGESTONE: [["Ecopia EP150", "ECOPIA EP150", "EP150"], ["Ecopia EP422", "ECOPIA EP422", "EP422"], ["Ecopia", "ECOPIA"], ["Turanza T005", "TURANZA T005", "T005"], ["Turanza ER300", "TURANZA ER300", "ER300"], ["Turanza T001", "TURANZA T001"], ["Turanza", "TURANZA"], ["Dueler H/T 684", "DUELER H/T 684", "DUELER HT 684", "HT684", "D684"], ["Dueler H/T 840", "DUELER H/T 840", "DUELER HT 840", "HT840", "D840"], ["Dueler A/T Revo 3", "DUELER A/T REVO 3", "DUELER AT REVO 3", "REVO 3", "REVO3"], ["Dueler H/P Sport", "DUELER H/P SPORT", "DUELER HP SPORT"], ["Dueler H/L Alenza", "ALENZA"], ["Dueler", "DUELER"], ["Potenza RE760", "POTENZA RE760", "RE760"], ["Potenza S007", "POTENZA S007", "S007"], ["Potenza", "POTENZA"], ["B250", "B250"], ["B390", "B390"]],
  FIRESTONE: [["F-600", "F-600", "F600"], ["F-700", "F-700", "F700"], ["F-590", "F-590", "F590"], ["Firehawk 900", "FIREHAWK 900"], ["Firehawk", "FIREHAWK"], ["Destination A/T", "DESTINATION A/T", "DESTINATION AT"], ["Destination LE2", "DESTINATION LE2", "DESTINATION LE 2"], ["Destination H/T", "DESTINATION H/T", "DESTINATION HT"], ["Destination", "DESTINATION"], ["Roadhawk", "ROADHAWK"]],
  CONTINENTAL: [["PowerContact 2", "POWERCONTACT 2", "POWERCONTACT2", "POWER CONTACT 2", "CONTIPOWERCONTACT 2"], ["ContiPowerContact", "CONTIPOWERCONTACT", "POWERCONTACT", "POWER CONTACT"], ["EcoContact 6", "ECOCONTACT 6", "ECO CONTACT 6", "CONTIECOCONTACT"], ["PremiumContact 6", "PREMIUMCONTACT 6", "PREMIUM CONTACT 6", "CONTIPREMIUMCONTACT 6"], ["PremiumContact 5", "PREMIUMCONTACT 5", "PREMIUM CONTACT 5", "CONTIPREMIUMCONTACT 5"], ["PremiumContact", "PREMIUMCONTACT", "PREMIUM CONTACT", "CONTIPREMIUMCONTACT"], ["UltraContact", "ULTRACONTACT", "ULTRA CONTACT"], ["CrossContact LX2", "CROSSCONTACT LX2", "CROSS CONTACT LX2", "CONTICROSSCONTACT LX2", "LX2"], ["CrossContact ATR", "CROSSCONTACT ATR", "CONTICROSSCONTACT ATR", "ATR"], ["CrossContact LX", "CONTICROSSCONTACT LX", "CROSSCONTACT LX"], ["CrossContact", "CROSSCONTACT", "CONTICROSSCONTACT"], ["SportContact 7", "SPORTCONTACT 7", "CONTISPORTCONTACT 7"], ["SportContact 6", "SPORTCONTACT 6", "CONTISPORTCONTACT 6"], ["SportContact", "SPORTCONTACT", "CONTISPORTCONTACT"], ["VanContact", "VANCONTACT", "CONTIVANCONTACT"]],
  MICHELIN: [["Primacy 4+", "PRIMACY 4+", "PRIMACY 4 PLUS"], ["Primacy 4", "PRIMACY 4"], ["Primacy 3", "PRIMACY 3"], ["Primacy", "PRIMACY"], ["Energy XM2+", "ENERGY XM2+", "XM2+", "XM2 PLUS"], ["Energy XM2", "ENERGY XM2", "XM2"], ["Pilot Sport 5", "PILOT SPORT 5"], ["Pilot Sport 4 SUV", "PILOT SPORT 4 SUV"], ["Pilot Sport 4", "PILOT SPORT 4"], ["Pilot Sport", "PILOT SPORT"], ["LTX Force", "LTX FORCE"], ["LTX Trail", "LTX TRAIL"], ["LTX", "LTX"], ["Agilis", "AGILIS"], ["Latitude Tour HP", "LATITUDE TOUR"], ["Latitude", "LATITUDE"]],
  DUNLOP: [["SP Touring R1", "SP TOURING R1", "TOURING R1"], ["SP Touring T1", "SP TOURING T1", "TOURING T1"], ["SP Touring", "SP TOURING"], ["Direzza DZ102", "DIREZZA DZ102", "DZ102"], ["Sport LM705", "SPORT LM705", "LM705"], ["Sport LM704", "SPORT LM704", "LM704"], ["Grandtrek AT3", "GRANDTREK AT3", "AT3"], ["Grandtrek PT3", "GRANDTREK PT3", "PT3"], ["Grandtrek", "GRANDTREK"], ["Sport Maxx", "SPORT MAXX", "SPORTMAXX"], ["Enasave", "ENASAVE"]],
  HANKOOK: [["Kinergy Eco2 K435", "KINERGY ECO2", "KINERGY ECO 2", "K435"], ["Kinergy EX H308", "KINERGY EX", "H308"], ["Kinergy", "KINERGY"], ["Optimo H426", "OPTIMO H426", "H426"], ["Optimo", "OPTIMO"], ["Ventus Prime 3 K125", "VENTUS PRIME 3", "VENTUS PRIME3", "K125"], ["Ventus V2 Concept2 H457", "VENTUS V2", "H457"], ["Ventus S1 Evo3", "VENTUS S1 EVO3", "VENTUS S1 EVO 3", "S1 EVO3"], ["Ventus", "VENTUS"], ["Dynapro HP2", "DYNAPRO HP2", "HP2"], ["Dynapro AT2", "DYNAPRO AT2", "DYNAPRO ATM", "AT2"], ["Dynapro MT2", "DYNAPRO MT2"], ["Dynapro", "DYNAPRO"]],
  LAUFENN: [["G Fit EQ+ LK41", "G FIT EQ+", "G FIT EQ", "LK41"], ["G Fit AS LH41", "G FIT AS", "LH41"], ["S Fit EQ LK01", "S FIT EQ", "LK01"], ["X Fit HT LD01", "X FIT HT", "LD01"], ["X Fit AT LC01", "X FIT AT", "LC01"], ["G Fit", "G FIT"], ["S Fit", "S FIT"], ["X Fit", "X FIT"]],
  YOKOHAMA: [["BluEarth ES32", "BLUEARTH ES32", "ES32"], ["BluEarth-GT AE51", "BLUEARTH-GT", "BLUEARTH GT", "AE51"], ["BluEarth AE01", "BLUEARTH AE01", "AE01"], ["BluEarth", "BLUEARTH", "BLUE EARTH"], ["Geolandar A/T G015", "GEOLANDAR A/T G015", "GEOLANDAR AT G015", "G015"], ["Geolandar H/T G056", "GEOLANDAR H/T G056", "GEOLANDAR HT G056", "G056"], ["Geolandar X-AT", "GEOLANDAR X-AT"], ["Geolandar", "GEOLANDAR"], ["Advan Fleva V701", "ADVAN FLEVA", "V701"], ["Advan Sport V105", "ADVAN SPORT", "V105"], ["Advan", "ADVAN"]],
  KUMHO: [["Ecsta HS51", "ECSTA HS51", "HS51"], ["Ecsta HS52", "ECSTA HS52", "HS52"], ["Ecsta PS71", "ECSTA PS71", "PS71"], ["Ecsta PS31", "ECSTA PS31", "PS31"], ["Ecsta", "ECSTA"], ["Solus KH17", "SOLUS KH17", "KH17"], ["Solus TA31", "SOLUS TA31", "TA31"], ["Solus HA31", "SOLUS HA31", "HA31"], ["Solus", "SOLUS"], ["Road Venture AT61", "ROAD VENTURE AT61", "AT61"], ["Road Venture AT52", "ROAD VENTURE AT52", "AT52"], ["Road Venture AT51", "ROAD VENTURE AT51", "AT51"], ["Road Venture MT51", "ROAD VENTURE MT51", "MT51"], ["Road Venture", "ROAD VENTURE", "ROADVENTURE"], ["Crugen HP71", "CRUGEN HP71", "HP71"], ["Crugen HP91", "CRUGEN HP91", "HP91"], ["Crugen", "CRUGEN"], ["Ecowing ES01", "ECOWING ES01", "ES01"], ["Ecowing", "ECOWING"], ["Sense KR26", "SENSE KR26", "KR26"]],
  TOYO: [["Proxes CF2", "PROXES CF2", "CF2"], ["Proxes Sport", "PROXES SPORT"], ["Proxes R1R", "PROXES R1R"], ["Proxes", "PROXES"], ["Open Country A/T III", "OPEN COUNTRY A/T III", "OPEN COUNTRY AT3", "OPEN COUNTRY A/T 3", "AT III"], ["Open Country H/T", "OPEN COUNTRY H/T", "OPEN COUNTRY HT"], ["Open Country", "OPEN COUNTRY"], ["Nano Energy 3", "NANO ENERGY 3", "NANOENERGY 3"], ["Nano Energy", "NANO ENERGY", "NANOENERGY"]],
  FALKEN: [["Sincera SN832", "SINCERA SN832", "SN832"], ["Sincera", "SINCERA"], ["Ziex ZE914", "ZIEX ZE914", "ZE914"], ["Ziex", "ZIEX"], ["Azenis FK510", "AZENIS FK510", "FK510"], ["Azenis", "AZENIS"], ["Wildpeak A/T3W", "WILDPEAK A/T3W", "WILDPEAK AT3W", "AT3W"], ["Wildpeak H/T", "WILDPEAK H/T", "WILDPEAK HT"], ["Wildpeak", "WILDPEAK"]],
  NEXEN: [["N'Priz AH8", "NPRIZ AH8", "N'PRIZ AH8", "N PRIZ AH8", "AH8"], ["N'Priz RH7", "NPRIZ RH7", "N'PRIZ RH7", "RH7"], ["N'Priz GX", "NPRIZ GX", "N'PRIZ GX"], ["N'Priz CX", "NPRIZ CX", "N'PRIZ CX"], ["N'Priz", "NPRIZ", "N'PRIZ", "N PRIZ"], ["N'Fera SU4", "NFERA SU4", "N'FERA SU4", "SU4"], ["N'Fera SU1", "NFERA SU1", "N'FERA SU1", "SU1"], ["N'Fera Primus V", "NFERA PRIMUS", "N'FERA PRIMUS", "PRIMUS V"], ["N'Fera RU5", "NFERA RU5", "N'FERA RU5", "RU5"], ["N'Fera", "NFERA", "N'FERA", "N FERA"], ["N'Blue HD Plus", "NBLUE HD PLUS", "N'BLUE HD PLUS", "NBLUE HD", "N'BLUE HD"], ["N'Blue", "NBLUE", "N'BLUE"], ["Roadian HTX", "ROADIAN HTX", "HTX"], ["Roadian GTX", "ROADIAN GTX", "GTX"], ["Roadian AT", "ROADIAN AT", "ROADIAN A/T"], ["Roadian", "ROADIAN"], ["Winguard", "WINGUARD"]],
  ROADSTONE: [["Eurovis HP02", "EUROVIS HP02", "HP02"], ["Eurovis Sport 04", "EUROVIS SPORT 04"], ["Eurovis", "EUROVIS"], ["N'Blue HD Plus", "NBLUE HD", "N'BLUE HD"], ["Roadian HTX", "ROADIAN HTX"], ["Roadian", "ROADIAN"]],
  MAXXIS: [["MA-P3", "MA-P3", "MAP3", "MA P3"], ["MA-Z4S Victra", "MA-Z4S", "VICTRA"], ["HP-M3", "HP-M3", "HPM3"], ["MA-656", "MA-656", "MA656"], ["Premitra HP5", "PREMITRA HP5", "HP5"], ["Bravo AT-771", "AT-771", "AT771", "BRAVO AT"], ["Bravo HT-770", "HT-770", "HT770"], ["Bravo", "BRAVO"]],
  GENERAL: [["Altimax RT43", "ALTIMAX RT43", "RT43"], ["Altimax One S", "ALTIMAX ONE S"], ["Altimax One", "ALTIMAX ONE"], ["Altimax", "ALTIMAX"], ["Grabber AT3", "GRABBER AT3", "GRABBER A/T3"], ["Grabber HTS60", "GRABBER HTS60", "HTS60"], ["Grabber", "GRABBER"]],
  BFGOODRICH: [["All-Terrain T/A KO3", "KO3"], ["All-Terrain T/A KO2", "ALL-TERRAIN T/A KO2", "ALL TERRAIN KO2", "KO2"], ["Mud-Terrain T/A KM3", "MUD-TERRAIN", "MUD TERRAIN", "KM3", "KM2"], ["Trail-Terrain T/A", "TRAIL-TERRAIN", "TRAIL TERRAIN", "TRAIL-TERRAN"], ["Urban Terrain T/A", "URBAN TERRAIN", "URBAN-TERRAIN"], ["All-Terrain T/A", "ALL-TERRAIN", "ALL TERRAIN", "ALL-TERRAN"], ["Advantage T/A", "ADVANTAGE T/A", "ADVANTAGE"], ["Long Trail T/A", "LONG TRAIL"], ["g-Force", "G-FORCE", "GFORCE"], ["Radial T/A", "RADIAL T/A"]],
  COOPER: [["Discoverer AT3", "DISCOVERER AT3", "DISCOVERER A/T3"], ["Discoverer STT Pro", "DISCOVERER STT"], ["Discoverer", "DISCOVERER"], ["Zeon RS3-G1", "ZEON RS3"], ["Zeon", "ZEON"], ["CS5", "CS5"]],
  WESTLAKE: [["SA-37", "SA-37", "SA37"], ["SA07", "SA07", "SA-07"], ["Zuper Ace SA57", "SA57", "ZUPER ACE"], ["RP18", "RP18", "RP-18"], ["RP28", "RP28", "RP-28"], ["Z-107 Zuper Eco", "Z-107", "Z107", "ZUPER ECO"], ["H188", "H188"], ["SL369", "SL369"], ["SL309", "SL309"], ["SU318", "SU318"]],
  GOODRIDE: [["SA-37", "SA-37", "SA37"], ["SA07", "SA07"], ["RP28", "RP28"], ["Z-107", "Z-107", "Z107"], ["H188", "H188"], ["SL369", "SL369"]],
  LINGLONG: [["Crosswind HP010", "CROSSWIND HP010", "HP010"], ["Green-Max HP010", "GREEN-MAX", "GREENMAX", "GREEN MAX"], ["Crosswind 4x4 HP", "CROSSWIND 4X4"], ["Crosswind ECO Touring", "CROSSWIND ECO"], ["Crosswind AT", "CROSSWIND A/T", "CROSSWIND AT"], ["Crosswind", "CROSSWIND"], ["Comfort Master", "COMFORT MASTER"], ["Sport Master", "SPORT MASTER"]],
  TRIANGLE: [["TR928", "TR928", "TR-928"], ["TE301", "TE301", "PROTRACT TE301", "PROTRACT"], ["TR968", "TR968"], ["TR292", "TR292"], ["TR259", "TR259"], ["Sportex TH201", "TH201", "SPORTEX"], ["AdvanteX TC101", "TC101", "ADVANTEX"], ["TR257", "TR257"], ["TR645", "TR645"]],
  SAILUN: [["Atrezzo Elite", "ATREZZO ELITE"], ["Atrezzo ZSR", "ATREZZO ZSR", "ZSR"], ["Atrezzo", "ATREZZO"], ["Terramax CVR", "TERRAMAX CVR"], ["Terramax HT", "TERRAMAX HT", "TERRAMAX H/T"], ["Terramax", "TERRAMAX"]],
  DELINTE: [["DH2", "DH2"], ["DH7", "DH7"], ["DS2", "DS2"], ["DS8", "DS8"], ["DX9", "DX9"], ["DX11", "DX11"], ["D7 Thunder", "D7 THUNDER", "THUNDER"], ["DX10", "DX10"]],
  XBRI: [["Ecology", "ECOLOGY"], ["Fastway", "FASTWAY"], ["Sport 2", "SPORT 2", "SPORT2"], ["Brutus T/A", "BRUTUS"], ["Forza H/T 2", "FORZA H/T 2", "FORZA HT 2", "FORZA"], ["Premium F1", "PREMIUM F1"], ["Sport", "SPORT"]],
  KENDA: [["Kenetica KR203", "KENETICA", "KR203"], ["Komet Plus KR23", "KOMET", "KR23"], ["Klever A/T KR28", "KLEVER", "KR28"], ["Vezda", "VEZDA"]],
  NANKANG: [["NS-20", "NS-20", "NS20"], ["AS-1", "AS-1", "AS1"], ["Cross Sport SP-9", "SP-9", "SP9", "CROSS SPORT"], ["NA-1", "NA-1", "NA1"], ["Eco-2+", "ECO-2", "ECO2"], ["Econex", "ECONEX"]],
  DOUBLESTAR: [["DH02", "DH02"], ["DS01", "DS01"], ["DS808", "DS808"], ["DU01", "DU01"]],
  GITI: [["GitiComfort 228", "GITICOMFORT 228", "COMFORT 228", "228"], ["GitiSport S2", "GITISPORT S2", "SPORT S2"], ["GitiControl 288", "GITICONTROL", "288"], ["GitiEco", "GITIECO"], ["GitiComfort", "GITICOMFORT"]],
  COMFORSER: [["CF1000", "CF1000", "CF 1000"], ["CF1100", "CF1100", "CF 1100"], ["CF700", "CF700"], ["CF710", "CF710"], ["CF3000", "CF3000"], ["CF500", "CF500"]],
  ATLANDER: [["AX-77", "AX-77", "AX77"], ["AX-88", "AX-88", "AX88"], ["AX-11", "AX-11", "AX11"], ["Roverclaw A/T", "ROVERCLAW"]],
  SUNWIDE: [["Rolit 6", "ROLIT 6"], ["Rolit 8", "ROLIT 8"], ["Rolit", "ROLIT"], ["Travomax", "TRAVOMAX"], ["Hiro", "HIRO"], ["Durevole", "DUREVOLE"]],
  WANLI: [["SA302", "SA302"], ["SP026", "SP026"], ["SU025", "SU025"], ["AS028", "AS028"], ["H220", "H220"]],
  ITARO: [["IT-200", "IT-200", "IT200"], ["IT-500", "IT-500", "IT500"], ["IT-209", "IT-209", "IT209"]],
  APLUS: [["A607", "A607"], ["A609", "A609"], ["A919", "A919"], ["A929", "A929"]],
  SUNFULL: [["SF-688", "SF-688", "SF688"], ["SF-05", "SF-05", "SF05"], ["Mont-Pro AT782", "AT782", "MONT-PRO"], ["HP881", "HP881"]],
  HIFLY: [["HF201", "HF201"], ["HP801", "HP801"], ["HT601", "HT601"], ["Vigorous AT601", "AT601", "VIGOROUS"]],
  SEIBERLING: [["500", "500"], ["AT", "AT"]],
  BARUM: [["Bravuris 5HM", "BRAVURIS 5"], ["Bravuris", "BRAVURIS"]],
  FORMULA: [["Energy", "ENERGY"], ["Evo", "EVO"], ["Spider", "SPIDER"]],
  SPEEDMAX: [["HR1", "HR1"], ["Sport", "SPORT"]],
  CACHLAND: [["CH-861", "CH-861", "CH861"], ["CH-AS2005", "AS2005"], ["CH-HT7006", "HT7006"]],
  JOYROAD: [["Grand Tourer H/T", "GRAND TOURER"], ["Sport RX6", "RX6"], ["HP RX3", "RX3"]],
  ROADX: [["RXMotion H12", "RXMOTION H12", "H12"], ["RXQuest", "RXQUEST"], ["RXMotion", "RXMOTION"]],
  AUSTONE: [["SP-6", "SP-6", "SP6"], ["SP-7", "SP-7", "SP7"], ["SP-301", "SP-301", "SP301"]],
  LANDSAIL: [["LS388", "LS388"], ["LS588", "LS588"], ["CLV2", "CLV2"]],
  ATLAS: [["Paraller", "PARALLER"], ["Sport Green", "SPORT GREEN"]],
  "ROYAL BLACK": [["Royal Mile", "ROYAL MILE"], ["Royal Performance", "ROYAL PERFORMANCE"], ["Royal Explorer", "ROYAL EXPLORER"]],
  GREMAX: [["Capturar CF18", "CF18"], ["Capturar CF19", "CF19"], ["Capturar", "CAPTURAR"]],
};

const SPEC = /\b(\d{2,3}(?:\/\d{2,3})?)\s*([A-Z]|ZR)\b/; // índice de carga/velocidade: 88H, 103/100R
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9/+'\-\s]/g, " ").replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*");

export type ModelName = { brand: string; model: string; spec: string; extra: string; known: boolean };

/** Nome canônico a partir da marca e do título do anúncio. */
export function canonicalModel(brand: string | null | undefined, title: string, size?: string): ModelName {
  const b = String(brand || "").toUpperCase();
  const t = norm(title);
  const spec = (SPEC.exec(t.replace(/\b\d{3}\/\d{2}\s*R?\s*\d{2}\b/g, " ").replace(/\bARO\s*\d{2}\b/g, " ")) || [])[0] || ""; // "Aro 15 G-Push" não é índice "15 G"
  const flags = [/\bXL\b|EXTRA LOAD/.test(t) ? "XL" : "", /RUN\s*FLAT|\bRFT\b|\bROF\b/.test(t) ? "Run Flat" : "", /\bLT\b/.test(t) && !/\bLTX\b/.test(t) ? "LT" : ""].filter(Boolean).join(" ");
  const list = M[b] || [];
  // Ordem do dicionário: o específico vem antes do genérico ("Ecopia EP150" antes de "Ecopia"); qualquer apelido casa.
  for (const [name, ...aliases] of list) {
    if (aliases.some((a) => new RegExp(`(?:^|[^A-Z0-9])${esc(a)}(?=$|[^A-Z0-9])`).test(t))) return { brand: b, model: name, spec, extra: flags, known: true };
  }
  // Modelos do dicionário de marcas (src/data/brands.json), quando o dicionário de apelidos acima não cobre.
  for (const name of [...(BY_BRAND[b]?.models || [])].sort((x, y) => y.length - x.length)) {
    if (new RegExp(`(?:^|[^A-Z0-9])${esc(norm(name))}(?=$|[^A-Z0-9])`).test(t)) return { brand: b, model: name, spec, extra: flags, known: true };
  }
  // fallback: tira medida, "pneu", kit, aro, marca, índice e carros; capitaliza o que sobrar
  let rest = t
    .replace(/\b\d{3}\s*[/ ]\s*\d{2}\s*R?\s*\d{2}\b/g, " ").replace(/\bR\s?\d{2}\b/g, " ").replace(/\bARO\s*\d{2}\b/g, " ")
    .replace(/\bPNEUS?\b|\bKIT\b|\bJOGO\b|\bJG\b|\bCOMBO\b|\bUNID(?:ADES?)?\b|\bUN\b|\bDE\b|\bCOM\b|\bPARA\b|\bC\/\b|\bNOVO\b|\bORIGINAL\b|\bPROMOCAO\b|\bOFERTA\b|\bREMOLD\b/g, " ")
    .replace(SPEC, " ").replace(/\bXL\b|EXTRA LOAD|RUN\s*FLAT/g, " ").replace(/\b\d\b/g, " ");
  if (b) rest = rest.replace(new RegExp(`\\b${esc(b)}\\b`, "g"), " ");
  for (const a of BY_BRAND[b]?.aliases || []) rest = rest.replace(new RegExp(`\\b${esc(norm(a))}\\b`, "g"), " ");
  rest = rest.replace(/\b(BF\s+GOODRICH|B\.?F\.?\s*GOODRICH)\b/g, " ").replace(/\b(LT|TL|TT|P|XL|RF|T\/A|TA)\b/g, " "); // prefixos de construção, não modelo
  rest = rest.replace(/\b(ONIX|HB20|POLO|GOL|SANDERO|LOGAN|ETIOS|PRISMA|COROLLA|CIVIC|CRETA|KICKS|TRACKER|HILUX|S10|RANGER|AMAROK|STRADA|TORO|ARGO|MOBI|UNO|PALIO|KA|FIESTA|FOCUS|CRUZE|COBALT|SPIN|VERSA|MARCH|FIT|CITY|HRV|HR-V|WRV|COMPASS|RENEGADE|DUSTER|KWID|CELTA|CLASSIC|SIENA|PUNTO|FOX|VOYAGE|SAVEIRO|VIRTUS|JETTA|TIGUAN|T-CROSS|NIVUS|TAOS|YARIS|SW4|PAJERO|L200|FRONTIER|CAPTUR|2008|208|C3|C4|208|AIRCROSS|NIVUS)\b/g, " ");
  rest = rest.replace(/\s+/g, " ").trim();
  const model = rest ? rest.split(" ").slice(0, 3).map((w) => (/^[A-Z]{1,2}\d|^\d/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase())).join(" ") : "modelo não identificado";
  return { brand: b, model, spec, extra: flags, known: false };
}

/** Chave de agrupamento: marca + modelo canônico (sem índice/flags). */
export const modelKeyOf = (brand: string | null | undefined, title: string) => { const m = canonicalModel(brand, title); return `${m.brand || "?"}|${m.model.toLowerCase()}`; };

/** Texto de exibição: "Cinturato P1 88H XL". */
export const modelLabel = (m: ModelName) => [m.model, m.spec, m.extra].filter(Boolean).join(" ");
