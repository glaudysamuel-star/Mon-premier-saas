// Icônes PNG de Fichéo à partir du SVG (normale, « maskable » à fond plein, et iPhone)
// Lancer depuis la racine du dépôt : node charte/icones/fabriquer-icones.js
const { chromium } = require("playwright"); const fs = require("fs");
const svg = fs.readFileSync("public/logo/ficheo-icone-app.svg", "utf8");
const doc = '<g transform="translate(9.6 8) scale(.7)"><path d="M14 4H40L54 18V56a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z" fill="#FFFFFF"/><path d="M40 4V14a4 4 0 0 0 4 4H54Z" fill="#8FA8F0"/><path d="M21 37l8 8 15-17" fill="none" stroke="#F4A621" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>';
// maskable : fond plein (Android découpe en rond ou en carré arrondi), dessin dans le cercle sûr du centre (rayon 40 %)
const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#243B7A"/><g transform="translate(32 32) scale(.9) translate(-32 -32)">${doc}</g></svg>`;
// iPhone : carré plein (iOS arrondit lui-même les coins)
const ios = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#243B7A"/>${doc}</svg>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [nom, s, t] of [["ficheo-icone-192.png", svg, 192], ["ficheo-icone-512.png", svg, 512], ["ficheo-icone-maskable-512.png", mask, 512], ["ficheo-apple-touch-180.png", ios, 180]]) {
    await p.setViewportSize({ width: t, height: t });
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${t}px;height:${t}px}</style>${s.replace(/width="512" height="512" /, "")}`);
    await p.screenshot({ path: "public/logo/" + nom, omitBackground: true });
  }
  await b.close();
})();
