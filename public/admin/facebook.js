// Admin → « Facebook » : publier une vidéo (Reel) sur la Page Facebook de Fichéo, tout de suite ou à une heure choisie.
// Utilise les outils communs de admin.js ($, esc, api, toast, main). Le jeton de la Page reste sur le serveur (chiffré), jamais ici.
const FB_ETATS = { envoi: "Envoi en cours", traitement: "Facebook prépare la vidéo", prete: "Prête", publiee: "Publiée", programmee: "Programmée", erreur: "Échec" };

async function vueFacebook() {
  const d = await api("/api/admin/facebook");
  const pret = d.pageId && d.jeton && !d.illisible;
  const dateFr = (ms) => new Date(ms).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const lignes = d.publications.map((p) => `<tr>
      <td>${dateFr(p.cree_le)}</td>
      <td>${esc((p.titre ? p.titre + " — " : "") + p.description.slice(0, 80))}${p.description.length > 80 ? "…" : ""}</td>
      <td>${p.quand ? dateFr(p.quand * 1000) : "Tout de suite"}</td>
      <td><b data-etat="${p.id}">${esc(FB_ETATS[p.etat] || p.etat)}</b>${p.erreur ? `<br><small class="muted">${esc(p.erreur)}</small>` : ""}</td>
      <td>${p.video_id && p.etat !== "erreur" ? `<button class="btn btn-ghost btn-sm" data-statut="${p.id}">Actualiser</button>` : ""}</td></tr>`).join("");
  main.innerHTML = `<h1>Publier sur Facebook</h1>
    <p class="muted" style="margin:6px 0 16px">Envoyez une vidéo verticale (Reel) sur la Page Facebook de Fichéo, tout de suite ou à l'heure de votre choix.</p>
    <form class="card" id="fbPage" novalidate><h2>La Page Facebook</h2>
      ${d.masterKey ? "" : `<p class="small" style="color:#B3261E;margin-bottom:8px">MASTER_KEY manque dans Cloudflare : le jeton ne peut pas être enregistré.</p>`}
      ${d.illisible ? `<p class="small" style="color:#B3261E;margin-bottom:8px">Le jeton enregistré ne se lit plus (MASTER_KEY a changé) : enregistrez-le de nouveau.</p>` : ""}
      ${pret ? `<p class="small" style="margin-bottom:8px">Page reliée : <b>${esc(d.pageNom || d.pageId)}</b> · jeton ${esc(d.jeton)} · ${d.jetonFin === 0 ? "<b style=\"color:#1E7B34\">permanent ✓</b>"
        : d.jetonFin ? `<b style="color:#B3261E">s'arrête le ${esc(dateFr(d.jetonFin * 1000))}</b> : collez un nouveau jeton avant cette date` : "durée inconnue"}</p>` : ""}
      ${d.secretApp ? "" : `<p class="small" style="color:#B3261E;margin-bottom:8px">Pour un jeton permanent, enregistrez d'abord la « Clé secrète de l'app » Meta dans l'onglet Réglages, partie « Réponse automatique sur WhatsApp » : c'est la même app Meta.</p>`}
      <label class="field" data-champ="pageId"><span>Identifiant de la Page</span><input class="input" name="pageId" inputmode="numeric" value="${esc(d.pageId)}" autocomplete="off">
        <small>Facebook → votre Page → « À propos » → « Transparence de la Page » : l'identifiant est une suite de chiffres.</small><small class="err" hidden></small></label>
      <label class="field" data-champ="jeton"><span>Jeton d'accès (copié dans l'Explorateur de l'API Graph)</span><input class="input" name="jeton" type="password" autocomplete="off" placeholder="${pret ? "Laissez vide pour garder le jeton actuel" : "Collez le jeton ici"}">
        <small>Le jeton de l'Explorateur suffit (icône 📋 à côté de « Token d'accès ») : Fichéo le prolonge et en tire lui-même le jeton permanent de la Page. Il est vérifié auprès de Facebook, chiffré, et n'est jamais réaffiché. Ne l'envoyez à personne, ni en photo.</small><small class="err" hidden></small></label>
      <button class="btn btn-accent btn-sm">Enregistrer</button></form>
    ${pret ? `<form class="card" id="fbReel" novalidate style="margin-top:16px"><h2>Nouvelle vidéo</h2>
      <p class="small muted" style="margin-bottom:10px">Deux formats : vertical 9:16 (fichier <b>-facebook-reels</b>, publié en Reel, 3 à 90 secondes) ou 4:5 (fichier <b>-facebook-4x5</b>, publié dans le fil d'actualité). Fichéo reconnaît le format tout seul. mp4, ${Math.round(d.maxOctets / 1048576)} Mo au plus. Aujourd'hui : ${d.aujourdhui} vidéo(s) sur ${d.parJour} permises par Facebook.</p>
      <div class="field" data-champ="video"><span>La vidéo</span>
        <label class="btn btn-ghost" style="align-self:flex-start;cursor:pointer">🎬 Choisir la vidéo<input name="video" type="file" accept="video/mp4" style="position:absolute;width:1px;height:1px;opacity:0"></label>
        <small id="fbFichier" class="muted">Aucune vidéo choisie.</small><div id="fbFormat" hidden style="margin-top:8px"></div><small class="err" hidden></small></div>
      <label class="field" data-champ="titre"><span>Titre (facultatif)</span><input class="input" name="titre" maxlength="100"><small class="err" hidden></small></label>
      <label class="field" data-champ="description"><span>Description</span><textarea class="input" name="description" rows="6" maxlength="${d.descriptionMax}"></textarea>
        <small>Le texte sous la vidéo, avec les #hashtags.</small><small class="err" hidden></small></label>
      <div class="field"><span>Quand ?</span>
        <label class="check"><input type="radio" name="moment" value="maintenant" checked> <span>Tout de suite</span></label>
        <label class="check"><input type="radio" name="moment" value="plus_tard"> <span>À une heure choisie</span></label></div>
      <label class="field" data-champ="quand" hidden id="fbQuand"><span>Date et heure</span><input class="input" name="quand" type="datetime-local">
        <small>Entre 15 minutes et 29 jours à partir de maintenant.</small><small class="err" hidden></small></label>
      <button class="btn btn-accent" id="fbEnvoyer">Envoyer sur Facebook</button></form>` : ""}
    <div class="card" style="margin-top:16px"><h2>Dernières vidéos</h2>
      ${lignes ? `<div class="defile"><table class="liste"><thead><tr><th>Envoyée le</th><th>Vidéo</th><th>Publication</th><th>État</th><th></th></tr></thead><tbody>${lignes}</tbody></table></div>`
        : `<p class="muted small">Aucune vidéo envoyée pour l'instant.</p>`}</div>`;

  const erreursChamps = (f, e) => { for (const [k, m] of Object.entries(e.erreurs || {})) { const err = f.querySelector(`[data-champ=${k}] .err`); if (err) { err.hidden = false; err.textContent = m; } } };
  const effacer = (f) => f.querySelectorAll(".err").forEach((x) => { x.hidden = true; x.textContent = ""; });

  $("#fbPage").onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target; effacer(f);
    const jeton = f.jeton.value.trim();
    if (!jeton && pret) { toast("Collez un nouveau jeton pour le changer."); return; }
    const b = f.querySelector("button"); b.disabled = true;
    try { const r = await api("/api/admin/facebook/reglages", { method: "POST", body: JSON.stringify({ pageId: f.pageId.value.trim(), jeton }) });
      toast(`Page « ${r.pageNom || r.pageId} » reliée${r.jetonFin === 0 ? ", jeton permanent." : r.sansSecret ? ". Jeton court : enregistrez la clé secrète de l'app pour un jeton permanent." : "."}`); await vueFacebook(); }
    catch (e) { erreursChamps(f, e); toast(e.message); b.disabled = false; }
  };

  const fr = $("#fbReel");
  if (fr) {
    // Reconnaître la bonne version (demande du propriétaire, 30/12/2026) : dans la galerie du téléphone, les versions TikTok,
    // Facebook Reels (9:16) et Facebook 4:5 se ressemblent. Le format et la durée sont lus ici, et la vidéo s'affiche pour vérifier la fin.
    // Largeur, hauteur et durée lues dans l'en-tête mp4 (boîtes « mvhd » et « tkhd »), sans dépendre du lecteur du téléphone.
    // La boîte « moov » est au début ou à la fin du fichier : on lit les 4 premiers et les 4 derniers Mo.
    const lireMp4 = async (f) => {
      const T = 4 * 1048576, morceaux = [await f.slice(0, Math.min(T, f.size)).arrayBuffer()];
      if (f.size > T) morceaux.push(await f.slice(Math.max(T, f.size - T)).arrayBuffer());
      let l = 0, h = 0, duree = 0;
      for (const m of morceaux) {
        const o = new Uint8Array(m), dv = new DataView(m);
        for (let i = 4; i + 4 < o.length; i++) {
          if (o[i] === 0x6d && o[i + 1] === 0x76 && o[i + 2] === 0x68 && o[i + 3] === 0x64 && !duree) { // mvhd
            const v = o[i + 4], b = i + 8;
            if (v === 1 && b + 28 <= o.length) { const ech = dv.getUint32(b + 16); duree = ech ? Number(dv.getBigUint64(b + 20)) / ech : 0; }
            else if (b + 16 <= o.length) { const ech = dv.getUint32(b + 8); duree = ech ? dv.getUint32(b + 12) / ech : 0; }
          }
          if (o[i] === 0x74 && o[i + 1] === 0x6b && o[i + 2] === 0x68 && o[i + 3] === 0x64) { // tkhd : largeur et hauteur à la fin (16.16)
            const taille = dv.getUint32(i - 4), fin = i - 4 + taille;
            if (taille > 80 && fin <= o.length) { const lw = dv.getUint32(fin - 8) / 65536, lh = dv.getUint32(fin - 4) / 65536; if (lw && lh) { l = Math.round(lw); h = Math.round(lh); } }
          }
        }
        if (l && duree) break;
      }
      return l && h && duree ? { l, h, duree } : null;
    };
    let analyse = null, apercuUrl = null;
    const boite = $("#fbFormat");
    const ligne = (ok, texte) => `<p class="small" style="margin:4px 0;color:${ok ? "#1E7B34" : "#B3261E"}"><b>${ok ? "✓" : "✗"}</b> ${texte}</p>`;
    fr.video.onchange = () => {
      const f = fr.video.files[0]; analyse = null;
      $("#fbFichier").textContent = f ? `${f.name} (${(f.size / 1048576).toFixed(1).replace(".", ",")} Mo)` : "Aucune vidéo choisie.";
      if (apercuUrl) { URL.revokeObjectURL(apercuUrl); apercuUrl = null; }
      if (!f) { boite.hidden = true; boite.innerHTML = ""; return; }
      apercuUrl = URL.createObjectURL(f);
      boite.hidden = false;
      boite.innerHTML = `<p class="small muted">Lecture de la vidéo…</p><video id="fbApercu" src="${apercuUrl}" controls playsinline preload="metadata" style="width:150px;max-height:270px;border-radius:8px;background:#000;margin-top:6px"></video>`;
      lireMp4(f).then((m) => {
        if (fr.video.files[0] !== f) return;
        if (!m) { analyse = { ok: true, inconnu: true }; boite.querySelector("p").outerHTML = `<p class="small muted">Format non reconnu : vérifiez vous-même qu'elle est verticale et sans « lien dans la bio ».</p>`; return; }
        const { l, h, duree } = m, r = l / h;
        const vertical = Math.abs(r - 9 / 16) < 0.02, quatreCinq = Math.abs(r - 4 / 5) < 0.02;
        const dureeOk = duree >= 3 && duree <= 90, nom = f.name.toLowerCase();
        const fb = /facebook|fb/.test(nom), tiktok = !fb && /ficheo-/.test(nom);
        analyse = { ok: (vertical && dureeOk) || quatreCinq, vertical, quatreCinq, dureeOk, format: quatreCinq ? "fil" : "reel" };
        fr.querySelectorAll("[name=moment]")[1].disabled = quatreCinq;
        if (quatreCinq) { fr.moment.value = "maintenant"; $("#fbQuand").hidden = true; }
        const s = Math.round(duree);
        boite.querySelector("p").outerHTML = (vertical ? ligne(true, `Format Reels : vertical 9:16 (${l} × ${h})`)
            : quatreCinq ? ligne(true, `Format 4:5 (${l} × ${h}) : elle sera publiée comme <b>vidéo du fil d'actualité</b> de la Page (pas comme Reel), tout de suite.`)
            : ligne(false, `Format ${l} × ${h} : les Reels demandent une vidéo verticale 9:16.`))
          + (quatreCinq ? ligne(true, `Durée : ${s} s`) : ligne(dureeOk, `Durée : ${s} s${dureeOk ? "" : " (les Reels vont de 3 à 90 secondes)"}`))
          + (vertical || quatreCinq ? (fb ? ligne(true, "Version Facebook (le nom du fichier contient « facebook »)")
            : `<p class="small" style="margin:4px 0;color:#8A5A00"><b>⚠</b> ${tiktok ? "Ce nom ressemble à la version <b>TikTok</b>" : "Version inconnue"} : écoutez la fin. La version TikTok dit « lien dans la bio », la version Facebook ne le dit pas.</p>`) : "");
      }).catch(() => { analyse = { ok: true, inconnu: true }; });
    };
    fr.querySelectorAll("[name=moment]").forEach((x) => (x.onchange = () => { $("#fbQuand").hidden = fr.moment.value !== "plus_tard"; }));
    fr.onsubmit = async (ev) => {
      ev.preventDefault(); effacer(fr);
      const fichier = fr.video.files[0];
      if (!fichier) { erreursChamps(fr, { erreurs: { video: "Choisissez la vidéo (fichier mp4)." } }); return; }
      if (analyse && !analyse.ok) { erreursChamps(fr, { erreurs: { video: analyse.vertical ? "Durée hors limites (3 à 90 secondes)." : "Format non accepté : vidéo verticale 9:16 (Reel) ou 4:5 (fil d'actualité)." } }); return; }
      if (fichier.size > d.maxOctets) { erreursChamps(fr, { erreurs: { video: `Vidéo trop lourde (${Math.round(d.maxOctets / 1048576)} Mo au plus).` } }); return; }
      const fd = new FormData();
      fd.append("video", fichier); fd.append("titre", fr.titre.value.trim()); fd.append("description", fr.description.value.trim());
      fd.append("format", analyse?.format === "fil" ? "fil" : "reel");
      if (fr.moment.value === "plus_tard") {
        const t = fr.quand.value ? new Date(fr.quand.value).getTime() : NaN;
        if (!(t > Date.now() + 15 * 60_000)) { erreursChamps(fr, { erreurs: { quand: "Choisissez une heure au moins 15 minutes plus tard." } }); return; }
        fd.append("quand", String(Math.floor(t / 1000)));
      }
      const b = $("#fbEnvoyer"); b.disabled = true; b.textContent = "Envoi en cours… ne fermez pas la page";
      try {
        const r = await api("/api/admin/facebook/reels", { method: "POST", body: fd, headers: {} });
        toast(r.etat === "programmee" ? "Vidéo programmée sur Facebook." : "Vidéo envoyée : Facebook la publie dans quelques minutes.");
        await vueFacebook();
      } catch (e) { erreursChamps(fr, e); toast(e.message); b.disabled = false; b.textContent = "Envoyer sur Facebook"; }
    };
  }

  main.querySelectorAll("[data-statut]").forEach((bt) => (bt.onclick = async () => {
    bt.disabled = true;
    try { const r = await api(`/api/admin/facebook/reels/${encodeURIComponent(bt.dataset.statut)}/statut`);
      const cel = main.querySelector(`[data-etat="${bt.dataset.statut}"]`); if (cel) cel.textContent = FB_ETATS[r.etat] || r.etat; }
    catch (e) { toast(e.message); }
    bt.disabled = false;
  }));
}
