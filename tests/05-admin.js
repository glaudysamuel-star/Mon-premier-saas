// Espace admin (5.7) : vue d'ensemble, utilisateurs (recherche, fiche, jours, suspension), paiements
// (remboursement, export CSV), offres, réglages, journaux, puis les écrans sur téléphone et ordinateur.
const { chromium } = require("playwright");
const { B, M, SECRET, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur } = require("./outils");
const { ok, section, fin } = suite("05-admin");

(async () => {
  const nav = await chromium.launch();
  let reglagesAvant = [];
  try {
    remiseAZero(); sql("DELETE FROM commandes WHERE id = 'cmd_aaaaaaaaaaaaaaaaaaaa'");
    const A = await session(1), E = await session(2);
    reglagesAvant = sql("SELECT cle, valeur FROM reglages WHERE cle LIKE 'general.%'");

    sql("UPDATE users SET role='user', suspendu=0, nom='Second Enseignant', whatsapp='+2250700000002', cgu_at=COALESCE(cgu_at,1), essai_fin=1000, abonne_jusqua=NULL WHERE id='dev:2'");
    sql("UPDATE users SET whatsapp=COALESCE(whatsapp,'+2250700000001'), cgu_at=COALESCE(cgu_at,1) WHERE id='dev:1'");
    section("Droits");
    for (const p of ['/api/admin/vue','/api/admin/utilisateurs','/api/admin/journaux','/api/admin/offres','/api/admin/reglages']) ok((await appel(E,p)).s===403,`enseignant refusé : ${p}`);
    ok((await appel(E,'/api/admin/utilisateurs/dev:1/jours','POST',{jours:999,motif:'pirate'})).s===403,'enseignant ne peut pas ajouter de jours');
    section("vue d'ensemble : une vente réelle simulée");
    const now=Date.now();sql(`DELETE FROM commandes WHERE id='cmd_aaaaaaaaaaaaaaaaaaaa'`);
    sql(`INSERT INTO commandes (id,user_id,offre_id,offre_nom,montant_xof,duree_jours,statut,mode,cree_le,payee_le,net,moyen) VALUES ('cmd_aaaaaaaaaaaaaaaaaaaa','dev:2','mois','1 mois',1000,30,'payee','live',${now},${now},'961.00','WAVE')`);
    const v=(await appel(A,'/api/admin/vue')).j;
    ok(v.ca.jour.brut>=1000&&v.ca.jour.net>=961,`CA du jour : ${v.ca.jour.brut} F, reçu ${v.ca.jour.net} F`);
    const sandboxBrut=sql("SELECT COALESCE(SUM(montant_xof),0) s FROM commandes WHERE statut='payee' AND mode='live'")[0].s;ok(v.ca.total.brut===sandboxBrut,'les paiements de TEST ne comptent pas dans le chiffre d\'affaires');
    ok(v.serie.length===30&&v.serie[29].brut>=1000,'série de 30 jours, aujourd\'hui inclus');
    ok(v.parOffre.some(o=>o.offre_nom==='1 mois'),'revenus par formule');
    sql(`INSERT INTO classes (id,user_id,data,updated_at,deleted) VALUES ('usageTest','dev:2','{"eleves":[{"id":"e1","nom":"KONAN Paul"}]}',${now},0) ON CONFLICT(id) DO UPDATE SET deleted=0`);
    const u2=(await appel(A,'/api/admin/vue')).j.usage;
    ok(u2&&u2.classe>=1&&u2.eleves>=1&&u2.payeurs>=1&&u2.inscrits>=u2.classe&&Number.isInteger(u2.revenus7)&&Number.isInteger(u2.finEssai7),`utilisation : ${u2.classe} avec une classe, ${u2.eleves} avec des élèves, ${u2.imprime} ont imprimé, ${u2.payeurs} ont payé`);
    sql(`DELETE FROM classes WHERE id='usageTest'`);
    section("utilisateurs");
    let l=(await appel(A,'/api/admin/utilisateurs?q=test2')).j;ok(l.utilisateurs.length===1&&l.utilisateurs[0].id==='dev:2','recherche par email');
    l=(await appel(A,'/api/admin/utilisateurs?q=0700000002')).j;ok(l.utilisateurs.some(u=>u.id==='dev:2'),'recherche par numéro WhatsApp (format 07…)');
    l=(await appel(A,'/api/admin/utilisateurs?statut=expire')).j;ok(l.utilisateurs.some(u=>u.id==='dev:2')&&l.utilisateurs.every(u=>u.statut==='expire'),'filtre « Expiré »');
    l=(await appel(A,"/api/admin/utilisateurs?q=%25")).j;ok(l.utilisateurs.length===0,'« % » cherché comme un caractère, pas comme joker');
    section("CSV + protection formules");
    sql("UPDATE users SET nom='=HYPERLINK(\"http://x\")' WHERE id='dev:2'");
    const c=await appel(A,'/api/admin/utilisateurs?format=csv');ok(c.h.get('content-type').startsWith('text/csv')&&c.t.replace(/^\uFEFF/,'').startsWith('Nom;Email'),'export CSV (Excel, séparateur ;)');
    const raw=new Uint8Array(await (await fetch(B+'/api/admin/utilisateurs?format=csv',{headers:{cookie:A}})).arrayBuffer());ok(raw[0]===0xEF&&raw[1]===0xBB&&raw[2]===0xBF,'CSV avec BOM UTF-8 (accents corrects dans Excel)');
    ok(c.t.includes(`"'=HYPERLINK(""http://x"")"`),'formule désamorcée dans le CSV');
    ok(/;Enseignant;/.test(c.t)&&!/;enseignant;/.test(c.t),'profil écrit en clair dans le CSV (Enseignant)');
    ok((await appel(E,'/api/admin/utilisateurs?format=csv')).s===403,'enseignant ne peut pas exporter');
    sql("UPDATE users SET nom='Second Enseignant' WHERE id='dev:2'");
    section("fiche + jours");
    ok((await appel(A,'/api/admin/utilisateurs/dev:2')).j.utilisateur.email==='test2@exemple.ci','fiche utilisateur');
    ok((await appel(A,'/api/admin/utilisateurs/inconnu:9')).s===404,'utilisateur inconnu : 404');
    let r=await appel(A,'/api/admin/utilisateurs/dev:2/jours','POST',{jours:0,motif:''});ok(r.s===400&&r.j.erreurs.jours&&r.j.erreurs.motif,'jours : 0 jour et motif vide refusés');
    r=await appel(A,'/api/admin/utilisateurs/dev:2/jours','POST',{jours:'30',motif:'ok ok'});ok(r.s===400,'jours : texte au lieu d\'un nombre refusé');
    const t0=Date.now();r=await appel(A,'/api/admin/utilisateurs/dev:2/jours','POST',{jours:30,motif:'Paiement Wave reçu sur WhatsApp'});
    ok(r.s===200&&Math.abs(r.j.abonneJusqua-(t0+30*J))<60e3,'30 jours ajoutés à partir d\'aujourd\'hui (accès expiré)');
    r=await appel(A,'/api/admin/utilisateurs/dev:2/jours','POST',{jours:10,motif:'Geste'});ok(Math.abs(r.j.abonneJusqua-(t0+40*J))<60e3,'10 jours de plus ajoutés à la fin de l\'accès en cours');
    ok((await appel(E,'/api/me')).j.acces.statut==='abonne','l\'enseignant est bien abonné');
    const dr=sql("SELECT origine, motif, admin_id FROM droits WHERE user_id='dev:2' AND origine='manuel' ORDER BY id DESC LIMIT 1")[0];ok(dr&&dr.motif==='Geste'&&dr.admin_id==='dev:1','période « manuel » enregistrée avec motif et admin');
    section("suspension");
    ok((await appel(A,'/api/admin/utilisateurs/dev:1/suspension','POST',{suspendu:true,motif:'test'})).s===400,'impossible de suspendre son propre compte / le super-admin');
    ok((await appel(A,'/api/admin/utilisateurs/dev:2/suspension','POST',{suspendu:true})).s===400,'suspension sans motif refusée');
    ok((await appel(A,'/api/admin/utilisateurs/dev:2/suspension','POST',{suspendu:true,motif:'Fraude suspectée'})).s===200,'compte suspendu');
    const me=(await appel(E,'/api/me')).j.acces;ok(me.statut==='suspendu'&&!me.peutImprimer,'compte suspendu : impression bloquée');
    ok((await appel(E,'/api/paiement/commande','POST',{offre:'carnet10'})).s===403,'compte suspendu : paiement bloqué');
    ok((await appel(E,'/api/me/export')).s===200,'compte suspendu : export des données toujours possible');
    await appel(A,'/api/admin/utilisateurs/dev:2/suspension','POST',{suspendu:false,motif:'Vérifié'});ok((await appel(E,'/api/me')).j.acces.peutImprimer,'compte réactivé');
    section("remboursement (vrai parcours via l'imitation SasPay)");
    sql("UPDATE commandes SET statut='echouee' WHERE statut='en_attente'");sql("UPDATE users SET abonne_jusqua=NULL WHERE id='dev:1'");
    const tPaie=Date.now();const cmd=(await appel(A,'/api/paiement/commande','POST',{offre:'annee'})).j.commande.id;const sid=sql(`SELECT saspay_session_id s FROM commandes WHERE id='${cmd}'`)[0].s;
    await fetch(`${M}/__payer?s=${sid}&phone=0500000000&webhook=${SECRET}`);await sleep(1500);
    const avant=sql("SELECT abonne_jusqua a FROM users WHERE id='dev:1'")[0].a;const fa=new Date(tPaie);ok(avant===Date.UTC(fa.getUTCMonth()>=5?fa.getUTCFullYear()+1:fa.getUTCFullYear(),8,1),'paiement année scolaire réussi (jusqu’au 31 août)');
    ok((await appel(A,`/api/admin/commandes/${cmd}/rembourser`,'POST',{})).s===400,'remboursement sans motif refusé');
    r=await appel(A,`/api/admin/commandes/${cmd}/rembourser`,'POST',{motif:'Double paiement'});
    const apres=sql("SELECT abonne_jusqua a FROM users WHERE id='dev:1'")[0].a;
    ok(r.s===200&&apres<=Date.now()&&apres>=tPaie,'remboursé : la période achetée est retirée');
    ok(sql(`SELECT statut FROM commandes WHERE id='${cmd}'`)[0].statut==='remboursee','commande « Remboursée »');
    ok((await appel(A,`/api/admin/commandes/${cmd}/rembourser`,'POST',{motif:'encore'})).s===409,'impossible de rembourser deux fois');
    ok((await appel(A,'/api/admin/commandes?statut=remboursee')).j.commandes.some(c=>c.id===cmd),'filtre « Remboursée »');
    const cc=await appel(A,'/api/admin/commandes?format=csv&mode=live');ok(cc.t.replace(/^\uFEFF/,'').startsWith('Commande;')&&cc.t.includes('961'),'export CSV des paiements (avec le net reçu)');
    section("offres");
    sql("UPDATE users SET role='admin' WHERE id='dev:2'");
    ok((await appel(E,'/api/admin/offres')).s===200,'un admin (non super-admin) peut lire les offres');
    ok((await appel(E,'/api/admin/offres/carnet10','POST',{nom:'Carnet',prix_xof:1,fiches:10,ordre:2,active:true,mise_en_avant:false})).s===403,'… mais pas les modifier');
    ok((await appel(E,'/api/admin/reglages','POST',{whatsapp:'0712345678'})).s===403,'… ni les réglages');
    sql("UPDATE users SET role='user' WHERE id='dev:2'");
    r=await appel(A,'/api/admin/offres/carnet10','POST',{nom:'',prix_xof:50,fiches:0,ordre:2,active:true,mise_en_avant:false});ok(r.s===400&&r.j.erreurs.nom&&r.j.erreurs.prix_xof&&r.j.erreurs.fiches,'offre : valeurs invalides refusées');
    r=await appel(A,'/api/admin/offres/carnet10','POST',{nom:'Carnet de 12 fiches',prix_xof:600,fiches:12,ordre:2,active:true,mise_en_avant:false});ok(r.s===200,'carnet passé à 12 fiches pour 600 F');
    const oc=sql("SELECT prix_xof, fiches FROM offres WHERE id='carnet10'")[0];ok(oc.prix_xof===600&&oc.fiches===12,'… enregistré (le carnet n\'est plus vendu aux enseignants)');
    r=await appel(A,'/api/admin/offres/annee','POST',{nom:'Année scolaire',prix_xof:2500,duree_jours:1,ordre:1,active:true,mise_en_avant:true});
    ok(r.s===200&&sql("SELECT type, duree_jours FROM offres WHERE id='annee'")[0].type==='annee_scolaire','année scolaire : le type ne change pas (la durée envoyée est ignorée)');
    await appel(A,'/api/admin/offres/annee','POST',{nom:'Année scolaire',prix_xof:2500,ordre:1,active:false,mise_en_avant:true});
    r=await appel(A,'/api/admin/offres/carnet10','POST',{nom:'Carnet de 10 fiches',prix_xof:500,fiches:10,ordre:2,active:false,mise_en_avant:false});ok(r.s===400,'impossible de désactiver toutes les offres');
    await appel(A,'/api/admin/offres/annee','POST',{nom:'Année scolaire',prix_xof:2500,ordre:1,active:true,mise_en_avant:true});
    await appel(A,'/api/admin/offres/carnet10','POST',{nom:'Carnet de 10 fiches',prix_xof:500,fiches:10,ordre:2,active:false,mise_en_avant:false});
    section("réglages");
    r=await appel(A,'/api/admin/reglages','POST',{whatsapp:'12345',email:'pas-un-email'});ok(r.s===400&&r.j.erreurs.whatsapp&&r.j.erreurs.email,'réglages : numéro et email invalides refusés');
    await appel(A,'/api/admin/reglages','POST',{whatsapp:'07 12 34 56 78',email:'contact@ficheo.ci'});
    const cfg=(await appel(E,'/api/config')).j;ok(cfg.whatsapp==='2250712345678'&&cfg.contactEmail==='contact@ficheo.ci','réglages appliqués (/api/config)');
    section("journaux");
    const jr=(await appel(A,'/api/admin/journaux')).j;ok(['utilisateur:jours','utilisateur:suspendre','commande:rembourser','offre:modifier','reglages:general','utilisateurs:export'].every(a=>jr.actions.some(x=>x.action===a)),'chaque action est dans le journal');
    ok(!JSON.stringify(jr).includes(SECRET)&&!/sk_test_[A-Za-z0-9]{6}/.test(JSON.stringify(jr)),'aucun secret dans les journaux');

    section("Sauvegarde de la base (super-admin)");
    sql("DELETE FROM rate");
    // Une classe à sauvegarder, quel que soit l'état de la base de test (le test ne dépend plus des autres)
    sql(`INSERT OR REPLACE INTO classes (id, user_id, data, updated_at) VALUES ('sauvegarde-test', 'dev:2', '{"classe":"CM1 A"}', ${Date.now()})`);
    const sv = await fetch(B + "/api/admin/sauvegarde", { headers: { cookie: A } });
    const sauvegarde = await sv.text();
    ok(sv.status === 200 && /attachment; filename="ficheo-sauvegarde-\d{4}-\d\d-\d\d\.sql"/.test(sv.headers.get("content-disposition")), "sauvegarde téléchargée (fichier .sql daté)");
    ok(/INSERT OR REPLACE INTO "users"/.test(sauvegarde) && /INSERT OR REPLACE INTO "classes"/.test(sauvegarde) && /INSERT OR REPLACE INTO "commandes"/.test(sauvegarde),
      "elle contient comptes, classes et paiements");
    ok(!/INSERT OR REPLACE INTO "(sessions|rate)"/.test(sauvegarde) && !/INTO "reglages"[^\n]*'saspay\./.test(sauvegarde) && !/sk_(test|live)_[A-Za-z0-9]{4}|whsec_[A-Za-z0-9]{6}/.test(sauvegarde),
      "ni sessions, ni clés SasPay (même chiffrées), ni secrets");
    {
      const fs = require("fs"), os = require("os"), path = require("path"), f = path.join(os.tmpdir(), `ficheo-sauv-${process.pid}.sql`);
      fs.writeFileSync(f, sauvegarde);
      const tables = ["users", "classes", "commandes", "droits", "offres", "impressions"];
      const restaure = JSON.parse(require("child_process").execFileSync("python3", ["-c",
        "import sqlite3,sys,json;c=sqlite3.connect(':memory:');c.executescript(open(sys.argv[1]).read());print(json.dumps({t:c.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0] for t in sys.argv[2:]}))",
        f, ...tables]).toString());
      fs.unlinkSync(f);
      const origine = Object.fromEntries(tables.map((t) => [t, sql(`SELECT COUNT(*) n FROM ${t}`)[0].n]));
      ok(JSON.stringify(restaure) === JSON.stringify(origine), "restaurée dans une base VIDE : mêmes nombres de lignes " + JSON.stringify(restaure));
    }
    sql("DELETE FROM classes WHERE id = 'sauvegarde-test'");
    ok((await appel(E, "/api/admin/sauvegarde")).s === 403, "un enseignant ne peut pas la télécharger");
    sql("UPDATE users SET role = 'admin' WHERE id = 'dev:2'");
    ok((await appel(E, "/api/admin/sauvegarde")).s === 403, "un admin simple non plus (réservée au super-admin)");
    sql("UPDATE users SET role = 'user' WHERE id = 'dev:2'");
    ok((await appel(A, "/api/admin/journaux")).j.actions.some((x) => x.action === "base:sauvegarde"), "le téléchargement est inscrit au journal");

    section("Alerte des paiements en attente : tentés ou seulement ouverts");
    {
      sql("DELETE FROM rate"); const t = Date.now() - 2 * 3600_000;
      sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, type, fiches, statut, mode, cree_le, saspay_transaction_id)
           VALUES ('cmd_alerte000000000001', 'dev:2', 'annee', 'Année scolaire', 2000, 0, 'annee_scolaire', 0, 'en_attente', 'live', ${t}, 'tx-alerte'),
                  ('cmd_alerte000000000002', 'dev:2', 'annee', 'Année scolaire', 2000, 0, 'annee_scolaire', 0, 'en_attente', 'live', ${t}, NULL)`);
      const al = (await appel(A, "/api/admin/vue")).j.alertes;
      ok(al.enAttente >= 2 && al.enAttenteTentes >= 1 && al.enAttente - al.enAttenteTentes >= 1, `alerte séparée : ${al.enAttenteTentes} tenté(s), ${al.enAttente - al.enAttenteTentes} page(s) ouverte(s) sans paiement`);
      sql("DELETE FROM commandes WHERE id IN ('cmd_alerte000000000001', 'cmd_alerte000000000002')");
    }

    section("Statistiques par profil, écoles et directeurs");
    {
      sql("DELETE FROM rate");
      const t = Date.now();
      for (const k of [3, 5, 6, 7]) await session(k); // comptes de test créés ici, sans dépendre des autres tests
      sql(`UPDATE users SET profil = 'directeur', type_ecole = 'prive', cgu_at = COALESCE(cgu_at, ${t}) WHERE id = 'dev:3'`);
      sql(`INSERT OR REPLACE INTO ecoles (id, directeur_id, nom, drena, iepp, secteur, code, cree_le) VALUES ('eco_stats', 'dev:3', 'EPP Stats', 'Divo', 'Divo 3', '', 'STATS1', ${t})`);
      sql(`INSERT OR REPLACE INTO membres (id, user_id, ecole_id, statut, demande_le, accepte_le) VALUES ('mb_s1', 'dev:5', 'eco_stats', 'accepte', ${t}, ${t}), ('mb_s2', 'dev:6', 'eco_stats', 'accepte', ${t}, ${t}), ('mb_s3', 'dev:7', 'eco_stats', 'en_attente', ${t}, NULL)`);
      const st = (await appel(A, "/api/admin/statistiques")).j;
      const n = (pr) => (st.profils.find((x) => x.profil === pr) || {}).inscrits || 0;
      const base = sql("SELECT COALESCE(profil, 'enseignant') AS p, COUNT(*) AS n FROM users WHERE cgu_at IS NOT NULL GROUP BY 1");
      ok(base.every((b) => n(b.p) === b.n), "nombre d'utilisateurs par catégorie : identique à la base " + JSON.stringify(st.profils.map((x) => [x.profil, x.inscrits])));
      const ecole = st.directeurs.top.find((e) => e.nom === "EPP Stats");
      ok(ecole && ecole.enseignants === 2 && ecole.attente === 1 && ecole.type === "prive" && st.ecolesType.some((x) => x.type === "prive" && x.n >= 1),
        "directeurs : 2 enseignants rattachés et 1 en attente pour l'école, école privée comptée ");
      ok(st.directeurs.ecoles >= 1 && st.directeurs.moyenne > 0 && st.directeurs.tranches.length === 5, `enseignants par directeur : moyenne ${st.directeurs.moyenne}, médiane ${st.directeurs.mediane}`);
      sql(`UPDATE users SET drena = 'Divo', abonne_jusqua = ${t + 30 * 86400_000} WHERE id = 'dev:5'`);
      const st2 = (await appel(A, "/api/admin/statistiques")).j, divo = st2.drenas.find((x) => /^divo$/i.test(x.drena));
      const attendu = sql(`SELECT COUNT(*) AS n FROM users WHERE cgu_at IS NOT NULL AND TRIM(drena) = 'Divo' COLLATE NOCASE AND suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ${Date.now()} OR acces_vie = 1)`)[0].n;
      ok(divo && divo.abonnes === attendu && attendu >= 1, `abonnés par DRENA : Divo ${divo && divo.abonnes} abonné(s) sur ${divo && divo.n} inscrit(s)`);
      const ie = st2.ieppsAbonnes.find((x) => /^divo 3$/i.test(x.iepp) && /^divo$/i.test(x.drena));
      const attIe = sql(`SELECT COUNT(*) AS n FROM users WHERE cgu_at IS NOT NULL AND TRIM(iepp) = 'Divo 3' COLLATE NOCASE AND TRIM(drena) = 'Divo' COLLATE NOCASE AND suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ${Date.now()} OR acces_vie = 1)`)[0].n;
      ok(ie && ie.abonnes === attIe, `abonnés par IEPP : Divo 3 ${ie && ie.abonnes} abonné(s) sur ${ie && ie.n} inscrit(s)`);
      sql("UPDATE users SET secteur = 'Boudoukou', iepp = 'Divo 3' WHERE id = 'dev:5'");
      const st3 = (await appel(A, "/api/admin/statistiques")).j, se = st3.secteursAbonnes.find((x) => /^boudoukou$/i.test(x.secteur) && /^divo 3$/i.test(x.iepp));
      const attSe = sql(`SELECT COUNT(*) AS n FROM users WHERE cgu_at IS NOT NULL AND TRIM(secteur) = 'Boudoukou' COLLATE NOCASE AND TRIM(iepp) = 'Divo 3' COLLATE NOCASE AND suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ${Date.now()} OR acces_vie = 1)`)[0].n;
      ok(se && se.abonnes === attSe && attSe >= 1, `abonnés par secteur pédagogique : Boudoukou ${se && se.abonnes} abonné(s) sur ${se && se.n} inscrit(s)`);
      sql("UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:5'");
      ok((await appel(E, "/api/admin/statistiques")).s === 403, "un enseignant ne voit pas les statistiques");
      sql("DELETE FROM membres WHERE id IN ('mb_s1', 'mb_s2', 'mb_s3')"); sql("DELETE FROM ecoles WHERE id = 'eco_stats'");
      sql("UPDATE users SET profil = 'enseignant', type_ecole = NULL WHERE id = 'dev:3'");
    }

    section("Écrans (téléphone et ordinateur)");
    sql("DELETE FROM rate");
    for (const appareil of ["telephone", "ordinateur"]) {
      const p = await page(nav, appareil, A), max = appareil === "telephone" ? 360 : 1280;
      for (const t of ["vue", "statistiques", "utilisateurs", "utilisateurs/dev%3A2", "commandes", "offres", "paiement", "reglages", "journaux", "journaux?voir=webhooks"]) {
        await p.goto(B + "/admin/#/" + t); await sleep(1200);
        const w = await largeur(p);
        ok(w <= max && !(await p.$(".alert-error")), `${appareil}, écran ${t} : affiché, sans débordement (${w}px)`);
      }
      if (appareil === "telephone") {
        await p.goto(B + "/admin/#/utilisateurs"); await p.waitForSelector("table.liste tbody tr");
        const badges = await p.$$eval("table.liste tbody tr", (rs) => rs.map((r) => r.querySelector("td .st[class*=profil-]")?.textContent || ""));
        ok(badges.length > 0 && badges.every((b) => ["Enseignant", "Directeur", "Conseiller"].includes(b)) && (await p.textContent("table.liste thead th")) === "Utilisateur",
          "liste des utilisateurs : profil affiché pour chacun (Enseignant, Directeur ou Conseiller)");
        await p.goto(B + "/admin/#/utilisateurs/dev%3A2"); await sleep(1000);
        await p.click("#ajJours"); await p.fill("[name=motif]", "Essai depuis l'écran");
        await p.click(".dlg button[type=submit]"); await sleep(1200);
        ok((await p.textContent("#toast")).includes("Accès prolongé"), "ajout de jours depuis la fenêtre de l'écran");
        // Contacter : modèles selon le statut, liens WhatsApp et email préremplis
        sql(`UPDATE users SET suspendu = 0, abonne_jusqua = NULL, essai_fin = ${Date.now() + 2 * J} WHERE id = 'dev:2'`);
        await p.goto(B + "/admin/#/utilisateurs/dev%3A2"); await p.reload(); await p.waitForSelector("#cModele option", { state: "attached" }); await sleep(400);
        let modeles = await p.$$eval("#cModele option", (o) => o.map((x) => x.value));
        ok(modeles.includes("demarrer") && modeles.includes("finessai") && /^https:\/\/wa\.me\/225\d{10}\?text=.*Fich%C3%A9o/.test(await p.getAttribute("#cWa", "href")),
          "contacter (essai) : modèles d'aide et lien WhatsApp avec le message");
        {
          // Bienvenue : lien de la chaîne WhatsApp (Réglages) repris dans le message
          const avant = sql("SELECT valeur FROM reglages WHERE cle = 'general.chaine'");
          sql("INSERT INTO reglages (cle, valeur) VALUES ('general.chaine', 'https://whatsapp.com/channel/0029TestChaine') ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur");
          await p.reload(); await p.waitForSelector("#cModele option", { state: "attached" }); await sleep(400);
          await p.selectOption("#cModele", "bienvenue");
          const t = await p.inputValue("#cTexte");
          ok(/Bienvenue/.test(t) && t.includes("https://whatsapp.com/channel/0029TestChaine") && /personne ne voit votre numéro/.test(t) && /Créez votre classe/.test(t),
            "modèle Bienvenue : bienvenue, lien de la chaîne WhatsApp et premiers pas de l'enseignant");
          if (avant.length) sql(`UPDATE reglages SET valeur = '${avant[0].valeur.replace(/'/g, "''")}' WHERE cle = 'general.chaine'`); else sql("DELETE FROM reglages WHERE cle = 'general.chaine'");
          await p.reload(); await p.waitForSelector("#cModele option", { state: "attached" }); await sleep(400);
        }
        await p.fill("#cTexte", "Bonjour, test & ? # é");
        ok((await p.getAttribute("#cWa", "href")).endsWith("?text=" + encodeURIComponent("Bonjour, test & ? # é")), "contacter : le message modifié est repris, caractères spéciaux encodés");
        ok((await p.getAttribute("#cMail", "href")).startsWith("mailto:test2@exemple.ci?subject="), "contacter : lien email avec l'objet et le message");
        sql("UPDATE users SET whatsapp = NULL, cgu_at = NULL, essai_fin = NULL WHERE id = 'dev:2'");
        await p.reload(); await p.waitForSelector("#cModele option", { state: "attached" }); await sleep(400);
        modeles = await p.$$eval("#cModele option", (o) => o.map((x) => x.value));
        ok(modeles[0] === "relance" && !(await p.$("#cWa")) && (await p.inputValue("#cTexte")).includes(B + "/app/"),
          "contacter (nouveau) : relance par email seulement, avec le lien de l'application");
        remiseAZero();
      }
      ok(p.erreurs.length === 0, `${appareil} : aucune erreur JavaScript ` + p.erreurs.join(" | "));
      await p.context().close();
    }
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]); if (process.env.DEBUG) console.error(e);
  } finally {
    sql("DELETE FROM commandes WHERE id = 'cmd_aaaaaaaaaaaaaaaaaaaa'");
    sql("DELETE FROM reglages WHERE cle LIKE 'general.%'");
    for (const r of reglagesAvant) sql(`INSERT INTO reglages (cle, valeur, maj_le) VALUES ('${r.cle}', '${String(r.valeur).replace(/'/g, "''")}', ${Date.now()})`);
    remiseAZero();
    await nav.close();
    fin();
  }
})();
