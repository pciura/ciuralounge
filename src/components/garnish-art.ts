import type { Fruit, GarnishKind } from "@/lib/garnish";

/**
 * The drawings for the garnish guides, as SVG markup (our own art, gold-line style).
 * Each has three groups, gg-ph1..3, shown one after another in a 12-second loop.
 * Moves come from the gg-* keyframes in globals.css: `go(name, step, vars)` starts one in step 1, 2 or 3.
 */
const GOLD = "#D1AE68";
const TEXT = "#F1E8D6";
const SKIN = "#E8CFAE";
const C: Record<Fruit, { peel: string; dark: string; flesh: string }> = {
  lime: { peel: "#7FAF4A", dark: "#4E7A2A", flesh: "#C8E07A" },
  lemon: { peel: "#E8C84A", dark: "#A88A22", flesh: "#F4E58A" },
  orange: { peel: "#E0A458", dark: "#B87A2E", flesh: "#F2C27A" },
  grapefruit: { peel: "#E89A6A", dark: "#B0603A", flesh: "#F0A090" },
};

const go = (name: string, step: 1 | 2 | 3, vars = "", offset = 0) =>
  `style="animation:gg-${name} 12s ${(step - 1) * 4 + offset}s infinite both;${vars}"`;

const board = `<rect x="30" y="150" width="260" height="14" rx="5" fill="#5A3E28" stroke="#3E2A1B"/>`;
const knifeV = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M-3 -78 h6 v22 h-6z" fill="${GOLD}"/><path d="M-6 -56 h12 l-2 52 l-4 8 l-4 -8 z" fill="#D8D2C4" stroke="#8B857A" stroke-width="1"/></g>`;
const knifeH = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M-88 -3 h26 v6 h-26z" fill="${GOLD}"/><path d="M-62 -6 h56 l8 6 l-8 6 h-56 z" fill="#D8D2C4" stroke="#8B857A" stroke-width="1"/></g>`;
const rocks = (x: number, y: number, drink = "rgba(224,164,88,0.35)") =>
  `<path d="M${x - 46} ${y - 50} h92 l-8 78 h-76 z" fill="rgba(241,232,214,0.04)" stroke="${GOLD}" stroke-width="2" stroke-linejoin="round"/><path d="M${x - 42} ${y - 30} h84 l-6 54 h-72 z" fill="${drink}"/><rect x="${x - 26}" y="${y - 18}" width="30" height="28" rx="4" fill="none" stroke="rgba(241,232,214,0.35)" stroke-width="1.5"/>`;
const coupe = (x: number, y: number, drink = "rgba(230,214,160,0.25)") =>
  `<path d="M${x - 70} ${y - 40} h140 c0 40 -32 62 -70 62 s-70 -22 -70 -62 z" fill="rgba(241,232,214,0.04)" stroke="${GOLD}" stroke-width="2" stroke-linejoin="round"/><path d="M${x - 66} ${y - 32} h132 c-4 30 -30 50 -66 50 s-62 -20 -66 -50 z" fill="${drink}"/><path d="M${x} ${y + 22} v44 M${x - 30} ${y + 66} h60" stroke="${GOLD}" stroke-width="2" stroke-linecap="round"/>`;
const highball = (x: number, y: number) =>
  `<path d="M${x - 34} ${y - 80} h68 l-4 132 h-60 z" fill="rgba(241,232,214,0.04)" stroke="${GOLD}" stroke-width="2" stroke-linejoin="round"/><path d="M${x - 32} ${y - 56} h64 l-3 106 h-58 z" fill="rgba(200,224,122,0.18)"/><path d="M${x + 12} ${y - 110} l-6 150" stroke="${TEXT}" stroke-width="5" stroke-linecap="round" opacity="0.7"/>`;
const sparkle = (x: number, y: number, step: 1 | 2 | 3) =>
  `<path d="M${x} ${y} l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z" fill="${GOLD}" ${go("sparkle", step, "transform-origin:50% 50%")}/>`;
