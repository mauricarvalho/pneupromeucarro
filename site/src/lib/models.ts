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

/** Complemento do dicionário (linhas vendidas no Brasil que faltavam). Mesclado em M: entradas novas entram no fim da lista da marca. */
const M_EXTRA: Record<string, [string, ...string[]][]> = {
  PIRELLI: [["Cinturato P7 Blue", "P7 BLUE"], ["Cinturato P7 C2", "P7 C2"], ["Cinturato All Season", "CINTURATO ALL SEASON", "ALL SEASON PLUS"], ["Scorpion All Terrain Plus", "ALL TERRAIN PLUS", "SCORPION A/T+", "SCORPION AT+", "SCORPION AT PLUS"], ["Scorpion Zero", "SCORPION ZERO"], ["Scorpion STR", "SCORPION STR"], ["Scorpion MTR", "SCORPION MTR"], ["Scorpion Verde All Season", "VERDE ALL SEASON"], ["P Zero", "P ZERO", "PZERO"], ["Chrono", "CHRONO"], ["Carrier", "CARRIER"], ["Citynet", "CITYNET"], ["Powergy", "POWERGY"], ["P7000", "P7000"], ["P6000", "P6000"], ["P4 Four Seasons", "P4 FOUR", "P4"]],
  GOODYEAR: [["Assurance ComfortDrive", "COMFORTDRIVE"], ["Assurance Fuel Max", "FUEL MAX"], ["Assurance Triplemax", "TRIPLEMAX"], ["EfficientGrip SUV", "EFFICIENTGRIP SUV"], ["Eagle Touring", "EAGLE TOURING"], ["Eagle F1 Asymmetric 6", "ASYMMETRIC 6"], ["Eagle F1 Asymmetric 5", "ASYMMETRIC 5"], ["Eagle F1 SuperSport", "SUPERSPORT"], ["Eagle Ultra Grip", "ULTRA GRIP", "ULTRAGRIP"], ["Wrangler HP All Weather", "WRANGLER HP"], ["Wrangler SR-A", "SR-A"], ["Wrangler Duratrac", "DURATRAC"], ["Wrangler All-Terrain Adventure", "ALL-TERRAIN ADVENTURE"], ["Cargo Marathon", "CARGO MARATHON"], ["Cargo G26", "G26"], ["Cargo G91", "G91"], ["G32", "G32"], ["Kelly Edge HP", "EDGE HP"], ["Kelly Edge A/T", "EDGE A/T", "EDGE AT"], ["Kelly Edge HT", "EDGE HT"], ["GPS", "GPS"], ["Ducaro", "DUCARO"]],
  BRIDGESTONE: [["Turanza T005", "T005"], ["Turanza T001", "T001"], ["Turanza ER300", "ER300", "ER-300"], ["Turanza ER30", "ER30"], ["Turanza", "TURANZA"], ["Ecopia EP150", "EP150", "EP-150"], ["Ecopia EP422", "EP422"], ["Ecopia H/L 422", "HL 422", "HL422"], ["Ecopia", "ECOPIA"], ["Potenza RE050", "RE050"], ["Potenza RE760", "RE760"], ["Potenza S001", "S001"], ["Potenza Sport", "POTENZA SPORT"], ["Potenza Adrenalin RE004", "RE004", "ADRENALIN"], ["Potenza", "POTENZA"], ["Dueler H/T 684", "684"], ["Dueler H/T 840", "840"], ["Dueler H/P Sport", "H/P SPORT", "HP SPORT"], ["Dueler A/T 693", "693"], ["Dueler A/T 697", "697"], ["Dueler A/T Revo 3", "REVO 3", "REVO3"], ["Dueler A/T Revo 2", "REVO 2", "REVO2"], ["Dueler A/T", "DUELER A/T", "DUELER AT"], ["Dueler H/T", "DUELER H/T", "DUELER HT"], ["Dueler H/L Alenza", "ALENZA"], ["Dueler", "DUELER"], ["Alenza 001", "ALENZA 001"], ["Weatherforce", "WEATHERFORCE"], ["B250", "B250"], ["B381", "B381"], ["Duravis R660", "R660"], ["Duravis", "DURAVIS"], ["Seiberling 500", "SEIBERLING"]],
  FIRESTONE: [["Firehawk 900", "FIREHAWK 900"], ["Firehawk Indy 500", "INDY 500"], ["Firehawk", "FIREHAWK"], ["F-600", "F-600", "F600"], ["F-700", "F-700", "F700"], ["F-580", "F-580", "F580"], ["Destination A/T 2", "DESTINATION A/T2", "DESTINATION AT2"], ["Destination A/T", "DESTINATION A/T", "DESTINATION AT"], ["Destination H/T", "DESTINATION H/T", "DESTINATION HT"], ["Destination LE", "DESTINATION LE"], ["Destination M/T", "DESTINATION M/T", "DESTINATION MT"], ["Destination", "DESTINATION"], ["Multihawk", "MULTIHAWK"], ["Roadhawk", "ROADHAWK"], ["Winterhawk", "WINTERHAWK"], ["CV5000", "CV5000", "CV 5000"]],
  CONTINENTAL: [["PremiumContact 7", "PREMIUMCONTACT 7", "PREMIUM CONTACT 7"], ["PremiumContact 6", "PREMIUMCONTACT 6", "PREMIUM CONTACT 6"], ["PremiumContact 5", "PREMIUMCONTACT 5", "PREMIUM CONTACT 5"], ["PremiumContact", "PREMIUMCONTACT", "PREMIUM CONTACT"], ["ContiPowerContact 2", "POWERCONTACT 2", "POWER CONTACT 2"], ["ContiPowerContact", "POWERCONTACT", "POWER CONTACT"], ["EcoContact 6", "ECOCONTACT 6", "ECO CONTACT 6"], ["EcoContact", "ECOCONTACT", "ECO CONTACT"], ["UltraContact", "ULTRACONTACT", "ULTRA CONTACT"], ["SportContact 7", "SPORTCONTACT 7", "SPORT CONTACT 7"], ["SportContact 6", "SPORTCONTACT 6", "SPORT CONTACT 6"], ["SportContact 5", "SPORTCONTACT 5", "SPORT CONTACT 5"], ["SportContact", "SPORTCONTACT", "SPORT CONTACT"], ["CrossContact ATR", "CROSSCONTACT ATR", "CROSS CONTACT ATR"], ["CrossContact LX2", "CROSSCONTACT LX2", "LX2"], ["CrossContact LX Sport", "LX SPORT"], ["CrossContact", "CROSSCONTACT", "CROSS CONTACT"], ["ContiCrossContact", "CONTICROSSCONTACT"], ["VanContact", "VANCONTACT", "VAN CONTACT"], ["ContiVanContact", "CONTIVANCONTACT"], ["TerrainContact", "TERRAINCONTACT"], ["AllSeasonContact", "ALLSEASONCONTACT"], ["ComfortContact", "COMFORTCONTACT"], ["MaxContact", "MAXCONTACT"]],
  MICHELIN: [["Primacy 4+", "PRIMACY 4+", "PRIMACY 4 +"], ["Primacy 4", "PRIMACY 4"], ["Primacy 3", "PRIMACY 3"], ["Primacy SUV+", "PRIMACY SUV"], ["Primacy", "PRIMACY"], ["Energy XM2+", "XM2+", "XM2 +"], ["Energy XM2", "XM2", "ENERGY XM"], ["Energy Saver", "ENERGY SAVER"], ["Pilot Sport 5", "PILOT SPORT 5", "PS5"], ["Pilot Sport 4 SUV", "PILOT SPORT 4 SUV"], ["Pilot Sport 4", "PILOT SPORT 4", "PS4"], ["Pilot Sport 3", "PILOT SPORT 3", "PS3"], ["Pilot Sport", "PILOT SPORT"], ["LTX Force", "LTX FORCE"], ["LTX Trail", "LTX TRAIL"], ["LTX A/T2", "LTX A/T", "LTX AT"], ["LTX", "LTX"], ["Latitude Tour HP", "LATITUDE TOUR"], ["Latitude Sport 3", "LATITUDE SPORT"], ["Latitude Cross", "LATITUDE CROSS"], ["Latitude", "LATITUDE"], ["Agilis 3", "AGILIS 3"], ["Agilis", "AGILIS"], ["CrossClimate 2", "CROSSCLIMATE 2", "CROSS CLIMATE 2"], ["CrossClimate", "CROSSCLIMATE", "CROSS CLIMATE"], ["e.Primacy", "E.PRIMACY", "E PRIMACY"], ["XCD2", "XCD2"]],
  DUNLOP: [["SP Sport LM705", "LM705", "LM 705"], ["SP Sport LM704", "LM704"], ["SP Sport FM800", "FM800"], ["SP Sport Maxx 050+", "MAXX 050"], ["SP Sport Maxx", "SPORT MAXX", "SPORTMAXX"], ["SP Touring R1", "TOURING R1", "SP TOURING"], ["SP Touring T1", "TOURING T1"], ["Direzza DZ102", "DZ102", "DIREZZA"], ["Enasave EC300+", "EC300", "ENASAVE"], ["Grandtrek AT3", "AT3"], ["Grandtrek AT5", "AT5"], ["Grandtrek PT3", "PT3"], ["Grandtrek", "GRANDTREK"], ["SP10", "SP10"], ["SP Sport 01", "SPORT 01"]],
  HANKOOK: [["Kinergy Eco2 K435", "K435", "KINERGY ECO2", "KINERGY ECO 2"], ["Kinergy Eco K425", "K425", "KINERGY ECO"], ["Kinergy GT H436", "H436", "KINERGY GT"], ["Kinergy ST H735", "H735"], ["Kinergy", "KINERGY"], ["Ventus Prime 3 K125", "K125", "PRIME 3", "PRIME3"], ["Ventus Prime 4 K135", "K135", "PRIME 4"], ["Ventus S1 Evo3 K127", "K127", "EVO3", "EVO 3"], ["Ventus S1 Evo2 K117", "K117", "EVO2", "EVO 2"], ["Ventus V12 Evo2 K120", "K120", "V12"], ["Ventus V2 Concept2 H457", "H457", "V2 CONCEPT"], ["Ventus ST RH06", "RH06"], ["Ventus", "VENTUS"], ["Dynapro HP2 RA33", "RA33", "HP2"], ["Dynapro AT2 RF11", "RF11", "AT2", "ATM RF10", "RF10"], ["Dynapro MT2 RT05", "RT05"], ["Dynapro HT RH12", "RH12"], ["Dynapro", "DYNAPRO"], ["Optimo H426", "H426"], ["Optimo H724", "H724"], ["Optimo", "OPTIMO"], ["Vantra LT RA18", "RA18", "VANTRA"]],
  YOKOHAMA: [["BluEarth-GT AE51", "AE51", "BLUEARTH-GT", "BLUEARTH GT"], ["BluEarth-ES ES32", "ES32"], ["BluEarth-A AE50", "AE50"], ["BluEarth-XT AE61", "AE61"], ["BluEarth", "BLUEARTH", "BLU EARTH"], ["Advan Sport V105", "V105"], ["Advan Fleva V701", "V701", "FLEVA"], ["Advan dB V552", "V552"], ["Advan A052", "A052"], ["Advan", "ADVAN"], ["Geolandar A/T G015", "G015", "GEOLANDAR A/T", "GEOLANDAR AT"], ["Geolandar G012", "G012"], ["Geolandar H/T G056", "G056"], ["Geolandar CV G058", "G058"], ["Geolandar X-AT", "X-AT"], ["Geolandar M/T G003", "G003"], ["Geolandar", "GEOLANDAR"], ["Aspec A349", "A349"], ["S.drive", "S.DRIVE", "S DRIVE"], ["Parada Spec-X", "PARADA"]],
  KUMHO: [["Ecsta PS71", "PS71"], ["Ecsta PS31", "PS31"], ["Ecsta HS51", "HS51"], ["Ecsta HS52", "HS52"], ["Ecsta PA51", "PA51"], ["Ecsta", "ECSTA"], ["Solus TA31", "TA31"], ["Solus TA11", "TA11"], ["Solus KH17", "KH17"], ["Solus HA31", "HA31"], ["Solus", "SOLUS"], ["Crugen HP71", "HP71"], ["Crugen HP91", "HP91"], ["Crugen Premium KL33", "KL33"], ["Crugen", "CRUGEN"], ["Road Venture AT51", "AT51"], ["Road Venture AT52", "AT52"], ["Road Venture MT51", "MT51"], ["Road Venture", "ROAD VENTURE"], ["PorTran KC53", "KC53", "PORTRAN"]],
  TOYO: [["Proxes CF2", "CF2"], ["Proxes Sport", "PROXES SPORT"], ["Proxes TR1", "TR1"], ["Proxes T1 Sport", "T1 SPORT"], ["Proxes R888R", "R888"], ["Proxes", "PROXES"], ["Open Country A/T III", "A/T III", "AT III", "AT3", "A/T3"], ["Open Country A/T II", "A/T II", "AT II"], ["Open Country M/T", "OPEN COUNTRY M/T", "COUNTRY MT"], ["Open Country R/T", "OPEN COUNTRY R/T"], ["Open Country H/T", "OPEN COUNTRY H/T"], ["Open Country", "OPEN COUNTRY"], ["NanoEnergy 3", "NANOENERGY"], ["Extensa A/S", "EXTENSA"], ["Celsius", "CELSIUS"], ["Observe", "OBSERVE"]],
  FALKEN: [["Ziex ZE914 Ecorun", "ZE914"], ["Ziex ZE310 Ecorun", "ZE310"], ["Ziex ZE950", "ZE950"], ["Ziex", "ZIEX"], ["Azenis FK510", "FK510"], ["Azenis FK520", "FK520"], ["Azenis FK453", "FK453"], ["Azenis", "AZENIS"], ["Sincera SN832", "SN832"], ["Sincera SN110", "SN110"], ["Sincera", "SINCERA"], ["Wildpeak A/T3W", "A/T3W", "AT3W", "WILDPEAK A/T"], ["Wildpeak A/T4W", "AT4W"], ["Wildpeak M/T", "WILDPEAK M/T", "WILDPEAK MT"], ["Wildpeak H/T", "WILDPEAK H/T"], ["Wildpeak", "WILDPEAK"], ["Linam Van01", "LINAM"]],
  NEXEN: [["N'Fera SU1", "SU1", "NFERA SU1"], ["N'Fera SU4", "SU4"], ["N'Fera Sport", "NFERA SPORT"], ["N'Fera Primus", "PRIMUS"], ["N'Fera RU1", "RU1"], ["N'Fera RU5", "RU5"], ["N'Fera", "NFERA", "N'FERA", "N FERA"], ["N'Blue HD Plus", "NBLUE HD", "N'BLUE HD", "N BLUE HD", "HD PLUS"], ["N'Blue Eco", "NBLUE ECO"], ["N'Blue 4Season", "4SEASON"], ["N'Blue", "NBLUE", "N'BLUE", "N BLUE"], ["N'Priz AH8", "AH8", "NPRIZ"], ["Roadian HP", "ROADIAN HP"], ["Roadian HTX RH5", "RH5", "HTX"], ["Roadian AT 4x4", "ROADIAN AT", "ROADIAN A/T"], ["Roadian MTX", "MTX"], ["Roadian CT8", "CT8"], ["Roadian", "ROADIAN"], ["CP672", "CP672"], ["CP641", "CP641"]],
  ROADSTONE: [["N'Blue HD Plus", "HD PLUS", "NBLUE HD"], ["N'Fera SU1", "SU1"], ["Roadian HP", "ROADIAN HP"], ["Roadian HTX", "HTX"], ["Eurovis Sport 04", "EUROVIS"], ["CP672", "CP672"]],
  MAXXIS: [["Bravo AT-771", "AT-771", "AT771", "BRAVO AT"], ["Bravo HT-770", "HT-770", "HT770", "BRAVO HT"], ["Razr AT", "RAZR AT", "RAZR A/T"], ["Razr MT-772", "MT-772", "MT772", "RAZR MT"], ["Razr", "RAZR"], ["Mecotra MAP3", "MAP3", "MECOTRA"], ["Mecotra MA-P3", "MA-P3"], ["Premitra HP5", "HP5", "PREMITRA"], ["Victra Sport 5", "VS5", "VICTRA SPORT"], ["Victra MA-Z4S", "MA-Z4S", "Z4S"], ["Victra", "VICTRA"], ["MA-P1", "MA-P1"], ["MA-Z1", "MA-Z1"], ["Vansmart MCV3+", "MCV3", "VANSMART"], ["Bighorn MT-764", "MT-764", "BIGHORN"], ["Worm-Drive", "WORM-DRIVE"], ["Trepador", "TREPADOR"]],
  GENERAL: [["Altimax One S", "ALTIMAX ONE S", "ONE S"], ["Altimax One", "ALTIMAX ONE"], ["Altimax RT43", "RT43"], ["Altimax RT", "ALTIMAX RT"], ["Altimax Sport", "ALTIMAX SPORT"], ["Altimax Comfort", "ALTIMAX COMFORT"], ["Altimax UHP", "ALTIMAX UHP"], ["Altimax HP", "ALTIMAX HP"], ["Altimax", "ALTIMAX"], ["Grabber AT3", "AT3", "GRABBER A/T3", "GRABBER AT"], ["Grabber ATX", "ATX"], ["Grabber X3", "X3"], ["Grabber HTS", "HTS"], ["Grabber HTS60", "HTS60"], ["Grabber GT Plus", "GT PLUS"], ["Grabber GT", "GRABBER GT"], ["Grabber", "GRABBER"], ["Evertrek RT", "EVERTREK RT"], ["Evertrek HP", "EVERTREK HP"], ["Evertrek", "EVERTREK"], ["Tour", "TOUR"]],
  COOPER: [["Discoverer AT3 4S", "AT3 4S"], ["Discoverer AT3 LT", "AT3 LT"], ["Discoverer AT3 XLT", "AT3 XLT"], ["Discoverer HTS", "HTS"], ["Discoverer SRX", "SRX"], ["Discoverer STT Pro", "STT PRO"], ["Discoverer Rugged Trek", "RUGGED TREK"], ["Evolution Tour", "EVOLUTION TOUR"], ["Evolution H/T", "EVOLUTION H/T", "EVOLUTION HT"], ["Evolution", "EVOLUTION"], ["CS7", "CS7"], ["Zeon 4XS", "4XS"], ["Zeon LTZ", "LTZ"]],
  WESTLAKE: [["SU318", "SU318"], ["SL309", "SL309"], ["SL369", "SL369"], ["SL386", "SL386"], ["H188", "H188"], ["H770", "H770"], ["RP36", "RP36"], ["Z-401", "Z-401", "Z401"], ["ZuperEco Z-107", "ZUPERECO"], ["SC301", "SC301"], ["Z-108", "Z-108"]],
  GOODRIDE: [["RP18", "RP18"], ["SU318", "SU318"], ["SL309", "SL309"], ["SL386", "SL386"], ["H770", "H770"], ["Z-401", "Z-401", "Z401"], ["SC301", "SC301"], ["SA57", "SA57", "ZUPER ACE"]],
  LINGLONG: [["Crosswind HP010", "HP010"], ["Crosswind A/T", "CROSSWIND A/T", "CROSSWIND AT"], ["Crosswind M/T", "CROSSWIND M/T", "CROSSWIND MT"], ["Crosswind H/T", "CROSSWIND H/T"], ["Crosswind", "CROSSWIND"], ["Green-Max Winter", "GREEN-MAX WINTER"], ["Green-Max 4x4 HP", "GREEN-MAX 4X4"], ["Green-Max Van", "GREEN-MAX VAN"], ["Green-Max", "GREEN-MAX", "GREENMAX"], ["Sport Master", "SPORT MASTER"], ["Comfort Master", "COMFORT MASTER"], ["Grip Master", "GRIP MASTER"], ["R650", "R650"], ["R701", "R701"]],
  TRIANGLE: [["TR777", "TR777"], ["TR257", "TR257"], ["TR645", "TR645"], ["TR652", "TR652"], ["TR978", "TR978"], ["TH201", "TH201"], ["TE301", "TE301"], ["AdvanteX TC101", "TC101", "ADVANTEX"], ["EffeXSport TH202", "TH202", "EFFEXSPORT"], ["SeasonX", "SEASONX"], ["AgileX AT TR292", "AGILEX"], ["GripX AT TR292", "GRIPX"], ["TR246", "TR246"], ["TR653", "TR653"]],
  SAILUN: [["Atrezzo ZSR2", "ZSR2"], ["Atrezzo Elite", "ELITE"], ["Atrezzo SH406", "SH406"], ["Atrezzo SH408", "SH408"], ["Terramax A/T", "TERRAMAX A/T", "TERRAMAX AT"], ["Terramax M/T", "TERRAMAX M/T", "TERRAMAX MT"], ["Terramax RT", "TERRAMAX RT"], ["Terramax", "TERRAMAX"], ["Commercio VX1", "COMMERCIO", "VX1"], ["Inspire", "INSPIRE"], ["Ice Blazer", "ICE BLAZER"]],
  DELINTE: [["DH2", "DH2"], ["DH7 SUV", "DH7"], ["DS2", "DS2"], ["DS8", "DS8"], ["DX9", "DX9"], ["DX10 Bandit", "DX10", "BANDIT"], ["DX11", "DX11"], ["DX12", "DX12"], ["Desert Storm", "DESERT STORM"], ["D7", "D7"], ["DV2", "DV2"]],
  XBRI: [["Sport 2", "SPORT 2"], ["Sport+", "SPORT+", "SPORT PLUS"], ["Premium F1", "PREMIUM F1"], ["Ecology", "ECOLOGY"], ["Fastway", "FASTWAY"], ["Fastway 2", "FASTWAY 2"], ["Forza H/T 2", "FORZA H/T 2", "FORZA HT"], ["Forza A/T 2", "FORZA A/T 2", "FORZA AT"], ["Forza M/T 2", "FORZA M/T 2", "FORZA MT"], ["Brutus T/A", "BRUTUS"], ["Xtreme Light", "XTREME"], ["Cargo Max", "CARGO MAX"]],
  KENDA: [["Kenetica Eco KR203", "KR203"], ["Kenetica KR17", "KR17"], ["Komet Plus KR23", "KR23"], ["Komet KR20", "KR20"], ["Klever A/T2 KR628", "KR628"], ["Klever H/T KR52", "KR52"], ["Klever M/T KR29", "KR29"], ["Klever", "KLEVER"], ["Emera A1 KR41", "KR41", "EMERA"], ["Vezda UHP KR20A", "KR20A"], ["Vezda Touring KR205", "KR205"], ["Kuavela SL KR32", "KR32"], ["Komendo KR33", "KR33"]],
  NANKANG: [["NS-2R", "NS-2R", "NS2R"], ["NS-2", "NS-2", "NS2"], ["NS-25", "NS-25", "NS25"], ["AS-2+", "AS-2", "AS2"], ["AR-1", "AR-1", "AR1"], ["CW-20", "CW-20", "CW20"], ["FT-7", "FT-7", "FT7"], ["FT-9", "FT-9", "FT9"], ["SP-5", "SP-5", "SP5"], ["SP-7", "SP-7", "SP7"], ["Econex NA-1", "ECONEX"], ["Cross Sport SP-9", "SP-9", "SP9"]],
  GITI: [["GitiComfort F22", "F22"], ["GitiComfort T20", "T20"], ["GitiComfort 228v1", "228V1"], ["GitiSport S1", "S1"], ["GitiSport S2", "S2"], ["GitiSport F50", "F50"], ["GitiControl P10", "P10"], ["GitiSynergy H2", "SYNERGY", "GITISYNERGY"], ["GitiXross", "XROSS", "GITIXROSS"], ["Giti AT70", "AT70"], ["GitiVan", "GITIVAN"]],
  COMFORSER: [["CF3000", "CF3000"], ["CF1000", "CF1000"], ["CF1100", "CF1100"], ["CF500", "CF500"], ["CF510", "CF510"], ["CF600", "CF600"], ["CF700", "CF700"], ["CF710", "CF710"], ["CF2000", "CF2000"], ["CF4000", "CF4000"], ["CF930", "CF930"]],
  SUNWIDE: [["Rolit 6", "ROLIT 6"], ["Rolit 8", "ROLIT 8"], ["Rolit", "ROLIT"], ["RS-One", "RS-ONE", "RS ONE"], ["RS-Zero", "RS-ZERO"], ["Travomax", "TRAVOMAX"], ["Durevole", "DUREVOLE"], ["Hiro", "HIRO"], ["Conquest", "CONQUEST"], ["Huntsman A/T", "HUNTSMAN"]],
  WANLI: [["SA302", "SA302"], ["SP026", "SP026"], ["SU025", "SU025"], ["AS028", "AS028"], ["H220", "H220"], ["SP118", "SP118"], ["SL106", "SL106"], ["AP028", "AP028"], ["SC201", "SC201"], ["HT100", "HT100"], ["AT303", "AT303"]],
  ITARO: [["IT-100", "IT-100", "IT100"], ["IT-200", "IT-200", "IT200"], ["IT-203", "IT-203", "IT203"], ["IT-209", "IT-209", "IT209"], ["IT-500", "IT-500", "IT500"], ["IT-700", "IT-700", "IT700"], ["IT-H1", "IT-H1", "ITH1"]],
  APLUS: [["A607", "A607"], ["A609", "A609"], ["A610", "A610"], ["A919", "A919"], ["A929", "A929"], ["A867", "A867"], ["A502", "A502"], ["A606", "A606"], ["A929 A/T", "A929 A/T"]],
  SUNFULL: [["SF-688", "SF-688", "SF688"], ["SF-05", "SF-05", "SF05"], ["SF-888", "SF-888", "SF888"], ["HP881", "HP881"], ["Mont-Pro AT782", "AT782", "MONT-PRO"], ["Mont-Pro MT781", "MT781"], ["Mont-Pro HT782", "HT782"], ["SF-982", "SF-982", "SF982"]],
  HIFLY: [["HF201", "HF201"], ["HP801", "HP801"], ["HT601", "HT601"], ["AT601", "AT601", "VIGOROUS AT"], ["MT601", "MT601", "VIGOROUS MT"], ["HF805", "HF805"], ["Super2000", "SUPER2000", "SUPER 2000"], ["All-Transit", "ALL-TRANSIT"]],
  BARUM: [["Bravuris 5HM", "BRAVURIS 5"], ["Bravuris 3HM", "BRAVURIS 3"], ["Bravuris 4x4", "BRAVURIS 4X4"], ["Brillantis 2", "BRILLANTIS"], ["Vanis", "VANIS"]],
  SPEEDMAX: [["HR1", "HR1"], ["RS-One", "RS-ONE"], ["S1", "S1"], ["HT1", "HT1"], ["AT1", "AT1"], ["Easymax", "EASYMAX"]],
  ROADX: [["RXMotion H12", "H12"], ["RXMotion U11", "U11"], ["RXQuest H/T 02", "RXQUEST H/T", "HT02"], ["RXQuest A/T", "RXQUEST A/T"], ["RXQuest M/T", "RXQUEST M/T"], ["RXQuest", "RXQUEST"], ["RXMotion", "RXMOTION"]],
  LANDSAIL: [["LS388", "LS388"], ["LS588", "LS588"], ["LS288", "LS288"], ["CLV2", "CLV2"], ["CLX9", "CLX9"], ["CLX10", "CLX10"], ["CLX11", "CLX11"], ["4-Seasons", "4-SEASONS"]],
  ATLAS: [["Paraller", "PARALLER"], ["Sport Green", "SPORT GREEN"], ["Sport Green 2", "SPORT GREEN 2"], ["Polarbear", "POLARBEAR"]],
  GREMAX: [["Capturar CF18", "CF18"], ["Capturar CF19", "CF19"], ["Capturar CF20", "CF20"], ["Capturar", "CAPTURAR"], ["Max 4000", "MAX 4000"]],
  AUSTONE: [["Athena SP-6", "SP-6", "SP6", "ATHENA"], ["Athena SP-7", "SP-7", "SP7"], ["SP-301", "SP-301", "SP301"], ["SP-302", "SP-302", "SP302"], ["SP-303", "SP-303", "SP303"]],
  JOYROAD: [["Grand Tourer H/T", "GRAND TOURER"], ["Sport RX6", "RX6"], ["HP RX3", "RX3"], ["Tour RX1", "RX1"], ["Adventure A/T", "ADVENTURE"], ["Winter RX808", "RX808"]],
  // marcas sem linha própria até aqui
  LAUFENN: [["G Fit EQ+", "G FIT EQ", "LK41"], ["G Fit AS", "G FIT AS", "LH42"], ["G Fit", "G FIT", "GFIT"], ["S Fit EQ+", "S FIT EQ", "LK01"], ["S Fit AS", "S FIT AS", "LH01"], ["S Fit", "S FIT", "SFIT"], ["X Fit HT", "X FIT HT", "LD01"], ["X Fit AT", "X FIT AT", "LC01"], ["X Fit", "X FIT", "XFIT"], ["I Fit", "I FIT"]],
  SEIBERLING: [["Seiberling 500", "500"], ["Seiberling A/T", "A/T", "AT"]],
  FORMULA: [["Formula Evo", "EVO"], ["Formula Energy", "ENERGY"], ["Formula Spider", "SPIDER"], ["Formula Chrono", "CHRONO"]],
  FORTUNE: [["FSR-201", "FSR-201", "FSR201"], ["FSR-801", "FSR-801", "FSR801"], ["FSR-302", "FSR302"], ["FSR-303", "FSR303"], ["FSR-305", "FSR305"], ["FSR-306", "FSR306"], ["FSR-702", "FSR702"], ["FSR-901", "FSR901"], ["Perfectus FSR602", "FSR602", "PERFECTUS"], ["Tormenta", "TORMENTA"]],
  DURATURN: [["Mozzo S", "MOZZO S"], ["Mozzo Sport", "MOZZO SPORT"], ["Mozzo STX", "MOZZO STX"], ["Mozzo 4S", "MOZZO 4S"], ["Mozzo", "MOZZO"], ["Travia A/T", "TRAVIA A/T"], ["Travia H/T", "TRAVIA H/T"], ["Travia", "TRAVIA"]],
  DAVANTI: [["DX390", "DX390"], ["DX640", "DX640"], ["DX740", "DX740"], ["Protoura Sport", "PROTOURA"], ["Terratoura A/T", "TERRATOURA"]],
  ILINK: [["L-Grip 55", "L-GRIP 55"], ["L-Zeal 56", "L-ZEAL 56"], ["Multimatch A/S", "MULTIMATCH"], ["Thunder U09", "U09"], ["Powercity 79", "POWERCITY"], ["Terramax", "TERRAMAX"]],
  ROADKING: [["Argos", "ARGOS"], ["RK Hybrid", "HYBRID"], ["RK 500", "RK500"]],
  IRIS: [["Ecoris", "ECORIS"], ["Sefar", "SEFAR"], ["Aures", "AURES"], ["Mythos", "MYTHOS"]],
  HORIZON: [["HR801", "HR801"], ["HR802", "HR802"], ["HR805", "HR805"]],
  MIRAGE: [["MR-162", "MR-162", "MR162"], ["MR-182", "MR-182", "MR182"], ["MR-AT172", "AT172"], ["MR-MT172", "MT172"], ["MR-W562", "W562"]],
  "DOUBLE COIN": [["DC100", "DC100"], ["DC88", "DC88"], ["DC99", "DC99"], ["DC32", "DC32"]],
  ARIVO: [["Premio ARZ 1", "ARZ 1", "ARZ1", "PREMIO"], ["Ultra ARZ 4", "ARZ 4", "ARZ4"], ["Ultra ARZ 5", "ARZ 5", "ARZ5"], ["Terrano", "TERRANO"], ["Carlorful", "CARLORFUL"]],
  HAIDA: [["HD667", "HD667"], ["HD668", "HD668"], ["HD918", "HD918"], ["HD921", "HD921"], ["HD927", "HD927"], ["HD818", "HD818"], ["HD878", "HD878"]],
  LANVIGATOR: [["Catchpower", "CATCHPOWER"], ["Catchgre GP100", "GP100", "CATCHGRE"], ["Catchfors A/T", "CATCHFORS A/T"], ["Catchfors H/T", "CATCHFORS H/T"], ["Catchfors M/T", "CATCHFORS M/T"], ["Comfort II", "COMFORT II"]],
  ONYX: [["NY-801", "NY-801", "NY801"], ["NY-901", "NY-901", "NY901"], ["NY-HT187", "HT187"], ["NY-AT187", "AT187"]],
  ZEETEX: [["ZT1000", "ZT1000"], ["ZT2000", "ZT2000"], ["ZT3000", "ZT3000"], ["ZT6000", "ZT6000"], ["HP2000", "HP2000"], ["SU1000", "SU1000"], ["AT1000", "AT1000"]],
  BLACKLION: [["Cilerro BH15", "BH15", "CILERRO"], ["Champoint BU66", "BU66", "CHAMPOINT"], ["Voracio A/T BA80", "BA80", "VORACIO"], ["BC86", "BC86"]],
  FIREMAX: [["FM316", "FM316"], ["FM601", "FM601"], ["FM918", "FM918"], ["FM501", "FM501"], ["FM523", "FM523"]],
  PRIMEWELL: [["PS890", "PS890"], ["PS850", "PS850"], ["Valera Sport AS", "VALERA"], ["PZ900", "PZ900"]],
  ACHILLES: [["ATR Sport 2", "ATR SPORT 2"], ["ATR Sport", "ATR SPORT"], ["ATR-K Economist", "ATR-K", "ECONOMIST"], ["122", "122"], ["Desert Hawk", "DESERT HAWK"], ["868", "868"]],
  ACCELERA: [["Phi", "PHI"], ["Phi-R", "PHI-R"], ["Iota", "IOTA"], ["Eco Plush", "ECO PLUSH"], ["651 Sport", "651"], ["Alpha", "ALPHA"], ["Omikron", "OMIKRON"]],
  VIKING: [["Citytech II", "CITYTECH"], ["Protech NewGen", "PROTECH"], ["FourTech", "FOURTECH"]],
  SEMPERIT: [["Comfort-Life 2", "COMFORT-LIFE"], ["Speed-Life 3", "SPEED-LIFE"], ["Trail-Life A/T", "TRAIL-LIFE"]],
  UNIROYAL: [["RainSport 5", "RAINSPORT 5"], ["RainSport 3", "RAINSPORT 3"], ["RainSport", "RAINSPORT"], ["RainExpert", "RAINEXPERT"], ["Tiger Paw", "TIGER PAW"], ["Laredo", "LAREDO"]],
  VREDESTEIN: [["Ultrac Vorti", "VORTI"], ["Ultrac", "ULTRAC"], ["Quatrac", "QUATRAC"], ["Sportrac 5", "SPORTRAC"], ["Pinza AT", "PINZA"]],
  "GT RADIAL": [["Champiro FE1", "FE1"], ["Champiro HPY", "HPY"], ["Champiro UHP1", "UHP1"], ["Champiro", "CHAMPIRO"], ["SportActive 2", "SPORTACTIVE"], ["Savero HT2", "SAVERO HT"], ["Savero AT", "SAVERO AT"], ["Savero", "SAVERO"], ["Adventuro A/T3", "ADVENTURO"], ["Maxmiler", "MAXMILER"]],
  INFINITY: [["Ecosis", "ECOSIS"], ["Ecofour", "ECOFOUR"], ["Enviro", "ENVIRO"], ["INF-040", "INF-040", "INF040"], ["INF-050", "INF-050", "INF050"], ["Ecomax", "ECOMAX"], ["Ecotrek", "ECOTREK"]],
  SUMITOMO: [["BC100", "BC100"], ["HTR A/S P03", "P03"], ["HTR Enhance", "HTR ENHANCE"], ["HTR Z5", "Z5"], ["Encounter AT", "ENCOUNTER AT"], ["Encounter HT", "ENCOUNTER HT"], ["Encounter", "ENCOUNTER"]],
  FEDERAL: [["Couragia F/X", "COURAGIA F/X"], ["Couragia M/T", "COURAGIA M/T"], ["Couragia A/T", "COURAGIA A/T"], ["Couragia", "COURAGIA"], ["595 RS-R", "595 RS", "RS-R"], ["595 EVO", "595 EVO"], ["595", "595"], ["Formoza FD2", "FD2", "FORMOZA"], ["SS657", "SS657"], ["Xplora", "XPLORA"]],
  GOODTRIP: [["GS-05", "GS-05", "GS05"], ["GS-01", "GS-01", "GS01"], ["GS-07", "GS-07", "GS07"], ["GH-01", "GH-01"], ["GS-08", "GS08"]],
  GREENTRAC: [["Journey-X", "JOURNEY-X"], ["Quest-X", "QUEST-X"], ["Rough Master-RT", "ROUGH MASTER"]],
  LEAO: [["Nova-Force HP", "NOVA-FORCE HP", "NOVA FORCE"], ["Nova-Force", "NOVA-FORCE"], ["Lion Sport", "LION SPORT"], ["Lion Sport 3", "LION SPORT 3"], ["Lion Sport HP", "LION SPORT HP"], ["Igreen", "IGREEN"]],
  MARSHAL: [["MH12", "MH12"], ["MU12", "MU12"], ["MH15", "MH15"], ["KL51", "KL51"]],
  NITTO: [["Terra Grappler G2", "TERRA GRAPPLER"], ["Ridge Grappler", "RIDGE GRAPPLER"], ["Trail Grappler", "TRAIL GRAPPLER"], ["Mud Grappler", "MUD GRAPPLER"], ["Dura Grappler", "DURA GRAPPLER"], ["Recon Grappler", "RECON GRAPPLER"], ["NT555 G2", "NT555"], ["Invo", "INVO"], ["Motivo", "MOTIVO"], ["NT421Q", "NT421"]],
  DYNAMO: [["MH01", "MH01"], ["MU71", "MU71"], ["MH02", "MH02"]],
  SUZUKA: [["SZ-01", "SZ-01", "SZ01"], ["SZ-02", "SZ-02", "SZ02"], ["SZ-03", "SZ03"], ["SZ-05", "SZ05"]],
  TORNEL: [["Real", "REAL"], ["Classic", "CLASSIC"], ["Astral", "ASTRAL"]],
  FULDA: [["EcoControl HP 2", "ECOCONTROL"], ["SportControl 2", "SPORTCONTROL"], ["Kristall", "KRISTALL"]],
  SAVA: [["Intensa", "INTENSA"], ["Perfecta", "PERFECTA"], ["Eskimo", "ESKIMO"]],
  STARMAXX: [["Novaro ST532", "ST532", "NOVARO"], ["Ultrasport ST760", "ST760", "ULTRASPORT"], ["Incurro ST430", "ST430", "INCURRO"], ["Tolero ST330", "ST330", "TOLERO"]],
  PETLAS: [["Imperium PT515", "PT515", "IMPERIUM"], ["Velox Sport PT741", "PT741", "VELOX"], ["Explero A/T PT421", "PT421", "EXPLERO"], ["Elegant PT311", "PT311"]],
  MATADOR: [["MP47 Hectorra 3", "HECTORRA 3", "MP47"], ["MP72 Izzarda A/T 2", "IZZARDA", "MP72"], ["MP16 Stella 2", "STELLA 2", "MP16"]],
  RYDANZ: [["Roadster R02", "ROADSTER R02"], ["Reach R08", "REACH R08"], ["Raptor R09", "RAPTOR R09"], ["Rhino R06", "RHINO R06"]],
  "THREE-A": [["P306", "P306"], ["P606", "P606"], ["Ecosaver", "ECOSAVER"], ["Ecoland", "ECOLAND"]],
  "ROYAL BLACK": [["Royal Mile", "ROYAL MILE"], ["Royal Performance", "ROYAL PERFORMANCE"], ["Royal Explorer", "ROYAL EXPLORER"], ["Royal A/T", "ROYAL A/T"], ["Royal M/T", "ROYAL M/T"]],
};
mergeDict(M_EXTRA);

