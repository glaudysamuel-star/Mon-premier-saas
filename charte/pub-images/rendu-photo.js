// node rendu-photo.js → ficheo-pub-photo-N.png (1080 × 1350) à partir d'une photo
const { chromium } = require('playwright');
const path = require('path');
const V = '../video/';
const A = [
 { photo:'photo-enseignante-classe.png', tag:'Fiches PNAPAS', h:'Je saisis,<br><b>Fichéo prépare.</b>', p:'ASER, plan de session, fiche de réflexion : vos fiches prêtes à imprimer.', tel:'ce-que-fait-ficheo/cap-fiche-tel.png' },
 { photo:'photo-enseignante-classe.png', tag:'Notes et bulletins', h:'Je note,<br><b>Fichéo calcule.</b>', p:'Moyennes, rangs et bulletins tout seuls. Même sans connexion.', tel:'bulletins/cap-bul-tel.png' },
 { photo:'photo-enseignante-classe.png', tag:'Aide IA', h:'Je demande,<br><b>l\'IA remplit.</b>', p:'Votre fiche de leçon APC remplie en quelques secondes.', tel:'aide-ia/cap-rempli.png' },
];
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport:{width:1080,height:1350}, deviceScaleFactor:1 });
  for (let i = 0; i < A.length; i++) {
    const a = A[i];
    await pg.goto('file://' + path.resolve('affiche-photo.html'));
    await pg.evaluate(([a, V]) => { tag.textContent=a.tag; h1.innerHTML=a.h; p.textContent=a.p;
      document.getElementById('tel').src=V+a.tel; photo.src=a.photo; if (a.pill) pill.textContent=a.pill; }, [a, V]);
    await pg.waitForLoadState('networkidle'); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
    await pg.screenshot({ path: `ficheo-pub-photo-${i+1}.png` });
  }
  await b.close();
})();
