// Fichéo — images d'illustration des fiches de préparation (demande du propriétaire, 30/12/2026 : « le tableau de numération,
// les petits carrés, le matériel base 10… même en EPS »). Fichéo les dessine lui-même (HTML et SVG), à partir de quelques données
// écrites dans l'étape du déroulement : aucune image copiée d'un manuel. Chaque étape a au plus une illustration : { t: type, d: données }.
// Les données sont lues prudemment (nombres bornés, texte échappé) : une donnée illisible donne « rien », jamais une erreur.
"use strict";

const ILL_TYPES = [
  ["", "Aucune"],
  ["bande", "Bande numérique", "Début ; bond ; nombre de cases. Ex. : 10000 ; 1000 ; 6"],
  ["numeration", "Tableau de numération", "Un nombre. Ex. : 6745"],
  ["base10", "Matériel base 10", "Un nombre (cubes, plaques, barres, petits carrés). Ex. : 2483"],
  ["carres", "Petits carrés (quadrillage)", "Colonnes x lignes. Ex. : 6x4"],
  ["operation", "Opération posée", "Ex. : 2345+1432 ou 524-213 ou 213x3"],
  ["fraction", "Fraction (disque partagé)", "Ex. : 3/4"],
  ["syllabes", "Formation de syllabes", "Ex. : a+tion=ation ; u+tion=ution"],
  ["etiquettes", "Étiquettes (mots, lettres, sons)", "Séparées par |. Ex. : am | ien | elle | ill | tion"],
  ["frise", "Frise (chronologique)", "Séparées par |. Ex. : le matin | midi | le soir | la nuit"],
  ["terrain", "Terrain d'EPS", "couloirs:4, deux-camps, cercle, relais:3 ou parcours:5"],
  ["objets", "Objets à compter", "Nombre et forme. Ex. : 5 ronds, 3 carrés, 4 triangles, 6 étoiles"],
  ["formes", "Formes", "Séparées par |. Ex. : rond | carré | triangle | rectangle"],
];
const illNom = (t) => (ILL_TYPES.find((x) => x[0] === t) || [, ""])[1];
const illAide = (t) => (ILL_TYPES.find((x) => x[0] === t) || [, , ""])[2] || "";
const illEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const illEnt = (s, max = 999999) => { const n = parseInt(String(s ?? "").replace(/[\s .]/g, ""), 10); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
const illFr = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const illBox = (txt, st = "") => `<span class="ill-b" style="${st}">${illEsc(txt)}</span>`;

const ILL = {
  bande(d) {
    const [a, p, n] = d.split(/[;,]/).map((x) => illEnt(x));
    if (a === null || !p || !n) return "";
    const k = Math.min(n, 10), c = [];
    for (let i = 0; i < k; i++) c.push(illBox(illFr(a + i * p)));
    return `<div class="ill-ligne">${c.join("")}${n > k ? illBox("…") : ""}</div>`;
  },
  numeration(d) {
    const n = illEnt(d); if (n === null) return "";
    const ch = String(n).padStart(6, " ").split("");
    return `<table class="ill-num"><tr><th colspan="3" class="ill-m">Classe des milliers</th><th colspan="3" class="ill-u">Classe des unités simples</th></tr>
      <tr>${["c", "d", "u", "c", "d", "u"].map((x, i) => `<th class="${i < 3 ? "ill-m" : "ill-u"}">${x}</th>`).join("")}</tr>
      <tr>${ch.map((x) => `<td>${x.trim()}</td>`).join("")}</tr></table>`;
  },
  base10(d) {
    const n = illEnt(d, 9999); if (n === null) return "";
    const m = Math.floor(n / 1000), c = Math.floor(n / 100) % 10, dz = Math.floor(n / 10) % 10, u = n % 10;
    const rep = (k, f) => Array.from({ length: k }, f).join("");
    const cube = `<svg class="ill-cube" viewBox="0 0 26 26" aria-hidden="true"><path d="M2 8h16v16H2z" fill="#F6D2B5" stroke="#333"/><path d="M2 8l6-6h16l-6 6zM18 8l6-6v16l-6 6z" fill="#E9B48C" stroke="#333"/></svg>`;
    const plaque = `<svg class="ill-plaque" viewBox="0 0 22 22" aria-hidden="true"><rect x="1" y="1" width="20" height="20" fill="#BFD5F2" stroke="#333"/>${rep(9, (_, i) => `<path d="M${3 + i * 2} 1v20M1 ${3 + i * 2}h20" stroke="#6C8FC7" stroke-width=".4"/>`)}</svg>`;
    const barre = `<svg class="ill-barre" viewBox="0 0 5 22" aria-hidden="true"><rect x=".5" y="1" width="4" height="20" fill="#C9E3A5" stroke="#333" stroke-width=".6"/>${rep(9, (_, i) => `<path d="M.5 ${3 + i * 2}h4" stroke="#6B8E3A" stroke-width=".3"/>`)}</svg>`;
    const carre = `<svg class="ill-carre" viewBox="0 0 5 5" aria-hidden="true"><rect x=".5" y=".5" width="4" height="4" fill="#F4D27A" stroke="#333" stroke-width=".5"/></svg>`;
    const grp = (k, img, nom) => (k ? `<span class="ill-g">${rep(k, () => img)}<small>${k} ${nom}</small></span>` : "");
    return `<div class="ill-ligne ill-b10">${grp(m, cube, m > 1 ? "cubes" : "cube")}${grp(c, plaque, c > 1 ? "plaques" : "plaque")}${grp(dz, barre, dz > 1 ? "barres" : "barre")}${grp(u, carre, u > 1 ? "carrés-unités" : "carré-unité")}</div>`;
  },
  carres(d) {
    const m = d.match(/^\s*(\d{1,2})\s*[x×*]\s*(\d{1,2})\s*$/i); if (!m) return "";
    const co = Math.min(+m[1], 20), li = Math.min(+m[2], 12); if (!co || !li) return "";
    const s = 5;
    return `<svg class="ill-quad" viewBox="0 0 ${co * s + 1} ${li * s + 1}" style="width:${Math.min(60, co * 4)}mm" aria-hidden="true">${
      Array.from({ length: co * li }, (_, i) => `<rect x="${(i % co) * s + .5}" y="${Math.floor(i / co) * s + .5}" width="${s}" height="${s}" fill="#fff" stroke="#333" stroke-width=".3"/>`).join("")}</svg>`;
  },
  operation(d) {
    const m = d.replace(/\s/g, "").match(/^(\d{1,7})([+\-x×*])(\d{1,7})$/i); if (!m) return "";
    const op = m[2] === "+" ? "+" : m[2] === "-" ? "−" : "×", w = Math.max(m[1].length, m[3].length) + 1;
    const cel = (s) => s.padStart(w, " ").split("").map((x) => `<td>${x.trim()}</td>`).join("");
    return `<table class="ill-op"><tr><td></td>${cel(m[1])}</tr><tr><td>${op}</td>${cel(m[3])}</tr><tr class="ill-trait"><td></td>${cel("")}</tr></table>`;
  },
  fraction(d) {
    const m = d.match(/^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*$/); if (!m) return "";
    const a = +m[1], b = +m[2]; if (!b || b > 12 || a > b) return "";
    const r = 20, c = 22, pt = (k) => [c + r * Math.sin((2 * Math.PI * k) / b), c - r * Math.cos((2 * Math.PI * k) / b)].map((v) => v.toFixed(2)).join(" ");
    const parts = Array.from({ length: b }, (_, k) => `<path d="M${c} ${c}L${pt(k)}A${r} ${r} 0 0 1 ${pt(k + 1)}Z" fill="${k < a ? "#F4A621" : "#fff"}" stroke="#333" stroke-width=".6"/>`).join("");
    return `<div class="ill-ligne"><svg class="ill-frac" viewBox="0 0 44 44" aria-hidden="true">${b === 1 ? `<circle cx="${c}" cy="${c}" r="${r}" fill="${a ? "#F4A621" : "#fff"}" stroke="#333" stroke-width=".6"/>` : parts}</svg><b class="ill-fr">${a}/${b}</b></div>`;
  },
  syllabes(d) {
    const l = d.split(/[;\n]/).map((x) => x.match(/^\s*([^+=]{1,12})\+([^+=]{1,12})=([^+=]{1,20})\s*$/)).filter(Boolean).slice(0, 6); // 6 : une consonne avec les voyelles a, o, i, u, é, e (lecture du CP)
    return l.map((m) => `<div class="ill-ligne">${illBox(m[1].trim())}<span class="ill-sig">–</span>${illBox(m[2].trim())}<span class="ill-sig">→</span>${illBox(m[3].trim(), "font-weight:700")}</div>`).join("");
  },
  etiquettes(d) {
    const l = d.split("|").map((x) => x.trim()).filter(Boolean).slice(0, 10);
    return l.length ? `<div class="ill-ligne">${l.map((x) => illBox(x.slice(0, 24))).join("")}</div>` : "";
  },
  frise(d) {
    const l = d.split("|").map((x) => x.trim()).filter(Boolean).slice(0, 6); if (l.length < 2) return "";
    return `<div class="ill-frise">${l.map((x) => `<span>${illEsc(x.slice(0, 24))}</span>`).join("")}<i aria-hidden="true"></i></div>`;
  },
  terrain(d) {
    const [k, v] = d.trim().toLowerCase().split(":"), n = Math.min(Math.max(illEnt(v, 8) || 0, 0), 8);
    const plot = (x, y) => `<path d="M${x - 2} ${y + 2}L${x} ${y - 3}L${x + 2} ${y + 2}Z" fill="#F4A621" stroke="#333" stroke-width=".4"/>`;
    const elv = (x, y, col = "#243B7A") => `<circle cx="${x}" cy="${y}" r="1.8" fill="${col}"/>`;
    let s = "";
    if (k === "couloirs") { const c = n || 4; s = Array.from({ length: c + 1 }, (_, i) => `<path d="M10 ${8 + i * (34 / c)}H90" stroke="#333" stroke-width=".5"/>`).join("") + `<path d="M14 8V42M86 8V42" stroke="#B3261E" stroke-dasharray="2 1"/>` + Array.from({ length: c }, (_, i) => elv(12, 8 + (i + .5) * (34 / c))).join("") + `<text x="12" y="48" font-size="4">Départ</text><text x="78" y="48" font-size="4">Arrivée</text>`; }
    else if (k === "deux-camps") s = `<rect x="8" y="6" width="84" height="38" fill="none" stroke="#333"/><path d="M50 6V44" stroke="#333" stroke-dasharray="2 1"/>` + [20, 30, 25, 35].map((x, i) => elv(x, 14 + i * 7)).join("") + [70, 80, 65, 75].map((x, i) => elv(x, 14 + i * 7, "#B3261E")).join("") + `<text x="18" y="49" font-size="4">Équipe A</text><text x="62" y="49" font-size="4">Équipe B</text>`;
    else if (k === "cercle") s = `<circle cx="50" cy="25" r="17" fill="none" stroke="#333"/>` + Array.from({ length: 10 }, (_, i) => elv(50 + 17 * Math.cos(i * .628), 25 + 17 * Math.sin(i * .628))).join("") + elv(50, 25, "#B3261E");
    else if (k === "relais") { const c = n || 3; s = Array.from({ length: c }, (_, i) => { const y = 10 + i * (30 / Math.max(c - 1, 1)); return `<path d="M12 ${y}H84" stroke="#333" stroke-width=".4" stroke-dasharray="2 1"/>` + elv(12, y) + elv(14.5, y) + elv(17, y) + plot(84, y); }).join("") + `<text x="8" y="48" font-size="4">Colonnes</text><text x="76" y="48" font-size="4">Plots</text>`; }
    else if (k === "parcours") { const c = n || 5, pts = Array.from({ length: c }, (_, i) => [10 + (80 * (i + 1)) / (c + 1), i % 2 ? 32 : 16]);
      s = `<path d="M8 40L${pts.map((q) => q.join(" ")).join("L")}L92 40" fill="none" stroke="#333" stroke-dasharray="2 1"/>` + pts.map(([x, y]) => plot(x, y)).join("") + elv(8, 40) + `<text x="2" y="47" font-size="4">Départ</text><text x="80" y="47" font-size="4">Arrivée</text>`; }
    else return "";
    return `<svg class="ill-terrain" viewBox="0 0 100 50" aria-hidden="true"><rect x="1" y="1" width="98" height="48" rx="3" fill="#E7F3E0"/>${s}</svg>`;
  },
};

// Formes simples (préscolaire et CP) : rond, carré, triangle, rectangle, étoile
const ILL_FORMES = {
  rond: (c) => `<circle cx="10" cy="10" r="8" fill="${c}" stroke="#333"/>`,
  carre: (c) => `<rect x="2" y="2" width="16" height="16" fill="${c}" stroke="#333"/>`,
  triangle: (c) => `<path d="M10 2L18 18H2Z" fill="${c}" stroke="#333"/>`,
  rectangle: (c) => `<rect x="1" y="5" width="18" height="10" fill="${c}" stroke="#333"/>`,
  etoile: (c) => `<path d="M10 1l2.6 5.8 6.3.6-4.8 4.2 1.4 6.2L10 14.6 4.5 17.8l1.4-6.2L1.1 7.4l6.3-.6z" fill="${c}" stroke="#333"/>`,
};
const illForme = (mot) => {
  const k = String(mot || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/s$/, "").trim();
  return { cercle: "rond", ronds: "rond", carr: "carre", etoil: "etoile" }[k] || (ILL_FORMES[k] ? k : "");
};
const illSvgForme = (k, c, cl = "ill-forme") => `<svg class="${cl}" viewBox="0 0 20 20" aria-hidden="true">${ILL_FORMES[k](c)}</svg>`;
// Une ou plusieurs collections, séparées par « , » ou « ; » (au plus 4) : « 4 ronds, 5 ronds » donne deux lignes à comparer.
ILL.objets = (d) => d.split(/[,;\n]/).map((x) => x.trim().match(/^(\d{1,2})\s*(.*)$/)).filter(Boolean).slice(0, 4).map((m) => {
  const n = Math.min(+m[1], 20), k = illForme(m[2]) || "rond"; if (!n) return "";
  return `<div class="ill-ligne ill-objets">${Array.from({ length: n }, () => illSvgForme(k, "#F4A621")).join("")}<b class="ill-fr">${n}</b></div>`;
}).join("");
ILL.formes = (d) => {
  const l = d.split("|").map((x) => [x.trim(), illForme(x)]).filter((x) => x[1]).slice(0, 6), coul = ["#F4A621", "#6C8FC7", "#C9E3A5", "#E9B48C", "#F4D27A", "#D7B4E8"];
  return l.length ? `<div class="ill-ligne">${l.map(([nom, k], i) => `<span class="ill-g" style="align-items:center;flex-direction:column">${illSvgForme(k, coul[i], "ill-forme ill-grand")}<small style="text-align:center">${illEsc(nom.slice(0, 20))}</small></span>`).join("")}</div>` : "";
};

// HTML de l'illustration d'une étape (vide si rien à dessiner)
function lcIllus(ill) {
  if (!ill || !ILL[ill.t] || typeof ill.d !== "string") return "";
  try { const h = ILL[ill.t](ill.d.slice(0, 160)); return h ? `<div class="ill" role="img" aria-label="${illEsc(illNom(ill.t))}">${h}</div>` : ""; } catch { return ""; }
}
