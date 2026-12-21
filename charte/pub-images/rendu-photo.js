// node rendu-photo.js → ficheo-pub-photo-N.png (1080 × 1350) à partir d'une photo
const { chromium } = require('playwright');
const path = require('path');
const V = '../video/';
const A = [
 { photo:'photo-enseignante-classe.png', tag:'Fiches PNAPAS', h:'Je saisis,<br><b>Fichéo prépare.</b>', p:'ASER, plan de session, fiche de réflexion : vos fiches prêtes à imprimer.', tel:'ce-que-fait-ficheo/cap-fiche-tel.png' },
 { photo:'photo-enseignante-classe.png', tag:'Notes et bulletins', h:'Je note,<br><b>Fichéo calcule.</b>', p:'Moyennes, rangs et bulletins tout seuls. Même sans connexion.', tel:'bulletins/cap-bul-tel.png' },
 { photo:'photo-enseignante-classe.png', tag:'Aide IA', h:'Je demande,<br><b>l\'IA remplit.</b>', p:'Votre fiche de leçon APC remplie en quelques secondes.', tel:'aide-ia/cap-rempli.png' },
 { photo:'photo-enseignant-classe.png', tag:'Registre d\'appel', h:'J\'appelle,<br><b>c\'est noté.</b>', p:'L\'appel chaque matin sur le téléphone, le registre du mois imprimé.', tel:'registre-appel/cap-appel.png' },
 { photo:'photo-enseignant-classe.png', tag:'Directeurs', h:'Toute mon école,<br><b>un seul écran.</b>', p:'Effectifs, moyennes, admis et ASER, classe par classe.', tel:'directeurs/cap-tableau-ecran.png', pill:'Pour les directeurs' },
 { photo:'photo-enseignant-classe.png', tag:'Conseillers', h:'Je visite,<br><b>Fichéo note.</b>', p:'Le bulletin de visite sur le téléphone, la note sur 100 calculée.', tel:'conseillers/cap-bulletin-ecran.png', pill:'Tableau de bord gratuit' },
];
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport:{width:1080,height:1350}, deviceScaleFactor:1 });
  const seul = process.argv[2] ? process.argv[2].split(',').map(n => n - 1) : A.map((_, i) => i);
  for (const i of seul) {
    const a = A[i];
    await pg.goto('file://' + path.resolve('affiche-photo.html'));
    await pg.evaluate(([a, V]) => { tag.textContent=a.tag; h1.innerHTML=a.h; p.textContent=a.p;
      document.getElementById('tel').src=V+a.tel; photo.src=a.photo; if (a.pill) pill.textContent=a.pill; }, [a, V]);
    await pg.waitForLoadState('networkidle'); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
    await pg.screenshot({ path: `ficheo-pub-photo-${i+1}.png` });
  }
  await b.close();
})();
