// Admin → « Banque de fiches » (demande du propriétaire, 31/12/2026) : fiches toutes prêtes, une par séance, produites par l'IA
// une seule fois par niveau, relues et publiées ici. Les maîtres qui ont droit à l'aide par l'IA les ajoutent à leur classe ou
// impriment tout un mois (src/banque.js). Utilise les outils communs de admin.js ($, esc, api, toast, main) et, pour les leçons
// de chaque semaine, la progression officielle et le programme de l'application (/app/progressions.js, /app/programme.js).
const BQ_DISC = [["poesie", "Poésie"], ["lecture", "Lecture"], ["eo", "Expression orale"], ["ee", "Expression écrite"], ["et1", "Exploitation de texte 1"],
  ["et2", "Exploitation de texte 2"], ["ecriture", "Écriture"], ["maths", "Mathématiques"], ["sciences", "Sciences"], ["hg", "Histoire-géographie"], ["edhc", "EDHC"], ["aec", "AEC"], ["eps", "EPS"]];
const BQ_VOLETS = { et1: ["vocabulaire", "orthographe"], et2: ["grammaire", "conjugaison"] };
const BQ_NOM_VOLET = { vocabulaire: "Vocabulaire", orthographe: "Orthographe", grammaire: "Grammaire", conjugaison: "Conjugaison", dictee: "Dictée préparée", acquisition: "Acquisition", renforcement: "Renforcement" };
const BQ_PN = ["poesie", "lecture", "eo", "ee", "et1", "et2", "ecriture", "maths"];
const BQ_MOIS = [[11, 13, "Décembre"], [14, 17, "Janvier"], [18, 20, "Février"]];
let bqStop = false, bqNiv = "CM1";
if (!document.getElementById("bqStyle")) document.head.insertAdjacentHTML("beforeend", `<style id="bqStyle">
.bq-st { display:inline-block; padding:2px 10px; border-radius:20px; font-size:13px; font-weight:700; background:#eef0f6; color:#4b5563 }
.bq-ok { background:#dcfce7; color:#166534 } .bq-relire { background:#fef3c7; color:#92400e }
.bq-seances { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:8px }
.bq-bg { position:fixed; inset:0; background:rgba(22,27,51,.45); display:flex; align-items:center; justify-content:center; z-index:50; padding:12px }
.bq-sheet { background:#fff; border-radius:16px; padding:20px; width:100%; max-width:760px; max-height:92vh; overflow:auto }
.bq-sheet textarea, .bq-sheet input { width:100% }
</style>`);

// Leçon de la progression officielle pour une semaine (même lecture que l'application : « 12: … », « 13-14: … », « @CM2 »)
function bqProgression(niv, k) {
  let t = (typeof PROGRESSIONS !== "undefined" && PROGRESSIONS[niv] && PROGRESSIONS[niv][k]) || "";
  if (t.trim() === "@CM2") t = PROGRESSIONS.CM2[k] || "";
  const sem = Array(33).fill("");
  for (const l of t.split("\n")) { const m = l.match(/^(\d{1,2})(?:-(\d{1,2}))?: (.+)$/); if (m) for (let s = +m[1]; s <= +(m[2] || m[1]) && s <= 32; s++) sem[s] = m[3].trim(); }
  return sem;
}
const bqDeux = (t) => String(t || "").split(/ \/ (?![^«]*»)/).map((x) => x.trim()).filter(Boolean);
const bqEval = (t) => /^([ée]valuation|s[ée]ances? de r[ée]gulation|r[ée]vision|r[ée]m[ée]diation)/i.test(t || "");