/** Linhas vistas nos títulos reais (auditoria /admin/modelos de 07/11/2026). */
const M_REAL: Record<string, [string, ...string[]][]> = {
  DELINTE: [["D1D1", "D1D1"], ["DS7 Sport", "DS7 SPORT", "DS7"], ["DH3", "DH3"], ["DS3", "DS3"], ["DH6", "DH6"], ["DX-10 A/T", "DX-10 A/T", "DX-10", "DX10 A/T"]],
  CONTINENTAL: [["ExtremeContact Sport 02", "EXTREMECONTACT SPORT 02", "EXTREMECONTACT SPORT 2", "EXTREME CONTACT SPORT 2"], ["ExtremeContact Sport", "EXTREMECONTACT SPORT", "EXTREMECONTACT", "EXTREME CONTACT"], ["ExtremeContact DWS06", "DWS06"], ["ContiSportContact 5", "CONTISPORTCONTACT5", "CONTISPORTCONTACT 5", "CONTI SPORT CONTACT 5"], ["ContiSportContact 3", "CONTISPORTCONTACT3", "CONTISPORTCONTACT 3"], ["ContiSportContact 2", "CONTISPORTCONTACT2"], ["ContiSportContact", "CONTISPORTCONTACT"], ["ContiPowerContact 2", "POWERCONTACT2", "POWER CONTACT2"], ["VanContact", "VAN CONTACT", "VANCONTACT"], ["ContiEcoContact 5", "CONTIECOCONTACT 5", "CONTIECOCONTACT5"], ["ContiEcoContact", "CONTIECOCONTACT"], ["ContiPremiumContact 5", "CONTIPREMIUMCONTACT 5", "CONTIPREMIUMCONTACT5"], ["ContiPremiumContact 2", "CONTIPREMIUMCONTACT 2"], ["ContiPremiumContact", "CONTIPREMIUMCONTACT"], ["ContiCrossContact LX2", "CONTICROSSCONTACT LX2"], ["ContiCrossContact UHP", "CROSSCONTACT UHP"], ["ProContact", "PROCONTACT"], ["PureContact", "PURECONTACT"], ["TrueContact", "TRUECONTACT"]],
  CHENGSHAN: [["Sportcat CSC-701", "SPORTCAT CSC-701", "CSC-701", "CSC701"], ["Sportcat CSC-303", "SPORTCAT CSC-303", "CSC-303", "CSC303"], ["Sportcat CSC-802", "SPORTCAT CSC-802", "CSC-802", "CSC802"], ["CSC-302 A/T", "CSC-302", "CSC302"], ["CSC-5", "CSC-5", "CSC5"], ["CSR71", "CSR71", "CSR-71"], ["CSC-6", "CSC-6", "CSC6"], ["Montice CSC-6", "MONTICE"], ["Sportcat", "SPORTCAT"]],
  APTANY: [["RP022", "RP022"], ["RA301", "RA301"], ["RA302", "RA302"], ["RU025", "RU025"], ["RU101", "RU101"], ["RP203", "RP203"], ["RU028", "RU028"]],
  BRANSALES: [["B City", "B CITY", "BCITY"], ["B Grip", "B GRIP", "BGRIP"], ["B Force", "B FORCE"]],
  COMFORSER: [["CF300", "CF300", "CF 300"], ["CF1100 All Terrain", "ALL TERRAIN"]],
  "GOLDEN CROWN": [["RP68", "RP68"]],
  "NI-PON": [["RP68", "RP68"]],
  DELMAX: [["Ultima Plus", "ULTIMA PLUS"], ["Ultimatour", "ULTIMATOUR"], ["Ultimapro UP1", "ULTIMAPRO", "UP1"], ["Expresso", "EXPRESSO"], ["Ultima Sport", "ULTIMA SPORT"], ["Ultima Grip", "ULTIMA GRIP"]],
  BLACKARROW: [["AT02", "AT02", "AT-02"], ["SP01", "SP01", "SP-01"], ["P15", "P15"], ["DT01", "DT01"]],
  GENERAL: [["Eurovan 2", "EUROVAN 2", "EUROVAN"]],
  GOODYEAR: [["EfficientGrip Performance", "EFFICIENTCRIP PERFORMANCE"], ["EfficientGrip", "EFFICIENT GRIP", "EFFICIENTGRIP"], ["Eagle Excellence", "EAGLE EXCELLENCE", "EXCELLENCE"], ["Eagle LS-2", "EAGLE LS-2", "LS-2", "LS2"], ["Eagle RS-A", "RS-A"], ["Eagle NCT5", "NCT5", "NCT 5"]],
  DURABLE: [["Confort F01", "CONFORT F01", "COMFORT F01", "F01"], ["Sport D+", "SPORT D+", "SPORT D PLUS"], ["City DC01", "DC01"], ["Rebok", "REBOK"], ["Premier", "PREMIER"], ["Confort", "CONFORT"]],
  FORCELAND: [["Vitality F22", "VITALITY F22", "F22", "VITALITY"], ["Kunimoto F26", "F26", "KUNIMOTO"], ["Mount Blade A/T", "MOUNT BLADE"]],
  COMPASAL: [["Blazer HP", "BLAZER HP"], ["Blazer UHP", "BLAZER UHP"], ["Blazer", "BLAZER"], ["Versant A/T", "VERSANT"], ["Crosstop", "CROSSTOP"], ["Smacher", "SMACHER"]],
  DOUBLESTAR: [["DH03", "DH03"], ["DH05", "DH05"], ["DS01", "DS01"], ["DU01", "DU01"]],
  CEAT: [["EcoDrive", "ECODRIVE"], ["SecuraDrive", "SECURADRIVE"], ["Fuelsmarrt", "FUELSMARRT"], ["Milaze", "MILAZE"], ["SportDrive", "SPORTDRIVE"]],
  HAIDA: [["EX-Comfort", "EX-COMFORT", "EX-CONFORT", "EXCOMFORT"], ["HD927", "HD927"]],
  HANKOOK: [["Ventus S1 Noble2 H452", "H452", "NOBLE2", "NOBLE 2"]],
  IRIS: [["Ecoiris", "ECOIRIS"]],
  IRONHEAD: [["Reflex RH02", "RH02", "REFLEX"], ["Ironman RH01", "RH01"]],
  ATLAS: [["Green", "GREEN"], ["Greenvan", "GREENVAN"]],
  AUTOGREEN: [["SuperSport Chaser SSC5", "SSC5", "CHASER"], ["Smart Chaser SC1", "SC1"], ["All Season Master", "SEASON MASTER"], ["HT", "HT"]],
  COTECHOO: [["CH01 Touring", "CH01"]],
  DUNLOP: [["Grandtrek ST30", "ST30"], ["Grandtrek ST20", "ST20"], ["SP Sport 2050", "SPORT 2050"], ["Veuro VE303", "VE303"]],
  EASYMAX: [["Evoxx NX", "EVOXX NX", "EVOXX"], ["Evoxx SV", "EVOXX SV"], ["Evoxx AT", "EVOXX AT"]],
  GALLANT: [["GL-16", "GL-16", "GL16"], ["GL-17", "GL-17", "GL17"], ["GL-18", "GL18"]],
  HIFLY: [["HF261", "HF261"], ["HF201", "HF201"]],
  DYNAMO: [["Street-H MU02", "MU02"], ["Street-H MH01", "MH01"], ["Street-H MU71", "MU71"], ["Street-H", "STREET-H"], ["Hiscend-H", "HISCEND"]],
  FARROAD: [["FRD16", "FRD16"], ["FRD26", "FRD26"], ["FRD66", "FRD66"], ["FRD86", "FRD86"]],
  GRIPMASTER: [["G-Push", "G-PUSH", "GPUSH"], ["G-Sport", "G-SPORT"]],
  INVOVIC: [["EL601", "EL601", "EL 601"], ["EL501", "EL501"], ["EL603", "EL603"]],
  MINERVA: [["F205", "F205"], ["Ecospeed 2 SUV", "ECOSPEED 2 SUV"], ["Ecospeed 2 AT", "ECOSPEED 2 AT"], ["Ecospeed 2", "ECOSPEED 2"], ["Ecospeed", "ECOSPEED"], ["E-Speed", "E-SPEED", "ESPEED"], ["Radial 209", "RADIAL 209", "209"], ["Emizero", "EMIZERO"], ["Transporter", "TRANSPORTER"]],
  LUISTONE: [["DK569", "DK569"], ["DK728", "DK728"], ["DK218", "DK218"]],
  DOUBLEKING: [["DK728", "DK728"], ["DK569", "DK569"], ["DK218", "DK218"]],
  KPATOS: [["FM601", "FM601"], ["FM501", "FM501"], ["FM316", "FM316"], ["FM918", "FM918"]],
  ATLANDER: [["Xsport-66", "XSPORT-66", "XSPORT 66", "XSPORT66"], ["AX-77", "AX-77"]],
  TRANSMATE: [["Transenerus Eco", "TRANSENERUS"], ["Transport", "TRANSPORT"]],
  TOURADOR: [["X Comfort", "X COMFORT", "XCOMFORT"], ["X Speed", "X SPEED"], ["X All Climate", "ALL CLIMATE"], ["X Wonder", "X WONDER"]],
  CORVEN: [["Z-108", "Z-108", "Z108"]],
  CROSSLEADER: [["PRTECH DSU02", "DSU02", "PRTECH"], ["DSS01", "DSS01"], ["DSS02", "DSS02"]],
  FATE: [["Prestiva", "PRESTIVA"], ["AR-360 Sentiva", "SENTIVA", "AR-360"], ["Eximia Pininfarina", "EXIMIA"], ["Maxisport 2", "MAXISPORT"], ["Advance AR-550", "AR-550"], ["Range Runner", "RANGE RUNNER"]],
  WATERFALL: [["Eco Dynamic", "ECO DYNAMIC"], ["Snow Hill", "SNOW HILL"]],
  ANSU: [["Opteco A1", "OPTECO"], ["Optego", "OPTEGO"]],
  "GT RADIAL": [["Champiro SX-R", "CHAMPIRO SX-R", "SX-R", "SXR"], ["Champiro FE2", "FE2"]],
};
mergeDict(M_REAL);

