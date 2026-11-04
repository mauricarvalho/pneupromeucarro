/** Silhuetas em vista lateral (frente à direita), viewBox 0 0 240 100, eixo das rodas em y=70.
 *  Desenhadas a partir das proporções reais (entre-eixos, altura do capô, inclinação do para-brisa, vão livre).
 *  body: carroceria fechada; glass: vidros; lines: portas, para-choques, maçaneta; wheels: centros; r0: raio padrão do pneu. */
export type Kind = "hatch_compacto" | "hatch_medio" | "sedan_compacto" | "sedan_medio" | "suv_compacto" | "suv_medio" | "suv_grande" | "picape_compacta" | "picape_media" | "picape_grande" | "furgao" | "minivan";
export type Body = { body: string; glass: string; lines: string; wheels: [number, number]; r0: number; label: string };

export const BODIES: Record<Kind, Body> = {
  hatch_compacto: {
    label: "hatch compacto",
    body: "M42 72 V54 C42 46 44 38 50 30 C56 23 64 20 76 20 L132 20 C146 20 156 26 166 38 L178 47 L196 49 C202 50 204 54 204 60 V70 C204 74 201 75 198 75 H46 C43 75 42 73 42 72 Z",
    glass: "M48 46 C50 36 56 27 66 25 L76 24 L112 24 V46 Z M118 46 V24 L132 24 C142 24 150 30 158 39 L164 46 Z",
    lines: "M118 46 V62 M44 62 H202 M126 50 h10 M196 49 l4 10 M166 38 l-4 -2",
    wheels: [68, 172], r0: 12.5,
  },
  hatch_medio: {
    label: "hatch médio",
    body: "M32 72 V52 C32 44 34 36 40 28 C46 21 56 18 70 18 L136 18 C150 18 160 24 170 36 L184 46 L204 48 C210 49 212 53 212 59 V70 C212 74 209 75 206 75 H36 C33 75 32 73 32 72 Z",
    glass: "M38 44 C40 34 46 25 58 23 L70 22 L112 22 V44 Z M118 44 V22 L136 22 C146 22 154 28 162 37 L170 44 Z",
    lines: "M118 44 V61 M34 61 H210 M126 48 h10 M170 36 l-4 -2",
    wheels: [62, 178], r0: 13.5,
  },
  sedan_compacto: {
    label: "sedã compacto",
    body: "M20 72 V54 C20 48 24 45 30 44 L62 42 C70 29 80 22 94 21 L134 20 C148 20 158 26 168 38 L182 46 L208 48 C214 49 216 53 216 59 V70 C216 74 213 75 210 75 H24 C21 75 20 73 20 72 Z",
    glass: "M66 42 C74 31 82 25 94 25 L116 25 V42 Z M122 42 V25 L134 25 C144 25 152 30 160 38 L166 42 Z",
    lines: "M122 42 V61 M22 61 H214 M130 47 h10 M62 42 L36 43",
    wheels: [56, 180], r0: 13.5,
  },
  sedan_medio: {
    label: "sedã médio",
    body: "M12 72 V54 C12 48 16 45 22 44 L60 41 C70 27 82 20 98 19 L138 18 C152 18 164 24 176 36 L190 45 L218 47 C224 48 226 52 226 58 V70 C226 74 223 75 220 75 H16 C13 75 12 73 12 72 Z",
    glass: "M64 41 C74 29 84 23 98 23 L120 23 V41 Z M126 41 V23 L138 23 C150 23 158 28 168 37 L174 41 Z",
    lines: "M126 41 V61 M14 61 H224 M134 46 h10 M60 41 L28 43",
    wheels: [52, 188], r0: 14,
  },
  suv_compacto: {
    label: "SUV compacto",
    body: "M30 70 V44 C30 36 32 28 38 22 C44 16 54 14 68 14 L136 14 C150 14 160 20 170 30 L182 38 L204 41 C210 42 212 46 212 52 V68 C212 72 209 73 206 73 H34 C31 73 30 71 30 70 Z",
    glass: "M36 38 C38 28 44 20 56 19 L68 18 L112 18 V38 Z M118 38 V18 L136 18 C146 18 154 24 162 32 L168 38 Z",
    lines: "M118 38 V57 M32 57 H210 M126 42 h10 M66 11 H136 M170 30 l-4 -2",
    wheels: [62, 178], r0: 15,
  },
  suv_medio: {
    label: "SUV médio",
    body: "M22 70 V42 C22 32 24 24 30 17 C36 11 48 10 64 10 L140 10 C156 10 166 16 178 28 L190 36 L212 39 C218 40 220 44 220 50 V68 C220 72 217 73 214 73 H26 C23 73 22 71 22 70 Z",
    glass: "M28 36 C30 24 36 15 50 14 L64 14 L114 14 V36 Z M120 36 V14 L140 14 C152 14 160 21 170 30 L174 36 Z",
    lines: "M120 36 V56 M24 56 H218 M128 40 h10 M62 7 H140 M178 28 l-4 -2",
    wheels: [58, 184], r0: 16,
  },
  suv_grande: {
    label: "SUV grande",
    body: "M16 70 V38 C16 28 18 20 24 13 C30 7 42 6 60 6 L142 6 C158 6 170 12 182 24 L194 32 L218 35 C224 36 226 40 226 46 V68 C226 72 223 73 220 73 H20 C17 73 16 71 16 70 Z",
    glass: "M22 32 C24 20 30 11 46 10 L60 10 L114 10 V32 Z M120 32 V10 L142 10 C154 10 164 17 174 26 L178 32 Z",
    lines: "M120 32 V54 M18 54 H224 M128 36 h10 M58 3 H142 M182 24 l-4 -2",
    wheels: [54, 186], r0: 17,
  },
  picape_compacta: {
    label: "picape compacta",
    body: "M14 70 V42 C14 38 17 36 21 36 H106 L112 35 C118 24 126 18 136 17 L156 16 C166 16 174 22 182 32 L190 40 L212 43 C218 44 220 48 220 54 V68 C220 72 217 73 214 73 H18 C15 73 14 71 14 70 Z",
    glass: "M118 35 C124 25 130 21 136 21 L152 21 V35 Z M158 35 V21 L156 21 C164 21 170 26 176 33 L178 35 Z",
    lines: "M108 36 V70 M16 40 H106 M16 58 H218 M158 35 V56 M164 41 h8",
    wheels: [50, 184], r0: 14,
  },
  picape_media: {
    label: "picape média (cabine dupla)",
    body: "M10 70 V34 C10 30 13 28 17 28 H88 L92 27 C100 14 108 9 118 8 L164 7 C174 7 182 13 190 24 L198 32 L220 36 C226 37 228 41 228 47 V68 C228 72 225 73 222 73 H14 C11 73 10 71 10 70 Z",
    glass: "M98 27 C104 16 110 12 118 12 L138 12 V27 Z M144 27 V12 L164 12 C172 12 178 17 184 26 L186 27 Z",
    lines: "M90 28 V70 M12 32 H88 M12 54 H226 M144 27 V52 M152 34 h8 M198 32 l4 10",
    wheels: [48, 190], r0: 17,
  },
  picape_grande: {
    label: "picape grande",
    body: "M6 70 V30 C6 26 9 24 13 24 H84 L88 23 C96 10 104 5 114 4 L164 3 C176 3 184 9 192 20 L200 28 L224 32 C230 33 232 37 232 43 V68 C232 72 229 73 226 73 H10 C7 73 6 71 6 70 Z",
    glass: "M94 23 C100 12 106 8 114 8 L136 8 V23 Z M142 23 V8 L164 8 C174 8 180 13 186 22 L188 23 Z",
    lines: "M86 24 V70 M8 28 H84 M8 52 H230 M142 23 V50 M150 30 h8 M200 28 l4 10",
    wheels: [44, 194], r0: 18.5,
  },
  furgao: {
    label: "furgão",
    body: "M20 70 V28 C20 20 26 16 34 16 H150 C162 16 170 22 178 32 L198 46 C206 50 208 54 208 60 V68 C208 72 205 73 202 73 H24 C21 73 20 71 20 70 Z",
    glass: "M150 20 C160 20 166 26 172 34 L184 44 H150 Z M136 20 H146 V44 H136 Z",
    lines: "M134 20 V70 M22 60 H206 M22 24 H132 M40 40 h8",
    wheels: [56, 178], r0: 14,
  },
  minivan: {
    label: "minivan",
    body: "M22 70 V42 C22 32 24 22 30 15 C36 9 48 8 64 8 L142 8 C156 8 166 14 176 26 L190 38 L208 42 C214 43 216 47 216 53 V68 C216 72 213 73 210 73 H26 C23 73 22 71 22 70 Z",
    glass: "M28 36 C30 24 36 13 50 12 L64 12 L104 12 V36 Z M110 36 V12 L142 12 C152 12 160 19 168 28 L172 36 Z",
    lines: "M110 36 V56 M24 56 H214 M118 42 h10 M176 26 l-4 -2",
    wheels: [60, 180], r0: 14.5,
  },
};