// Toutes les fiches prévues : semaine × discipline × partie × séance
function bqPlan(niv, sems, seances) {
  const out = [];
  for (const [k] of BQ_DISC) {
    const n = seances[k] ?? 1; if (!n) continue;
    const prog = bqProgression(niv, k);
    for (let s = sems[0]; s <= sems[1]; s++) {
      const t = prog[s]; if (!t) continue;
      const parts = BQ_VOLETS[k] ? bqDeux(t) : [t];
      parts.forEach((lecon, i) => {
        const volet = BQ_VOLETS[k] ? (parts.length === 2 ? BQ_VOLETS[k][i] : BQ_VOLETS[k][0]) : "";
        let precedente = "";
        for (let p = s - 1; p >= 1; p--) { const q = BQ_VOLETS[k] ? bqDeux(prog[p])[parts.length === 2 ? i : 0] : prog[p]; if (q && !bqEval(q)) { precedente = q; break; } }
        const ct = typeof progCompetenceTheme === "function" ? progCompetenceTheme(niv, k, s) : { competence: "", theme: "" };
        for (let seance = 1; seance <= n; seance++) out.push({ niveau: niv, discipline: k, volet, semaine: s, seance, lecon, precedente, ...ct });
      });
    }
  }
  return out.sort((a, b) => a.semaine - b.semaine || BQ_DISC.findIndex(([k]) => k === a.discipline) - BQ_DISC.findIndex(([k]) => k === b.discipline) || a.volet.localeCompare(b.volet) || a.seance - b.seance);
}
const bqCle = (x) => `${x.discipline}|${x.volet}|${x.semaine}|${x.seance}`;
const bqNom = (x) => (BQ_DISC.find(([k]) => k === x.discipline) || [, x.discipline])[1] + (x.volet ? " – " + BQ_NOM_VOLET[x.volet] : "");