/** Segunda leva da auditoria (letras I–Y, 07/11/2026). */
const M_REAL2: Record<string, [string, ...string[]][]> = {
  ITARO: [["MH01", "MH01"], ["Comformax", "COMFORMAX"], ["Sendai", "SENDAI"], ["DL01", "DL01"], ["IT-203", "IT-203", "IT203"]],
  "JK TYRE": [["UX Royale", "UX ROYALE", "ROYALE"], ["Star Trak", "STAR TRAK"], ["Ultima Neo", "ULTIMA NEO"], ["Vectra", "VECTRA"], ["Ranger A/T", "RANGER"]],
  KUMHO: [["Ecowing ES31", "ES31"], ["Ecowing ES01", "ES01"], ["Ecsta PA31", "PA31"], ["Ecsta PS91", "PS91"], ["Solus HS61", "HS61"], ["Crugen HP71", "HP71"]],
  LANDSPIDER: [["Citytraxx G/P", "CITYTRAXX GP", "CITYTRAXX G/P", "CITYTRAXX"], ["Citytraxx H/P", "CITYTRAXX HP"], ["Wildtraxx A/T", "WILDTRAXX"]],
  LANVIGATOR: [["Comfort II", "COMFORT 2", "COMFORT II"], ["Comfort", "COMFORT"], ["Performax", "PERFORMAX"], ["Fastone", "FASTONE"], ["Catchpower Plus", "CATCHPOWER PLUS"]],
  LINGLONG: [["EV", "LINGLONG EV"], ["Comfort Master", "CONFORT MASTER"], ["R666", "R666"], ["Crosswind A/T R666", "R666"]],
  MAGNUM: [["Campione M3", "CAMPIONE M3", "CAMPIONE"]],
  MAMMUT: [["Tusk Eco", "TUSK ECO"], ["Tusk", "TUSK"]],
  MAXXIS: [["AT-980 All Terrain", "AT 980", "AT-980", "AT980"]],
  MAXZEZ: [["Grepower", "GREPOWER"], ["Turbomax", "TURBOMAX", "TURBO MAX"], ["Peakgrip HT", "PEAKGRIP HT", "PEAKGRIP"], ["Maxzes Turbomax", "MAXZES TURBOMAX"]],
  MAZZINI: [["Falconer F1", "FALCONER F1", "FALCONER"], ["Eco607", "ECO607"], ["Giantsaver", "GIANTSAVER"]],
  MILEKING: [["Runspirit", "RUNSPIRIT"], ["MK668", "MK668"]],
  MILEVER: [["MA352", "MA352"], ["MA349", "MA349"], ["MP071", "MP071"], ["MA358", "MA358"]],
  MIRAGE: [["MR-163", "MR-163", "MR163"]],
  ONYX: [["NY-806", "NY-806", "NY 806", "NY806"], ["NY-805", "NY-805", "NY 805", "NY805"]],
  OVATION: [["VI-388", "VI-388", "VI 388", "VI388"], ["VI-682", "VI-682", "VI682"], ["V-02", "V-02 VAN"], ["Ecovision VI-686", "VI-686", "ECOVISION"], ["VI-286 HT", "VI-286"]],
  PIRELLI: [["P Zero", "P-ZERO"], ["Cinturato P6", "CINTURATO P6", "P6"]],
  PRIMETRAC: [["Tourstar H06-2", "H06-2", "H06"], ["Tourstar", "TOURSTAR"]],
  PRINX: [["Xnex Sport EV", "XNEX SPORT EV"], ["Xnex Sport", "XNEX SPORT", "XNEX"], ["Xlab Comfort EV", "XLAB COMFORT EV", "XLAB"], ["Hicountry HA1", "HA1"], ["Hicountry HA2", "HA2"], ["Hicountry HM1", "HM1"], ["Hicity HH1", "HH1", "HICITY"], ["Hicity HH2", "HH2"], ["Hicity HH3", "HH3"], ["Hiracer HZ2", "HZ2", "HIRACER"], ["Hiracer HZ1", "HZ1"], ["Hilander HP1", "HP1", "HILANDER"]],
  RADAR: [["Renegade R/T", "RENEGADE RT", "RENEGADE R/T", "RADAR RT"], ["Renegade A/T", "RENEGADE AT", "RENEGADE A/T"], ["Renegade", "RENEGADE"], ["Dimax", "DIMAX"], ["Rivera", "RIVERA"], ["RPX800", "RPX800"]],
  ROADCRUZA: [["RA1100 A/T", "RA1100 AT", "RA1100 A/T", "RA1100 ALL TERRAIN"], ["RA1100", "RA1100"], ["RA3200", "RA3200"], ["RA510", "RA510"]],
  ROADKING: [["Argos", "ARGOS"], ["RK109", "109"]],
  ROADWING: [["RW-AT772", "RW-AT772", "AT772"], ["RW581", "RW581"], ["RW587", "RW587"], ["RW 02", "RW 02", "RW02"]],
  ROVELO: [["RHP-A68", "RHP-A68", "RHP A68", "RHPA68"], ["RPX-988", "RPX-988"], ["RPX-688", "RPX-688"], ["Road Quest HT", "ROAD QUEST"]],
  SAFERICH: [["FRC16", "FRC16"], ["FRC26", "FRC26"], ["FRC66", "FRC66"], ["FRC86", "FRC86"]],
  SENTURY: [["Qirin 990", "QIRIN 990"], ["Qirin 996", "QIRIN 996"], ["Qirin", "QIRIN"], ["Crossover", "CROSSOVER"]],
  SPEEDMAX: [["HH301", "HH301"], ["SPM203", "SPM203"], ["PRTECH DSU02", "DSU02", "PRTECH"], ["Neomax", "NEOMAX"], ["VT Max", "VT MAX"], ["Street-H MH01", "STREET-H MH01", "STREET H MH01", "MH01"], ["FRD16", "FRD16"], ["Drivemax Van V10", "DRIVEMAX", "V10"]],
  SUNFULL: [["SF-600", "SF-600", "SF 600", "SF600"]],
  SUNNY: [["NP226", "NP226"], ["SN600", "SN600"], ["SN3630", "SN3630"], ["NA305", "NA305"]],
  SUNSET: [["All-Terrain T/A", "ALL-TERRAIN T/A", "ALL-TERRAIN", "ALL TERRAIN", "ALL-TERRAINT"], ["Enzo G1", "ENZO G1"], ["Enzo B2", "ENZO B2"], ["Enzo B1", "ENZO B1"], ["Enzo", "ENZO"], ["Over Cargo B3", "OVER CARGO"], ["Venttura HP B1", "VENTTURA"]],
  SUZUKA: [["Ignite Nexx", "IGNITE NEXX"], ["Ignite", "IGNITE"]],
  TOYO: [["Proxes R888R", "R888R"], ["DRB", "DRB"]],
  TRACMAX: [["X-Privilo H/T", "X-PRIVILO H/T", "PRIVILO H/T", "PRIVILO HT"], ["X-Privilo TX5", "X-PRIVILO TX5", "PRIVILO TX5", "TX5"], ["X-Privilo TX3", "X-PRIVILO TX3", "PRIVILO TX3", "TX3"], ["X-Privilo TX1", "X-PRIVILO TX1", "TX1"], ["X-Privilo RS01", "X-PRIVILO RS01", "PRIVILO RS01", "RS01"], ["X-Privilo A/T", "X-PRIVILO A/T", "PRIVILO A/T"], ["X-Privilo", "X-PRIVILO", "PRIVILO"]],
  TRANSMATE: [["Transerenus Eco", "TRANSERENUS"]],
  TRAZANO: [["Triton T-118", "T-118", "T118", "TRITON"], ["SA07", "SA07"]],
  TRIANGLE: [["TE307", "TE307"]],
  "VENOM POWER": [["Terra Hunter X/T", "TERRA HUNTER X/T", "X/T"], ["Terra Hunter R/T", "TERRA HUNTER R/T"], ["Terra Hunter", "TERRA HUNTER"], ["XT2", "XT2"], ["Ragnarok M/T", "RAGNAROK"]],
  WANLI: [["SP226", "SP226"], ["SP022", "SP022"], ["SU306 EV", "SU306"], ["SU011 A/T", "SU011"]],
  WESTLAKE: [["SL399 A/T", "SL399"], ["SL378", "SL378"]],
  XBRI: [["Sportline C1", "SPORTLINE C1"], ["Sportline C2", "SPORTLINE C2"], ["Sportline", "SPORTLINE"], ["Premium F7", "PREMIUM F7", "F7"], ["Premium F8", "PREMIUM F8", "F8"], ["Fastway A3", "FAST WAY A3", "FASTWAY A3"]],
  YOKOHAMA: [["Geolandar G91AV", "G91AV", "G91", "GEOLANDER G91"], ["Aspec A349", "A349A", "A349"]],
  NEXEN: [["Roadian A/T Pro RA8", "RA8"]],
  DRC: [["D668", "D668"], ["D669", "D669"], ["D205", "D205"]],
  ATLAS: [["AS350", "AS350"], ["AS380", "AS380"]],
};
mergeDict(M_REAL2);
/** Junta um complemento em M: nome já existente ganha os apelidos novos; nome novo entra no fim. Depois ordena cada marca
 *  do nome mais longo para o mais curto, para o específico ("Scorpion Verde All Season") casar antes do genérico ("Scorpion"). */