const side = (x: number, y: number, f: Fruit, rx = 70, ry = 34) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${C[f].peel}" stroke="${C[f].dark}" stroke-width="2"/><ellipse cx="${x}" cy="${y - ry * 0.3}" rx="${rx * 0.7}" ry="${ry * 0.3}" fill="rgba(255,255,255,0.16)"/>`;
const face = (f: Fruit, r = 30) => {
  let seg = "";
  for (let a = 0; a < 8; a++) {
    const t = (a * Math.PI) / 4;
    seg += `<path d="M0 0 L${(r * 0.84 * Math.cos(t)).toFixed(1)} ${(r * 0.84 * Math.sin(t)).toFixed(1)}" stroke="#FBF6E4" stroke-width="1.6"/>`;
  }
  return `<circle r="${r}" fill="${C[f].peel}" stroke="${C[f].dark}" stroke-width="2"/><circle r="${(r * 0.86).toFixed(1)}" fill="${C[f].flesh}"/>${seg}<circle r="3" fill="#FBF6E4"/>`;
};
/** Trim both ends off a fruit lying on the board (step 1). */
const trimEnds = (f: Fruit) =>
  `${board}${side(160, 114, f)}
<g ${go("away", 1, "--tx:-22px;--tr:-20deg", 0.9)}><path d="M90 96 q-8 18 0 36 q-10 -18 0 -36z" fill="${C[f].peel}" stroke="${C[f].dark}" stroke-width="2"/></g>
<g ${go("away", 1, "--tx:22px;--tr:20deg", 2.1)}><path d="M230 96 q8 18 0 36 q10 -18 0 -36z" fill="${C[f].peel}" stroke="${C[f].dark}" stroke-width="2"/></g>
<g ${go("chop", 1, "", 0.3)}>${knifeV(100, 140)}</g><g ${go("chop", 1, "", 1.5)}>${knifeV(220, 140)}</g>`;
const ph = (n: 1 | 2 | 3, body: string) => `<g class="gg-ph${n}">${body}</g>`;

function twist(f: Fruit) {
  const c = C[f];
  const wave = (y: number, dir: 1 | -1) => {
    let d = `M70 ${y}`;
    for (let i = 0; i < 11; i++) d += ` q8 ${-8 * dir} 16 0 q0 0 0 0`;
    return d;
  };
  const drops = Array.from({ length: 5 }, (_, i) => `<circle cx="${144 + i * 9}" cy="64" r="2.2" fill="#F6E2A8" ${go("drip", 3, `--tx:${(i - 2) * 5}px;--ty:40px`, i * 0.1)}/>`).join("");
  return [
    ph(
      1,
      `<circle cx="120" cy="104" r="58" fill="${c.peel}" stroke="${c.dark}" stroke-width="2"/><circle cx="120" cy="104" r="58" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="10" stroke-dasharray="2 9"/>
<rect x="236" y="58" width="22" height="92" rx="10" fill="${c.peel}" stroke="${c.dark}" stroke-width="1.5" ${go("grow", 1, "transform-origin:50% 0")}/>
<g ${go("move", 1, "--fy:-46px;--ty:40px")}><path d="M174 84 v24" stroke="${TEXT}" stroke-width="3" stroke-linecap="round"/><path d="M174 84 l16 12 M174 108 l16 -12 M190 96 h30" stroke="${GOLD}" stroke-width="5" stroke-linecap="round" fill="none"/></g>`,
    ),
    ph(
      2,
      `${board}<rect x="70" y="82" width="180" height="30" fill="${c.peel}" stroke="${c.dark}" stroke-width="1.5"/>
<path d="${wave(82, 1)} L250 82 Z" fill="${c.peel}" stroke="${c.dark}" stroke-width="1.5" ${go("away", 2, "--ty:30px;--tr:6deg", 0.6)}/>
<path d="${wave(112, -1)} L250 112 Z" fill="${c.peel}" stroke="${c.dark}" stroke-width="1.5" ${go("away", 2, "--ty:30px;--tr:-6deg", 1.8)}/>
<path d="M66 82 L254 82 L244 112 L76 112 Z" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="5 4" ${go("appear", 2, "", 1.6)}/>
<g ${go("move", 2, "--fx:-150px;--tx:150px")}>${knifeH(160, 80)}</g>`,
    ),
    ph(
      3,
      `${rocks(160, 150)}<g ${go("move", 3, "--ty:70px;--tr:60deg", 1.6)}><g ${go("squeeze", 3, "transform-origin:50% 50%")}><path d="M114 50 L206 50 L200 66 L120 66 Z" fill="${c.peel}" stroke="${c.dark}" stroke-width="1.5"/></g></g>
<circle cx="108" cy="58" r="9" fill="${SKIN}"/><circle cx="212" cy="58" r="9" fill="${SKIN}"/>${drops}`,
    ),
  ];
}