async function vueBanque() {
  const r = await api(`/api/admin/banque?niveau=${encodeURIComponent(bqNiv)}`);
  const niv = r.niveau, faites = new Map(r.fiches.map((f) => [bqCle(f), f]));
  // CE2 : le français et les maths suivent le plan des fiches pratiques du modèle (serveur, src/banque-ce2.js) ; le reste, la progression
  const plan = r.planPn ? [...r.planPn, ...bqPlan(niv, r.semaines, { ...r.seances, ...Object.fromEntries(BQ_PN.map((k) => [k, 0])) })]
    .sort((a, b) => a.semaine - b.semaine || BQ_DISC.findIndex(([k]) => k === a.discipline) - BQ_DISC.findIndex(([k]) => k === b.discipline) || a.volet.localeCompare(b.volet) || a.seance - b.seance)
    : bqPlan(niv, r.semaines, r.seances);
  const nb = { prevues: plan.length, produites: plan.filter((x) => faites.has(bqCle(x))).length, publiees: plan.filter((x) => faites.get(bqCle(x))?.statut === "publiee").length };
  const etat = (f) => !f ? `<span class="bq-st">À produire</span>` : f.nouvelle ? `<span class="bq-st bq-relire">Nouvelle version à relire</span>` : f.statut === "publiee" ? `<span class="bq-st bq-ok">Publiée</span>` : `<span class="bq-st bq-relire">À relire</span>`;
  const aRelireF = (f) => f && (f.statut === "brouillon" || f.nouvelle);
  main.innerHTML = `<h1>Banque de fiches — ${esc(niv)}</h1>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${r.niveaux.map((n) => `<button class="btn btn-sm ${n === niv ? "btn-accent" : "btn-ghost"}" data-niv="${esc(n)}">${esc(n)}</button>`).join("")}</div>
    ${/^C[PE]/.test(niv) ? `<p class="small muted" style="margin-bottom:8px">Au ${esc(niv)}, le français et les mathématiques sont des fiches pratiques PNAPAS ; les autres disciplines, des fiches de leçon APC.</p>` : ""}
    <p class="muted" style="margin-bottom:16px">Fiches toutes prêtes, une par séance, semaines ${r.semaines[0]} à ${r.semaines[1]} (décembre à février). L'IA les produit une seule fois ;
      vous les relisez et les publiez. Les maîtres qui ont droit à l'aide par l'IA (formule « Fiches de leçon + IA ») les ajoutent à leur classe ou impriment tout le mois,
      avec leur en-tête ; dans la situation, [ÉCOLE] et [LOCALITÉ] deviennent leur école et leur secteur.</p>
    <div class="card" style="margin-bottom:16px"><h2>Séances par semaine</h2>
      <p class="small muted">Combien de fiches pour chaque leçon de la semaine, d'après l'emploi du temps officiel du ${esc(niv)} 2026-2027 (durée de chaque séance entre parenthèses). Les séances de remédiation, renforcement, évaluation et récupération n'ont pas de fiche à part. 0 = pas de fiche pour cette discipline.</p>
      ${r.planPn ? `<p class="small" style="margin:6px 0">Au CE2, le français et les mathématiques suivent le plan des fiches pratiques du modèle (séquences, séances 1/4 à 4/4, dictée préparée, acquisition et renforcement en maths) : leur nombre ne se règle pas ici.</p>` : ""}
      <div class="bq-seances">${BQ_DISC.filter(([k]) => !r.planPn || !BQ_PN.includes(k)).map(([k, l]) => `<label class="field"><span>${esc(l)}${(r.durees[k] || []).length ? ` <span class="small muted">(${esc(r.durees[k].join(", "))})</span>` : ""}</span><input class="input" type="number" min="0" max="10" data-sea="${k}" value="${r.seances[k] ?? 1}"></label>`).join("")}</div></div>
    <div class="card" style="margin-bottom:16px"><h2>Production</h2>
      <p><b>${nb.prevues}</b> fiches prévues · <b>${nb.produites}</b> produites · <b>${nb.publiees}</b> publiées.
        <span class="small muted">Déjà demandé à l'IA pour la banque : ${r.ia.n} fiche(s), ${Math.round((r.ia.e + r.ia.s) / 1000)} k jetons.</span></p>
      <p class="small muted">Chaque fiche est une demande payée à l'IA avec votre clé (Réglages → IA). Une fiche prend environ une minute : laissez cette page ouverte.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-accent" id="bqTout">Produire les ${nb.prevues - nb.produites} fiches manquantes</button>
        <button class="btn btn-ghost" id="bqStop" hidden>Arrêter après la fiche en cours</button></div>
      <p class="small" id="bqProgres" style="margin-top:8px"></p></div>
    ${BQ_MOIS.map(([a, b, mois]) => `<h2 style="margin:20px 0 8px">${mois}</h2>` + Array.from({ length: b - a + 1 }, (_, i) => a + i).map((s) => {
      const items = plan.filter((x) => x.semaine === s), aRelire = items.filter((x) => aRelireF(faites.get(bqCle(x)))).length, nFaites = items.filter((x) => faites.has(bqCle(x))).length;
      return `<details class="card" style="margin-bottom:8px"${aRelire ? " open" : ""}><summary><b>Semaine ${s}</b> · ${items.length} fiche(s) · ${items.filter((x) => faites.get(bqCle(x))?.statut === "publiee").length} publiée(s)</summary>
        ${aRelire ? `<button class="btn btn-ghost btn-sm" data-pubsem="${s}" style="margin:8px 0">Publier les ${aRelire} fiche(s) relue(s) de la semaine</button>` : ""}
        ${nFaites ? `<button class="btn btn-ghost btn-sm" data-refsem="${s}" style="margin:8px 0">Refaire toute la semaine (${nFaites} fiche${nFaites > 1 ? "s" : ""})</button>` : ""}
        ${items.map((x) => { const f = faites.get(bqCle(x)); return `<div class="kv" style="gap:8px;align-items:center;padding:8px 0;border-top:1px solid #eee">
          <span><b>${esc(bqNom(x))}</b> · ${x.nom ? `fiche ${x.ficheNo} · ${esc(x.nom)}` : `séance ${x.seance}`}<br><span class="small muted">${esc(x.lecon)}</span></span>
          <span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${etat(f)}${f ? `<button class="btn btn-ghost btn-sm" data-voir="${f.id}">Relire</button>` : ""}
            <button class="btn btn-ghost btn-sm" data-prod="${esc(bqCle(x))}">${f ? "Refaire" : "Produire"}</button></span></div>`; }).join("")}</details>`;
    }).join("")).join("")}`;

  main.querySelectorAll("[data-niv]").forEach((b) => b.onclick = () => { bqNiv = b.dataset.niv; vueBanque(); });
  main.querySelectorAll("[data-sea]").forEach((el) => el.onchange = async () => {
    try { await api("/api/admin/banque/seances", { method: "PUT", body: JSON.stringify({ niveau: niv, discipline: el.dataset.sea, n: Number(el.value) }) }); toast("Enregistré."); vueBanque(); }
    catch (e) { toast(e.message); }
  });
  const produire = async (x, refaire) => {
    for (let essai = 0; essai < 3; essai++) {
      try { await api("/api/admin/banque/produire", { method: "POST", body: JSON.stringify({ ...x, refaire }) }); return true; }
      catch (e) {
        if (/réessaiera dans une minute|Trop de tentatives/.test(e.message)) { $("#bqProgres").textContent = /Trop de tentatives/.test(e.message) ? "Pause d'une minute (trop de fiches d'un coup), puis la production reprend…" : "L'IA est très demandée : nouvel essai dans une minute…"; await new Promise((ok) => setTimeout(ok, 60_000)); continue; }
        toast(`${bqNom(x)}, semaine ${x.semaine} : ${e.message}`); return false;
      }
    }
    return false;
  };
  main.querySelectorAll("[data-prod]").forEach((b) => b.onclick = async () => {
    const x = plan.find((p) => bqCle(p) === b.dataset.prod), f = faites.get(b.dataset.prod);
    if (f?.statut === "publiee" && !confirm("Cette fiche est publiée. Les maîtres gardent l'ancienne version jusqu'à ce que vous publiiez la nouvelle. La refaire ?")) return;
    b.disabled = true; b.textContent = "L'IA écrit…";
    if (await produire(x, !!f)) { toast("Fiche produite : relisez-la."); vueBanque(); } else { b.disabled = false; b.textContent = f ? "Refaire" : "Produire"; }
  });
  $("#bqTout").onclick = async () => {
    const reste = plan.filter((x) => !faites.has(bqCle(x)));
    if (!reste.length) return toast("Toutes les fiches prévues sont produites.");
    if (!confirm(`Produire ${reste.length} fiche(s) avec l'IA ? Chaque fiche est payée avec votre clé.`)) return;
    bqStop = false; $("#bqTout").disabled = true; $("#bqStop").hidden = false; $("#bqStop").onclick = () => { bqStop = true; $("#bqStop").textContent = "Arrêt après la fiche en cours…"; };
    let ok = 0;
    for (const [i, x] of reste.entries()) {
      if (bqStop) break;
      $("#bqProgres").textContent = `Fiche ${i + 1} sur ${reste.length} : ${bqNom(x)}, semaine ${x.semaine}, séance ${x.seance}…`;
      if (await produire(x, false)) ok++;
    }
    toast(`${ok} fiche(s) produite(s).`); vueBanque();
  };
  // Refaire toute la semaine (31/12/2026) : chaque fiche produite est refaite par l'IA ; une fiche publiée reste en ligne
  // pour les maîtres, la nouvelle version attend votre relecture puis « Publier les fiches relues de la semaine »
  main.querySelectorAll("[data-refsem]").forEach((b) => b.onclick = async () => {
    const s = Number(b.dataset.refsem), liste = plan.filter((x) => x.semaine === s && faites.has(bqCle(x)));
    if (!confirm(`Refaire les ${liste.length} fiche(s) de la semaine ${s} avec l'IA ? Chaque fiche est payée avec votre clé. Les maîtres gardent les fiches publiées jusqu'à ce que vous publiiez les nouvelles.`)) return;
    bqStop = false; main.querySelectorAll("[data-refsem], #bqTout").forEach((x) => x.disabled = true); $("#bqStop").hidden = false;
    $("#bqStop").onclick = () => { bqStop = true; $("#bqStop").textContent = "Arrêt après la fiche en cours…"; };
    $("#bqProgres").scrollIntoView({ block: "center" });
    let ok = 0;
    for (const [i, x] of liste.entries()) {
      if (bqStop) break;
      $("#bqProgres").textContent = `Semaine ${s}, fiche ${i + 1} sur ${liste.length} : ${bqNom(x)}, séance ${x.seance}…`;
      if (await produire(x, true)) ok++;
    }
    toast(`${ok} fiche(s) refaite(s) : relisez-les, puis publiez la semaine.`); vueBanque();
  });
  main.querySelectorAll("[data-pubsem]").forEach((b) => b.onclick = async () => {
    const s = Number(b.dataset.pubsem), ids = r.fiches.filter((f) => f.semaine === s && (f.statut === "brouillon" || f.nouvelle)).map((f) => f.id);
    if (!confirm(`Publier ${ids.length} fiche(s) de la semaine ${s} ? Les maîtres les verront tout de suite. Les avez-vous toutes relues ?`)) return;
    b.disabled = true;
    for (const id of ids) for (let essai = 0; essai < 3; essai++) { // en cas de « Trop de tentatives » : pause d'une minute, puis on reprend
      try { await api(`/api/admin/banque/${id}`, { method: "PUT", body: JSON.stringify({ statut: "publiee" }) }); break; }
      catch (e) { if (!/Trop de tentatives/.test(e.message) || essai === 2) { toast(e.message); break; } toast("Pause d'une minute, puis la publication reprend…"); await new Promise((ok) => setTimeout(ok, 60_000)); }
    }
    toast("Fiches publiées."); vueBanque();
  });
  main.querySelectorAll("[data-voir]").forEach((b) => b.onclick = () => bqRelire(b.dataset.voir));
}