function mergeDict(extra: Record<string, [string, ...string[]][]>) {
  for (const [b, list] of Object.entries(extra)) {
    if (!list.length) continue;
    const cur = M[b] || (M[b] = []);
    for (const e of list) { const hit = cur.find((x) => x[0].toUpperCase() === e[0].toUpperCase()); if (hit) { for (const a of e.slice(1)) if (!hit.includes(a)) hit.push(a); } else cur.push(e); }
    
  }
}

const SPEC = /\b(\d{2,3}(?:\/\d{2,3})?)\s*([A-Z]|ZR)\b/; // índice de carga/velocidade: 88H, 103/100R
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9/+'\-\s]/g, " ").replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*");

export type ModelName = { brand: string; model: string; spec: string; extra: string; known: boolean };

/** Nome canônico a partir da marca e do título do anúncio. */
export function canonicalModel(brand: string | null | undefined, title: string, size?: string): ModelName {
  const b = String(brand || "").toUpperCase();
  const t = norm(title);
  const spec = (SPEC.exec(t.replace(/\b\d{3}\/\d{2}\s*Z?R?\s*\d{2}C?\b/g, " ").replace(/\bARO\s*\d{2}\b/g, " ")) || [])[0] || ""; // "Aro 15 G-Push" não é índice "15 G"
  const flags = [/\bXL\b|EXTRA LOAD/.test(t) ? "XL" : "", /RUN\s*FLAT|\bRFT\b|\bROF\b/.test(t) ? "Run Flat" : "", /\bLT\b/.test(t) && !/\bLTX\b/.test(t) ? "LT" : ""].filter(Boolean).join(" ");
  const list = M[b] || [];
  // Ordem do dicionário: o específico vem antes do genérico ("Ecopia EP150" antes de "Ecopia"); qualquer apelido casa.
  // Entre todos os apelidos que casam, vence o mais longo ("POWERCONTACT 2" ganha de "POWERCONTACT"; "CSC-701" de "SPORTCAT"
  // só se for mais longo — por isso o específico também leva o apelido completo, "SPORTCAT CSC-701").
  let best: { name: string; len: number } | null = null;
  for (const [name, ...aliases] of list) for (const a of aliases) {
    if (a.length > (best?.len ?? 0) && new RegExp(`(?:^|[^A-Z0-9])${esc(a)}(?=$|[^A-Z0-9])`).test(t)) best = { name, len: a.length };
  }
  if (best) return { brand: b, model: best.name, spec, extra: flags, known: true };
  // Modelos do dicionário de marcas (src/data/brands.json), quando o dicionário de apelidos acima não cobre.
  for (const name of [...(BY_BRAND[b]?.models || [])].sort((x, y) => y.length - x.length)) {
    if (new RegExp(`(?:^|[^A-Z0-9])${esc(norm(name))}(?=$|[^A-Z0-9])`).test(t)) return { brand: b, model: name, spec, extra: flags, known: true };
  }
  // fallback: tira medida, "pneu", kit, aro, marca, índice e carros; capitaliza o que sobrar
  let rest = t
    .replace(/\b\d{3}\s*[/ ]\s*\d{2}\s*Z?R?\s*\d{2}C?\b/g, " ").replace(/\bR\s?\d{2}\b/g, " ").replace(/\bARO\s*\d{2}\b/g, " ")
    .replace(/\bPNEUS?\b|\bKIT\b|\bJOGO\b|\bJG\b|\bCOMBO\b|\bUNID(?:ADES?)?\b|\bUN\b|\bDE\b|\bCOM\b|\bPARA\b|\bC\/\b|\bNOVO\b|\bORIGINAL\b|\bPROMOCAO\b|\bOFERTA\b|\bREMOLD\b/g, " ")
    .replace(SPEC, " ").replace(/\bXL\b|EXTRA LOAD|RUN\s*FLAT/g, " ").replace(/\b\d\b/g, " ");
  if (b) rest = rest.replace(new RegExp(`\\b${esc(b)}\\b`, "g"), " ");
  for (const a of BY_BRAND[b]?.aliases || []) rest = rest.replace(new RegExp(`\\b${esc(norm(a))}\\b`, "g"), " ");
  rest = rest.replace(/\b(BF\s+GOODRICH|B\.?F\.?\s*GOODRICH)\b/g, " ").replace(/\b(LT|TL|TT|P|XL|RF|FR|T\/A|TA|A\/T|H\/T|M\/T)\b/g, " "); // prefixos de construção, não modelo
  rest = rest.replace(/\b\d{2,3}\/\d{2,3}[A-Z]?\b/g, " ").replace(/\bR?\d{2}C\b/g, " ").replace(/\b\d{1,2}\s*PR\b|\b\d\s*LONAS\b|\bZR\d{2}\b|\b\d{3}\s+\d{2}\s+\d{2}\b/g, " ") // 106/104R, R16C, 8PR, 8 lonas, ZR17, "175 70 13"
    .replace(/\b(PASSEIO|RADIAL|CARRO|CARROS|CAMINHONETE|CAMINHONETES|UTILITARIO|VAN|SUV|CARGA|INDICE|VELOCIDADE|ULTIMAS|UNIDADES|ASFALTO|RUNFLAT|RUN|FLAT|LINHA|LETRA|LETRAS|BRANCA|BRANCAS|FAIXA|PREMIUM|CERTIFICADO|BORRACHA|SILENCIOSO|ADERENCIA|SEGURA|EM|DIANTE|ANOS|E|O|A|RO|KM\/H|KG|TIRE|TIRES|TYRE|PNEUMATICO|4X|2X|X|PAR|OWL|ASSIMETRICO|ASIMETRICO|ALTA|PERFORMANCE|USO|MISTO|ELETRICOS|HIBRIDOS|IND|SL|HT|AT|MT|LONAS|HEAVY|DUTY|P\/|C)\b/g, " ")
    .replace(/\b(TOYOTA|HILUX|LAND|FIAT|SIENA|FIORINO|DOBLO|RENAULT|CAPTUR|MASTER|FORD|ESCORT|VW|VOLKSWAGEN|GOLF|JEEP|COMPASS|MERCEDES|CLASSE|KIA|CERATO|SORENTO|EQUINOX|BYD|DOLPHIN|MINI|CLIO|JIMNY|OROCH|TRITON|GM|CHEVROLET|HONDA|HYUNDAI|NISSAN|PEUGEOT|CITROEN|3008|TERA)\b/g, " ").replace(/\b(19|20)\d{2}\b/g, " ").replace(/\b\d{7,}\b/g, " ").replace(/[-,+]/g, " ");
  rest = rest.replace(/\b(ONIX|HB20|POLO|GOL|SANDERO|LOGAN|ETIOS|PRISMA|COROLLA|CIVIC|CRETA|KICKS|TRACKER|HILUX|S10|RANGER|AMAROK|STRADA|TORO|ARGO|MOBI|UNO|PALIO|KA|FIESTA|FOCUS|CRUZE|COBALT|SPIN|VERSA|MARCH|FIT|CITY|HRV|HR-V|WRV|COMPASS|RENEGADE|DUSTER|KWID|CELTA|CLASSIC|SIENA|PUNTO|FOX|VOYAGE|SAVEIRO|VIRTUS|JETTA|TIGUAN|T-CROSS|NIVUS|TAOS|YARIS|SW4|PAJERO|L200|FRONTIER|CAPTUR|2008|208|C3|C4|208|AIRCROSS|NIVUS)\b/g, " ");
  rest = rest.replace(/\b\d{4}\b/g, " ").replace(/\b(RAM|S\s?10|HEAVY|DUTY|DAILY|IVECO|SPRINTER|PAJERO|AMAROK|FRONTIER|RANGER|HILUX|STRADA|DOBLO|JIMNY|CAPTUR|MASTER|KICKS|COROLLA|SANDERO|ESCORT|SIENA|LAND|CRUISER)\b/g, " ").replace(/\b\d+\s*LONAS\b/g, " ");
  rest = rest.replace(/\s+/g, " ").trim();
  // Sobrou só índice de velocidade, número solto ou letra ("H", "14", "S 10 T")? Então o título não diz o modelo.
  const words = rest.split(" ").filter((w) => w.length > 2 || /^[A-Z]\d$/.test(w));
  const model = words.length ? words.slice(0, 3).map((w) => (/^[A-Z]{1,2}\d|^\d/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase())).join(" ") : "modelo não identificado";
  return { brand: b, model, spec, extra: flags, known: false };
}

/** Chave de agrupamento: marca + modelo canônico (sem índice/flags). */
export const modelKeyOf = (brand: string | null | undefined, title: string) => { const m = canonicalModel(brand, title); return `${m.brand || "?"}|${m.model.toLowerCase()}`; };

/** Texto de exibição: "Cinturato P1 88H XL". */
export const modelLabel = (m: ModelName) => [m.model, m.spec, m.extra].filter(Boolean).join(" ");
