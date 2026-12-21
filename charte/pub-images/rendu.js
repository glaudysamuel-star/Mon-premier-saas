// node rendu.js → ficheo-pub-1.png … ficheo-pub-6.png (1080 × 1350, données fictives)
const { chromium } = require('playwright');
const path = require('path');
const V = '../video/';
const A = [
 { tag:'Fiches PNAPAS', h:'Je saisis,<br><b>Fichéo prépare.</b>', p:'ASER, plan de session, fiche de réflexion : vos fiches PNAPAS prêtes à imprimer.', tel:'ce-que-fait-ficheo/cap-fiche-tel.png', a4:'ce-que-fait-ficheo/cap-reflexion-a4.png' },
 { tag:'Aide IA', h:'Je demande,<br><b>l\'IA remplit.</b>', p:'Votre fiche de leçon APC remplie en quelques secondes, à relire et à imprimer.', tel:'aide-ia/cap-rempli.png', a4:'aide-ia/cap-fiche-a4.png' },
 { tag:'Notes et bulletins', h:'Je note,<br><b>Fichéo calcule.</b>', p:'Moyennes, rangs et bulletins de vos élèves, tout seuls. Même sans connexion.', tel:'bulletins/cap-bul-tel.png', a4:'bulletins/cap-a4-compo.png' },
 { tag:'Registre d\'appel', h:'J\'appelle,<br><b>c\'est noté.</b>', p:'L\'appel sur le téléphone chaque matin, le registre du mois prêt à imprimer.', tel:'registre-appel/cap-appel.png', a4:'registre-appel/cap-fiche-a4.png' },
 { tag:'Directeurs', h:'Toute mon école,<br><b>un seul écran.</b>', p:'Effectifs, moyennes, admis et ASER, classe par classe. Les résultats prêts à imprimer.', tel:'directeurs/cap-tableau-ecran.png', a4:'ce-que-fait-ficheo/cap-fiche-bilan.png', pill:'Pour les directeurs' },
 { tag:'Conseillers', h:'Je visite,<br><b>Fichéo note.</b>', p:'Le bulletin de visite sur le téléphone, la note sur 100 calculée. Tout votre secteur sous les yeux.', tel:'conseillers/cap-bulletin-ecran.png', a4:'conseillers/cap-bulletin-entier.png', pill:'Tableau de bord gratuit' },
];
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport:{width:1080,height:1350}, deviceScaleFactor:1 });
  for (let i=0;i<A.length;i++) {
    const a=A[i];
    await pg.goto('file://'+path.resolve('affiche.html'));
    await pg.evaluate(([a,V])=>{ tag.textContent=a.tag; h1.innerHTML=a.h; p.textContent=a.p;
      document.getElementById('tel').src=V+a.tel; document.getElementById('a4').src=V+a.a4; if(a.pill) pill.textContent=a.pill; },[a,V]);
    await pg.waitForLoadState('networkidle'); await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(200);
    await pg.screenshot({ path:`ficheo-pub-${i+1}.png` });
  }
  await b.close();
})();