function wheel(f: Fruit) {
  return [
    ph(1, trimEnds(f)),
    ph(
      2,
      `${board}${side(130, 114, f)}<g ${go("chop", 2, "", 0.4)}>${knifeV(150, 140)}</g>
<g transform="translate(200 108)"><g ${go("move", 2, "--fx:-50px;--tx:20px;transform-origin:50% 50%", 1.2)}><g ${go("appear", 2, "", 0.4)}>${face(f)}</g></g></g>`,
    ),
    ph(
      3,
      `${coupe(230, 120)}<g transform="translate(110 86)"><g ${go("move", 3, "--tx:70px;--ty:26px;--tr:-12deg", 1.6)}>${face(f, 32)}<path d="M0 0 L0 32" stroke="#15110E" stroke-width="3" stroke-dasharray="34" ${go("draw", 3, "--len:34")}/></g></g>`,
    ),
  ];
}

function wedge(f: Fruit) {
  const c = C[f];
  const half = (x: number) => `<path d="M${x - 64} 116 a64 30 0 0 1 128 0 z" fill="${c.flesh}" stroke="${c.dark}" stroke-width="2"/><path d="M${x - 64} 116 a64 30 0 0 1 128 0" fill="none" stroke="${c.peel}" stroke-width="6"/>`;
  const wedgeShape = `<path d="M-30 0 a30 18 0 0 1 60 0 z" fill="${c.flesh}" stroke="${c.dark}" stroke-width="2"/><path d="M-30 0 a30 18 0 0 1 60 0" fill="none" stroke="${c.peel}" stroke-width="5"/>`;
  return [
    ph(
      1,
      `${board}<g ${go("move", 1, "--tx:-6px;--ty:0px", 1.2)}>${side(160, 114, f)}</g>
<path d="M90 114 h140" stroke="#15110E" stroke-width="3" stroke-dasharray="140" ${go("draw", 1, "--len:140", 1)}/>
<g ${go("move", 1, "--fx:-60px;--tx:60px", 0.8)}>${knifeH(160, 112)}</g>`,
    ),
    ph(
      2,
      `${board}${half(160)}<path d="M130 116 L148 88 M190 116 L172 88" stroke="#15110E" stroke-width="3" stroke-dasharray="34" ${go("draw", 2, "--len:34", 1)}/>
<g ${go("chop", 2, "", 0.4)}>${knifeV(140, 140)}</g><g ${go("chop", 2, "", 1.6)}>${knifeV(180, 140)}</g>`,
    ),
    ph(
      3,
      `${rocks(220, 150)}<g transform="translate(90 70)"><g ${go("move", 3, "--tx:110px;--ty:26px;--tr:-25deg", 1.6)}>${wedgeShape}<path d="M0 0 L0 -12" stroke="#15110E" stroke-width="3" stroke-dasharray="14" ${go("draw", 3, "--len:14")}/></g></g>`,
    ),
  ];
}

function slice(f: Fruit) {
  const c = C[f];
  const halfFace = `<path d="M-32 0 a32 32 0 0 1 64 0 z" fill="${c.flesh}" stroke="${c.dark}" stroke-width="2"/><path d="M-32 0 a32 32 0 0 1 64 0" fill="none" stroke="${c.peel}" stroke-width="5"/><path d="M0 0 L-20 -22 M0 0 L0 -28 M0 0 L20 -22" stroke="#FBF6E4" stroke-width="1.6"/>`;
  return [
    ph(1, trimEnds(f)),
    ph(
      2,
      `${board}<g transform="translate(160 110)">${face(f, 34)}</g><path d="M124 110 h72" stroke="#15110E" stroke-width="3" stroke-dasharray="72" ${go("draw", 2, "--len:72", 1)}/>
<g ${go("move", 2, "--fx:-60px;--tx:60px", 0.8)}>${knifeH(160, 108)}</g>`,
    ),
    ph(3, `${rocks(220, 150)}<g transform="translate(90 70)"><g ${go("move", 3, "--tx:120px;--ty:34px;--tr:8deg", 1)}>${halfFace}</g></g>${sparkle(270, 50, 3)}`),
  ];
}

