// Mali, Sénégal, Cameroun, Togo, Niger (demande du 29/12/2026) : comme le Bénin et le Gabon — inscription (numéro du pays,
// circonscription, enseignant seulement), drapeau à côté du nom du pays, page classe réduite, bulletin avec l'en-tête du pays. Compte dev:2.
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime } = require("./outils");
const { ok, section, fin } = suite("57-pays");

const PAYS = {
  ML: { tel: "76 12 34 56", stocke: "+22376123456", circ: "Kati", ent: "RÉPUBLIQUE DU MALI", devise: "Un Peuple – Un But – Une Foi", tete: "CAP KATI", au: "Au Mali" },
  SN: { tel: "77 123 45 67", stocke: "+221771234567", circ: "IEF Pikine", ent: "RÉPUBLIQUE DU SÉNÉGAL", devise: "Un Peuple – Un But – Une Foi", tete: "IEF PIKINE", au: "Au Sénégal" },
  CM: { tel: "6 77 12 34 56", stocke: "+237677123456", circ: "Yaoundé 3", ent: "RÉPUBLIQUE DU CAMEROUN", devise: "Paix – Travail – Patrie", tete: "IAEB YAOUNDÉ 3", au: "Au Cameroun" },
  TG: { tel: "+228 90 12 34 56", stocke: "+22890123456", circ: "Lomé-Golfe", ent: "RÉPUBLIQUE TOGOLAISE", devise: "Travail – Liberté – Patrie", tete: "IEPP LOMÉ-GOLFE", au: "Au Togo" },
  NE: { tel: "96 12 34 56", stocke: "+22796123456", circ: "Niamey 1", ent: "RÉPUBLIQUE DU NIGER", devise: "Fraternité – Travail – Progrès", tete: "INSPECTION NIAMEY 1", au: "Au Niger" },
};

(async () => {
  const nav = await chromium.launch();
  try {
    section("Règles du serveur");
    for (const [k, x] of Object.entries(PAYS)) {
      remiseAZero({ inscrits: false }); // compte pas encore inscrit (le pays se choisit à la première inscription) ; limite des essais remise à zéro
      const base = { pays: k, nom: "TEST Pays", whatsapp: x.tel, iepp: x.circ, typeEcole: "public", cgu: true };
      const S = await session(2);
      let r = await appel(S, "/api/me/inscription", "POST", { ...base, whatsapp: "07 12 34 56 78" });
      ok(r.s === 400 && r.j.erreurs?.whatsapp, `${k} : numéro ivoirien refusé`);
      r = await appel(S, "/api/me/inscription", "POST", { ...base, iepp: "" });
      ok(r.s === 400 && r.j.erreurs?.iepp && !r.j.erreurs?.secteur && !r.j.erreurs?.drena, `${k} : circonscription demandée, ni secteur ni région obligatoires`);
      r = await appel(S, "/api/me/inscription", "POST", { ...base, profil: "directeur" });
      ok(r.s === 400 && r.j.erreurs?.profil?.startsWith(x.au), `${k} : profil directeur pas encore ouvert`);
    }

    section("Inscription et bulletin, pays par pays");
    for (const [k, x] of Object.entries(PAYS)) {
      remiseAZero({ inscrits: false }); sql("DELETE FROM essais_utilises");
      const S2 = await session(2);
      for (const c of (await appel(S2, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S2, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
      const p = await page(nav, "telephone", S2);
      await p.goto(B + `/app/?pays=${k.toLowerCase()}`); await p.waitForSelector("#bienvenue");
      if (k === "ML") {
        const boutons = await p.$$eval("#f-pays [data-pays]", (b) => b.map((x) => x.textContent.trim()));
        ok(boutons.length === 9 && ["🇨🇮 Côte d’Ivoire", "🇧🇫 Burkina Faso", "🇧🇯 Bénin", "🇬🇦 Gabon", "🇲🇱 Mali", "🇸🇳 Sénégal", "🇨🇲 Cameroun", "🇹🇬 Togo", "🇳🇪 Niger"].every((t) => boutons.includes(t)),
          "neuf pays, chacun avec son drapeau à côté du nom");
        ok(await largeur(p) <= 360, "les neuf pays tiennent sur l'écran du téléphone");
      }
      ok(await p.$eval(`[data-pays="${k}"]`, (e) => e.classList.contains("on")) && /Au /.test(await p.textContent("#aidePays")) && (await p.textContent("#aidePays")).includes(x.au)
        && await p.isHidden("#f-secteur") && await p.isHidden("[data-profil=directeur]"), `${k} : lien ?pays=${k.toLowerCase()}, pays choisi, pas de secteur, enseignant seulement`);
      await p.fill("[name=nom]", "TEST Pays"); await p.fill("[name=whatsapp]", x.tel); await p.fill("[name=iepp]", x.circ);
      await p.check("[name=cgu]"); await p.click('[data-type-ecole="public"]');
      await p.click("#bienvenue button[type=submit]"); await p.waitForSelector(".toast:not([hidden])"); await sleep(500);
      const u = sql("SELECT pays, whatsapp FROM users WHERE id = 'dev:2'")[0];
      ok(u.pays === k && u.whatsapp === x.stocke, `${k} : compte enregistré (${u.whatsapp})`);
      const id = "pays" + k + Date.now().toString(36);
      await appel(S2, `/api/classes/${id}`, "PUT", { data: { ecole: "École Test", iepp: x.circ, drena: "", annee: "2026-2027", enseignant: "TEST Pays", classe: "CM1", niveau: "CM1",
        eleves: [{ id: "e1", nom: "ÉLÈVE Un", sexe: "G" }] }, updatedAt: Date.now() });
      await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${id}"]`);
      await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#noteBf");
      ok((await p.textContent("#noteBf")).includes(x.au) && !(await p.$(`a[href="#/classe/${id}/plans"]`)), `${k} : page classe réduite aux notes`);
      await p.click(`a[href="#/classe/${id}/notes"]`); await p.waitForSelector("#matDefaut");
      const noms = await p.evaluate((cid) => bareme(state.store.classes[cid].data, 1).matieres.map((m) => m.nom).join(", "), id);
      ok(noms === "Exploitation de texte, Éveil au milieu, Dictée, Mathématiques" && await p.isVisible(`a[href="#/classe/${id}/notes/1"]`), `${k} : matières de Côte d'Ivoire par défaut (${noms})`);
      await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/bulletins/1`); await p.waitForSelector(".cs-head");
      const t = await texteImprime(p);
      ok(t.includes(x.ent) && t.includes(x.devise) && t.includes(x.tete) && !/COTE D’IVOIRE|IEPP DIVO|BURKINA/.test(t), `${k} : bulletin avec ${x.ent}, sa devise et « ${x.tete} »`);
      await appel(S2, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
      await p.close();
    }
  } finally { sql("UPDATE users SET pays = 'CI' WHERE id = 'dev:2'"); await nav.close(); fin(); }
})();