// Relire et corriger une fiche, puis la publier (ou la retirer)
async function bqRelire(id) {
  const x = await api(`/api/admin/banque/${id}`), f = x.fiche;
  const bg = document.createElement("div"); bg.className = "bq-bg";
  const etape = (e, i) => `<fieldset class="card" style="margin:8px 0" data-et="${i}"><input class="input" data-e="phase" value="${esc(e.phase)}" placeholder="Étape">
    <label class="field"><span>Activités de l'enseignant</span><textarea class="input" rows="4" data-e="ens">${esc(e.ens)}</textarea></label>
    <label class="field"><span>Stratégie</span><input class="input" data-e="strat" value="${esc(e.strat)}"></label>
    <label class="field"><span>Activités des élèves</span><textarea class="input" rows="3" data-e="elev">${esc(e.elev)}</textarea></label></fieldset>`;
  bg.innerHTML = `<div class="bq-sheet" role="dialog" aria-modal="true">
    <h2>${esc(bqNom(x))} · semaine ${x.semaine} · séance ${x.seance}</h2>
    <p class="small muted">${x.statut === "publiee" ? "Publiée : les maîtres la voient." : "À relire : les maîtres ne la voient pas encore."}</p>
    <label class="field"><span>Leçon</span><input class="input" id="bqLecon" value="${esc(x.lecon)}"></label>
    <label class="field"><span>Durée</span><input class="input" id="bqDuree" value="${esc(x.duree)}" placeholder="ex. 30 min"></label>
    <label class="field"><span>Habiletés et contenus (une par ligne : « Habileté | contenu »)</span><textarea class="input" rows="4" id="bqHab">${esc(f.habiletes.map((h) => `${h.h} | ${h.c}`).join("\n"))}</textarea></label>
    <label class="field"><span>Situation d'apprentissage ([ÉCOLE] et [LOCALITÉ] seront remplacés)</span><textarea class="input" rows="5" id="bqSit">${esc(f.situation)}</textarea></label>
    <h3>Déroulement</h3><div id="bqDer">${f.deroulement.map(etape).join("")}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;position:sticky;bottom:0;background:#fff;padding:8px 0">
      <button class="btn btn-accent" id="bqPub">${x.statut === "publiee" ? "Enregistrer" : "Enregistrer et publier"}</button>
      <button class="btn btn-ghost" id="bqGarder">Enregistrer sans publier</button>
      ${x.statut === "publiee" ? `<button class="btn btn-ghost" id="bqRetirer">Retirer aux maîtres</button>` : ""}
      <button class="btn btn-text" id="bqSuppr">Supprimer</button><button class="btn btn-text" id="bqFermer">Fermer</button></div></div>`;
  document.body.appendChild(bg);
  const fermer = () => bg.remove();
  const lire = () => ({
    habiletes: bg.querySelector("#bqHab").value.split("\n").map((l) => { const [h, ...c] = l.split("|"); return { h: (h || "").trim(), c: c.join("|").trim() }; }).filter((h) => h.h || h.c),
    situation: bg.querySelector("#bqSit").value,
    deroulement: [...bg.querySelectorAll("[data-et]")].map((el, i) => ({ ...f.deroulement[i], ...Object.fromEntries([...el.querySelectorAll("[data-e]")].map((c) => [c.dataset.e, c.value])) })),
  });
  const envoyer = async (statut) => {
    try { await api(`/api/admin/banque/${id}`, { method: "PUT", body: JSON.stringify({ fiche: lire(), lecon: bg.querySelector("#bqLecon").value, duree: bg.querySelector("#bqDuree").value, statut }) });
      toast(statut === "publiee" ? "Fiche publiée." : "Enregistré."); fermer(); vueBanque(); }
    catch (e) { toast(e.message); }
  };
  bg.querySelector("#bqPub").onclick = () => envoyer("publiee");
  bg.querySelector("#bqGarder").onclick = () => envoyer(x.statut === "publiee" ? "publiee" : "brouillon");
  bg.querySelector("#bqRetirer")?.addEventListener("click", () => envoyer("brouillon"));
  bg.querySelector("#bqSuppr").onclick = async () => { if (!confirm("Supprimer cette fiche de la banque ?")) return; await api(`/api/admin/banque/${id}`, { method: "DELETE" }).catch((e) => toast(e.message)); fermer(); vueBanque(); };
  bg.querySelector("#bqFermer").onclick = fermer;
}
