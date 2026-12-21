// node rendu-perso.js [n] → ficheo-pub-enseignant-1.png … -6.png (1080 × 1350, illustrations)
const { chromium } = require('playwright');
const path = require('path');
const P = require('./personnages.js');
const V = '../video/';
const A = [
 { tag:'Fiches PNAPAS', d:'classe', who:()=>P.femme(), h:'Je saisis,<br><b>Fichéo prépare.</b>', p:'ASER, plan de session, fiche de réflexion : prêtes à imprimer.', tel:'ce-que-fait-ficheo/cap-fiche-tel.png' },
 { tag:'Aide IA', d:'maison', who:()=>P.homme({lunettes:true}), h:'Je demande,<br><b>l\'IA remplit.</b>', p:'Le soir à la maison, votre fiche de leçon APC remplie en quelques secondes.', tel:'aide-ia/cap-rempli.png' },
 { tag:'Notes et bulletins', d:'maison', who:()=>P.femme({robe:'#2E7D5B',motif:'#F4A621',peau:'#8E5A3A'}), h:'Je note,<br><b>Fichéo calcule.</b>', p:'Moyennes, rangs et bulletins tout seuls. Même sans connexion.', tel:'bulletins/cap-bul-tel.png' },
 { tag:'Registre d\'appel', d:'classe', who:()=>P.homme({chemise:'#F7E3B5',barbe:true}), h:'J\'appelle,<br><b>c\'est noté.</b>', p:'L\'appel sur le téléphone chaque matin, le registre du mois prêt à imprimer.', tel:'registre-appel/cap-appel.png' },
 { tag:'Directeurs', d:'classe', who:()=>P.femme({robe:'#243B7A',motif:'#F4A621',peau:'#5C3720'}), h:'Toute mon école,<br><b>un seul écran.</b>', p:'Effectifs, moyennes, admis et ASER, classe par classe.', tel:'directeurs/cap-tableau-ecran.png', pill:'Pour les directeurs' },
 { tag:'Conseillers', d:'maison', who:()=>P.homme({chemise:'#BFD3F2',lunettes:true,barbe:true,peau:'#7A4A2E'}), h:'Je visite,<br><b>Fichéo note.</b>', p:'Le bulletin de visite sur le téléphone, la note sur 100 calculée.', tel:'conseillers/cap-bulletin-ecran.png', pill:'Tableau de bord gratuit' },
];
(async () => {
  const seul = process.argv[2] ? [Number(process.argv[2]) - 1] : A.map((_, i) => i);
  const b = await chromium.launch(); const pg = await b.newPage({ viewport:{width:1080,height:1350}, deviceScaleFactor:1 });
  for (const i of seul) {
    const a = A[i];
    await pg.goto('file://' + path.resolve('affiche-perso.html'));
    await pg.evaluate(([a, V, dec, who]) => { tag.textContent=a.tag; h1.innerHTML=a.h; p.textContent=a.p;
      document.getElementById('tel').src=V+a.tel; decor.innerHTML=dec; perso.innerHTML=who; if (a.pill) pill.textContent=a.pill; }, [{...a, who:undefined}, V, P.decor(a.d), a.who()]);
    await pg.waitForLoadState('networkidle'); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
    await pg.screenshot({ path: `ficheo-pub-enseignant-${i+1}.png` });
  }
  await b.close();
})();
