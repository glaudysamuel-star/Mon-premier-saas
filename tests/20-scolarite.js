// Scolarité des élèves (Ma classe → détails d'un élève) : statut RED / NON RED, Sco-Clas, Sco-Total.
// Règles données par le propriétaire : RED = l'élève reprend la classe ; Sco-Clas = années dans la classe (2 s'il la reprend) ;
// Sco-Total = années d'école depuis le CP1 (CP1 → CP2 : 2 ; reprise du CP2 : 3 ; 2e reprise : 4). Compte dev:2.
const { chromium } = require("playwright");
const { B, sleep, suite, session, appel, remiseAZero, page, largeur } = require("./outils");
const { ok, section, fin } = suite("20-scolarite");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted && !(c.data.plans?.length && c.data.reflexions?.length)))
      await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "scoTest" + Date.now().toString(36);
    await appel(S, `/api/classes/${id}`, "PUT", { data: { classe: "CP2 A", niveau: "CP2", annee: "2026-2027",
      eleves: [["KONAN Paul", "G"], ["TRAORÉ Awa", "F"], ["YAO Koffi", "G"]].map(([nom, sexe], i) => ({ id: "s" + i, nom, sexe, ajouteLe: Date.now() })) }, updatedAt: Date.now() });

    section("Calcul");
    const p = await page(nav, "telephone", S);
    p.on("dialog", (dl) => dl.accept());
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    const r = await p.evaluate(() => {
      const d = (niveau) => ({ niveau });
      const f = (x) => `${x.statut}/${x.clas}/${x.total}`;
      return [f(scolarite(d("CP1"), {})), f(scolarite(d("CP2"), {})), f(scolarite(d("CP2"), { scoClas: 2 })), f(scolarite(d("CP2"), { scoClas: 3 })),
        f(scolarite(d("CM2"), {})), f(scolarite(d("CE1"), { scoClas: 2, scoTotal: 5 })), f(scolarite(d("CE1"), { scoClas: 2, scoTotal: 2 })), f(scolarite(d(""), { scoClas: 2 }))];
    });
    ok(r.join(" ") === "NON RED/1/1 NON RED/1/2 RED/2/3 RED/3/4 NON RED/1/6 RED/2/5 RED/2/4 RED/2/2",
      "CP1 → 1 ; CP2 → 2 ; reprise du CP2 → RED, 2 et 3 ; 2e reprise → 3 et 4 ; CM2 → 6 ; Sco-Total plus grand gardé, plus petit corrigé : " + r.join(" "));

    section("Au téléphone");
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#pupils .pupil");
    await p.click(".pupil:nth-child(2) .details"); await p.waitForSelector("#detRed");
    ok(await p.getAttribute("#detRed [data-red='0']", "aria-pressed") === "true" && await p.isHidden("#detClasF") && await p.inputValue("#detTot") === "2",
      "par défaut : NON RED, Sco-Total 2 au CP2");
    await p.click("#detRed [data-red='1']");
    ok(await p.isVisible("#detClasF") && await p.inputValue("#detClas") === "2" && await p.inputValue("#detTot") === "3" && /3 s’il n’a jamais redoublé/.test(await p.textContent("#detTotAide")),
      "RED : Sco-Clas 2 et Sco-Total 3 proposés, avec l'explication");
    await p.selectOption("#detClas", "3");
    ok(await p.inputValue("#detTot") === "4", "Sco-Clas 3 : Sco-Total passe à 4");
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");
    await p.click("#detOk"); await p.waitForSelector(".pupil:nth-child(2) .details.red");
    ok(await p.textContent(".pupil:nth-child(2) .details") === "RED" && /1 redoublant \(RED\) · 2 non redoublants/.test(await p.textContent("#limit")),
      "liste des élèves : « RED » sur l'élève, total des redoublants");
    await p.click(".pupil:nth-child(3) .details"); await p.waitForSelector("#detRed");
    await p.selectOption("#detTot", "4"); await p.click("#detOk"); await sleep(200);
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    let el = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id).data.eleves;
    ok(el[1].scoClas === 3 && el[1].scoTotal === undefined && el[2].scoClas === undefined && el[2].scoTotal === 4 && el[0].scoClas === undefined,
      "enregistré sur le serveur : Sco-Clas 3 (Sco-Total calculé), Sco-Total 4 gardé pour un élève qui a redoublé avant");
    // Repasser NON RED
    await p.click(".pupil:nth-child(2) .details"); await p.waitForSelector("#detRed");
    await p.click("#detRed [data-red='0']"); await p.click("#detOk"); await sleep(200);
    ok(!(await p.$(".pupil:nth-child(2) .details.red")) && !(await p.textContent("#limit")).includes("redoublant"), "repasser NON RED : l'étiquette disparaît");
    ok(!p.erreurs.length, "aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
  } catch (e) {
    ok(false, "erreur inattendue : " + e.message);
  } finally {
    remiseAZero();
    await nav.close();
    fin();
  }
})();