function dried(f: Fruit) {
  const c = C[f];
  let seg = "";
  for (let a = 0; a < 8; a++) {
    const t = (a * Math.PI) / 4;
    seg += `<path d="M0 0 L${(29 * Math.cos(t)).toFixed(1)} ${(29 * Math.sin(t)).toFixed(1)}" stroke="${c.dark}" stroke-width="2"/>`;
  }
  const w = `<circle r="34" fill="#C9C27A" stroke="${c.dark}" stroke-width="3"/><circle r="29" fill="#DCD69A"/>${seg}`;
  return [
    ph(1, `<g transform="translate(160 100)">${w}</g>${sparkle(222, 46, 1)}`),
    ph(2, `${coupe(160, 112)}<g transform="translate(160 76)"><g ${go("flat", 2, "transform-origin:50% 50%")}>${w}</g></g>`),
    ph(3, `${coupe(160, 112)}<g transform="translate(160 76)"><g style="transform:scale(1,0.32);transform-origin:50% 50%">${w}</g></g>${sparkle(236, 46, 3)}`),
  ];
}

function cherry() {
  const ch = `<circle r="15" fill="#8E1D2C" stroke="#5A0E18" stroke-width="2"/><circle cx="-5" cy="-5" r="4" fill="rgba(255,255,255,0.35)"/><path d="M0 -14 q4 -22 18 -30" stroke="#6B4A2A" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  const pick = `<path d="M-70 0 h140" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/><circle cx="-70" cy="0" r="4" fill="${GOLD}"/>`;
  return [
    ph(1, `<rect x="40" y="70" width="70" height="80" rx="10" fill="rgba(142,29,44,0.25)" stroke="${GOLD}" stroke-width="2"/><g transform="translate(75 100)"><g ${go("move", 1, "--tx:110px;--ty:-10px", 0.4)}>${ch}</g></g>${Array.from({ length: 3 }, (_, i) => `<circle cx="185" cy="${96 + i * 4}" r="2.4" fill="#8E1D2C" ${go("drip", 1, "--ty:40px", 2 + i * 0.25)}/>`).join("")}`),
    ph(2, `<g transform="translate(160 100)">${ch}</g><g transform="translate(160 100)"><g ${go("move", 2, "--fx:-150px;--tx:0px", 0.6)}>${pick}</g></g>`),
    ph(3, `${rocks(160, 150)}<g transform="translate(160 76)"><g ${go("move", 3, "--fy:-40px;--fr:-30deg;--tx:0px;--ty:0px", 0.4)}>${pick}<g transform="translate(0 0)">${ch}</g></g></g>`),
  ];
}

function mint() {
  const leaf = (x: number, y: number, r: number) => `<path d="M${x} ${y} q14 -10 26 0 q-12 10 -26 0z" fill="#5E9E52" stroke="#3F7436" stroke-width="1.5" transform="rotate(${r} ${x} ${y})"/>`;
  const sprig = `<path d="M0 0 v-90" stroke="#4F7A3A" stroke-width="3"/>${leaf(0, -90, -60)}${leaf(0, -90, -120)}${leaf(0, -72, -20)}${leaf(0, -72, -160)}`;
  const lower = `${leaf(0, -40, -20)}${leaf(0, -40, -160)}${leaf(0, -20, -10)}${leaf(0, -20, -170)}`;
  return [
    ph(1, `<g transform="translate(160 160)">${sprig}<g ${go("away", 1, "--ty:40px;--tx:40px", 1)}>${lower}</g></g>`),
    ph(
      2,
      `<g transform="translate(160 160)">${sprig}</g><g ${go("clap", 2, "--fx:-34px")}><rect x="88" y="60" width="44" height="80" rx="20" fill="${SKIN}"/></g><g ${go("clap", 2, "--fx:34px")}><rect x="188" y="60" width="44" height="80" rx="20" fill="${SKIN}"/></g>${sparkle(232, 40, 2)}`,
    ),
    ph(3, `${highball(160, 140)}<g transform="translate(140 120)"><g ${go("move", 3, "--fy:-60px;--ty:0px", 0.4)}>${sprig}</g></g>`),
  ];
}

function beans() {
  const bean = `<ellipse rx="7" ry="10" fill="#5A3A22" stroke="#2E1D10" stroke-width="1.5"/><path d="M0 -8 q-3 8 0 16" stroke="#2E1D10" stroke-width="1.5" fill="none"/>`;
  const foam = `<ellipse cx="160" cy="80" rx="64" ry="10" fill="#E8D9BC"/>`;
  return [
    ph(1, `${coupe(160, 112, "rgba(60,36,20,0.9)")}<g ${go("appear", 1)}>${foam}</g>`),
    ph(
      2,
      `${coupe(160, 112, "rgba(60,36,20,0.9)")}${foam}${[
        [146, 78],
        [174, 78],
        [160, 70],
      ]
        .map(([x, y], i) => `<g transform="translate(${x} ${y})"><g ${go("fall", 2, "", i * 0.7)}>${bean}</g></g>`)
        .join("")}`,
    ),
    ph(3, `${coupe(160, 112, "rgba(60,36,20,0.9)")}${foam}<g transform="translate(146 78)">${bean}</g><g transform="translate(174 78)">${bean}</g><g transform="translate(160 70)">${bean}</g>${sparkle(232, 40, 3)}`),
  ];
}

function pineapple() {
  const round = `<circle cx="160" cy="104" r="52" fill="#F4D35E" stroke="#A8762A" stroke-width="7"/><circle cx="160" cy="104" r="12" fill="#E8C24A"/>`;
  const wedgeShape = `<path d="M0 0 L-24 -48 A52 52 0 0 1 24 -48 Z" fill="#F4D35E" stroke="#A8762A" stroke-width="3"/>`;
  const leaf = `<path d="M0 0 q-6 -40 4 -70 q2 34 -4 70z" fill="#4F8A3A"/>`;
  return [
    ph(1, `${board}${round}<path d="M160 104 L136 56 M160 104 L184 56" stroke="#15110E" stroke-width="3" stroke-dasharray="60" ${go("draw", 1, "--len:60", 1)}/><g ${go("chop", 1, "", 0.4)}>${knifeV(148, 110)}</g>`),
    ph(2, `${board}<g transform="translate(160 140)">${wedgeShape}</g><path d="M160 140 v-14" stroke="#15110E" stroke-width="3" stroke-dasharray="16" ${go("draw", 2, "--len:16", 1)}/><g ${go("chop", 2, "", 0.6)}>${knifeV(160, 130)}</g>`),
    ph(3, `${rocks(200, 150)}<g transform="translate(90 120)"><g ${go("move", 3, "--tx:150px;--ty:-6px;--tr:15deg")}>${wedgeShape}</g></g><g transform="translate(262 100)"><g ${go("appear", 3, "", 2)}>${leaf}</g></g>`),
  ];
}

function strawberry() {
  const berry = `<path d="M0 30 C-26 10 -24 -16 0 -18 C24 -16 26 10 0 30 Z" fill="#D2334A" stroke="#8E1D2C" stroke-width="2"/><path d="M-12 -18 l6 -10 l6 8 l6 -8 l6 10 z" fill="#4F8A3A"/>${[-8, 0, 8, -4, 4]
    .map((x, i) => `<circle cx="${x}" cy="${-4 + (i % 3) * 9}" r="1.3" fill="#F4E58A"/>`)
    .join("")}`;
  return [
    ph(1, `${board}<g transform="translate(160 118)">${berry}</g>${sparkle(210, 70, 1)}`),
    ph(2, `${board}<g transform="translate(160 118)">${berry}<path d="M0 30 V8" stroke="#15110E" stroke-width="3" stroke-dasharray="24" ${go("draw", 2, "--len:24", 1)}/></g><g ${go("chop", 2, "", 0.6)}>${knifeV(160, 150)}</g>`),
    ph(3, `${coupe(220, 120)}<g transform="translate(90 80)"><g ${go("move", 3, "--tx:62px;--ty:-4px;--tr:-10deg", 0.4)}>${berry}</g></g>`),
  ];
}

function bitters() {
  const top = `<ellipse cx="160" cy="100" rx="110" ry="60" fill="#EFE3C8" stroke="${GOLD}" stroke-width="2"/>`;
  const dots = [110, 160, 210].map((x, i) => `<circle cx="${x}" cy="100" r="7" fill="#8E1D2C" ${go("appear", 2, "", i * 0.6)}/>`).join("");
  const hearts = [110, 160, 210].map((x) => `<path d="M${x - 8} 96 a5 5 0 0 1 8 -3 a5 5 0 0 1 8 3 q0 6 -8 12 q-8 -6 -8 -12z" fill="#8E1D2C"/>`).join("");
  return [
    ph(1, `${top}<path d="M90 100 q70 -10 140 0" stroke="rgba(184,171,146,0.35)" stroke-width="2" fill="none"/>${sparkle(250, 40, 1)}`),
    ph(2, `${top}${dots}<g ${go("shake", 2)}><path d="M150 20 h20 v20 l-4 10 h-12 l-4 -10z" fill="#5A3A22" stroke="${GOLD}" stroke-width="1.5"/></g>`),
    ph(3, `${top}<g ${go("away", 3, "--ty:0px;--tr:0deg", 1)}>${[110, 160, 210].map((x) => `<circle cx="${x}" cy="100" r="7" fill="#8E1D2C"/>`).join("")}</g><g ${go("appear", 3, "", 1.2)}>${hearts}</g><path d="M80 100 H240" stroke="${GOLD}" stroke-width="2" stroke-dasharray="160" ${go("draw", 3, "--len:160", 0.4)}/>`),
  ];
}

function dust() {
  const grater = `<rect x="-70" y="-8" width="140" height="16" rx="4" fill="#D8D2C4" stroke="#8B857A"/><path d="M-60 0 h120" stroke="#8B857A" stroke-dasharray="3 5"/><rect x="70" y="-6" width="40" height="12" rx="5" fill="${GOLD}"/>`;
  const nut = `<ellipse rx="12" ry="9" fill="#8A5A34" stroke="#5A3A22" stroke-width="1.5"/>`;
  const specks = Array.from({ length: 9 }, (_, i) => `<circle cx="${130 + i * 7}" cy="62" r="1.6" fill="#8A5A34" ${go("drip", 2, `--tx:${(i % 3) - 1}px;--ty:26px`, (i % 4) * 0.35)}/>`).join("");
  return [
    ph(1, `${coupe(160, 112, "rgba(232,217,188,0.6)")}<g transform="translate(140 50)">${grater}</g><g transform="translate(220 30)">${nut}</g>`),
    ph(2, `${coupe(160, 112, "rgba(232,217,188,0.6)")}<g transform="translate(140 50)">${grater}</g><g transform="translate(150 40)"><g ${go("shake", 2)}>${nut}</g></g>${specks}`),
    ph(3, `${coupe(160, 112, "rgba(232,217,188,0.6)")}${Array.from({ length: 14 }, (_, i) => `<circle cx="${112 + i * 7}" cy="${84 + (i % 2) * 3}" r="1.6" fill="#8A5A34"/>`).join("")}${sparkle(232, 40, 3)}`),
  ];
}

function shell(f: Fruit) {
  const c = C[f];
  const cup = `<path d="M-34 0 a34 22 0 0 0 68 0 z" fill="${c.peel}" stroke="${c.dark}" stroke-width="2"/><ellipse rx="34" ry="8" fill="${c.flesh}" stroke="${c.dark}" stroke-width="1.5"/>`;
  return [
    ph(1, `${board}${side(160, 114, f)}<path d="M160 82 V146" stroke="#15110E" stroke-width="3" stroke-dasharray="64" ${go("draw", 1, "--len:64", 1)}/><g ${go("chop", 1, "", 0.4)}>${knifeV(160, 140)}</g>`),
    ph(
      2,
      `${rocks(160, 160)}<g transform="translate(160 70)"><g ${go("squeeze", 2, "transform-origin:50% 50%", 0.4)}>${cup}</g></g>${Array.from({ length: 4 }, (_, i) => `<circle cx="${152 + i * 6}" cy="88" r="2.2" fill="${c.flesh}" ${go("drip", 2, "--ty:30px", 0.6 + i * 0.2)}/>`).join("")}`,
    ),
    ph(3, `${rocks(160, 160)}<g transform="translate(160 60)"><g ${go("move", 3, "--ty:52px;--fr:180deg;--tr:0deg", 0.4)}>${cup}</g></g>${sparkle(236, 46, 3)}`),
  ];
}

/** The full SVG for one guide. */
export function garnishArt(kind: GarnishKind, fruit: Fruit): string {
  const parts =
    kind === "twist" ? twist(fruit)
    : kind === "wheel" ? wheel(fruit)
    : kind === "wedge" ? wedge(fruit)
    : kind === "slice" ? slice(fruit)
    : kind === "dried" ? dried(fruit)
    : kind === "cherry" ? cherry()
    : kind === "mint" ? mint()
    : kind === "beans" ? beans()
    : kind === "pineapple" ? pineapple()
    : kind === "strawberry" ? strawberry()
    : kind === "bitters" ? bitters()
    : kind === "dust" ? dust()
    : shell(fruit);
  return `<svg class="gg-svg" viewBox="0 0 320 200" width="100%" style="display:block" aria-hidden="true">${parts.join("")}</svg>`;
}