const RULES: [Kind, RegExp][] = [
  ["picape_grande", /f-?250|f-?350|silverado|\bram\b|1500|2500|3500|titan|tundra|sierra/i],
  ["picape_media", /hilux|s-?10|ranger|amarok|l200|triton|frontier|navara|gladiator|maverick|tacoma/i],
  ["picape_compacta", /strada|saveiro|montana|toro|oroch|rampage|ram 700|courier|hoggar|fiorino pick/i],
  ["furgao", /fiorino|kangoo|partner|berlingo|expert|jumpy|ducato|master|sprinter|boxer|jumper|daily|transit|\bhr\b|k2500|bongo|scudo|vito|express/i],
  ["minivan", /spin|doblo|doblò|zafira|livina|grand livina|carnival|sharan|touran|meriva|idea|xsara picasso|picasso|scenic|caravan|odyssey|sienna|stepway|sandero stepway|practivan|parati|weekend|palio weekend|grand siena/i],
  ["suv_grande", /sw4|pajero(?! tr4)|land cruiser|prado|fortuner|trailblazer|tahoe|expedition|q7|q8|x5|x7|gle|gls|discovery|range rover(?! evoque)|defender|commander|grand cherokee|wrangler|bronco(?! sport)|sorento|santa fe|palisade|telluride|h9|tank|lx|gx|sequoia|4runner|patrol|armada|yukon|suburban|everest/i],
  ["suv_medio", /compass|tucson|sportage|tiguan|taos|rav4|cr-v|crv|corolla cross|equinox|territory|haval h6|h6|tiggo 7|tiggo 8|song plus|song|tan|q5|x3|glc|evoque|outlander|eclipse cross|xc40|xc60|forester|outback|cx-5|cx-30|kuga|escape|edge|tr4|pajero tr4|jolion|captiva|c5 aircross|3008|5008|seltos|niro|tucson|ix35|kadjar|koleos|x-trail|xtrail|duster|renegade|bronco sport|grand vitara/i],
  ["suv_compacto", /creta|t-cross|tcross|kicks|hr-v|hrv|wr-v|wrv|tracker|nivus|pulse|fastback|kardian|dolphin mini|yuan|tiggo 5|tiggo 3|tiggo 2|ecosport|captur|crossfox|2008|c3 aircross|c4 cactus|magnite|jimny|vitara|ignis|q3|x1|gla|cla|xc|stonic|soul|venue|bayon|kona|juke|arona|ateca|cx-3|hb20x|onix activ|argo trekking|mobi way|polo track|sandero cross/i],
  ["sedan_medio", /corolla(?! cross)|civic|camry|accord|fusion|cruze(?! sport)|focus sedan|passat|jetta|a4|a6|a3 sedan|série 3|serie 3|320|330|c180|c200|c-class|classe c|classe e|e-class|model 3|model s|es|is|altima|maxima|sentra|cerato|k5|optima|elantra|azera|sonata|lancer|fluence|c4 lounge|408|508|vectra|astra sedan|linea|marea|bora|arrizo 6|arrizo 8|mazda3|mazda6|legacy|impreza sedan|chrysler 300|charger|stilo/i],
  ["sedan_compacto", /virtus|cronos|onix plus|hb20s|prisma|cobalt|versa|city(?! hatch)|yaris sedan|logan|voyage|siena(?! weekend)|grand siena|polo sedan|classic|ka sedan|ka\+|ka plus|etios sedan|fiesta sedan|corsa sedan|astra sedan|fit sedan|rio sedan|accent|c3 sedan|208 sedan|206 sedan|arrizo 5|i30 sedan|sandero sedan|symbol|clio sedan|zafira|celta sedan|prisma|neon|focus sedan/i],
  ["hatch_medio", /golf|focus(?! sedan)|i30|a3(?! sedan)|a1|mini|118|120|classe a|a-class|c4(?! lounge| cactus)|308|307|astra(?! sedan)|bravo|stilo|cruze sport|impreza|mazda3 hatch|civic hatch|leaf|bolt|e-208|id\.3|dolphin(?! mini)|lancer sportback|megane|veloster|elantra gt|pulse|polo gti/i],
  ["hatch_compacto", /./],
];
export const kindOf = (name: string): Kind => RULES.find(([, re]) => re.test(name))?.[0] || "hatch_compacto";
