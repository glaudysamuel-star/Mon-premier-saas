# Fabrique video.html (vidéo promo « Fiches de leçon + IA : abonnez-vous jusqu’au 6 janvier », méthode AIDA) : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
# Voix reçue le 20/12/2026 (73,1 s) : débuts et fins relevés avec silencedetect (-35 dB, 0,2 s), paragraphes placés d'après leur nombre de syllabes
DEBUTS = [(0.0, 5.50), (5.96, 11.22), (11.66, 14.85), (15.29, 20.08), (20.62, 29.73), (30.14, 37.23), (37.51, 41.57), (41.98, 47.90), (48.30, 53.78), (54.25, 59.49), (60.29, 68.52), (68.98, 72.50)]  # voix MiniMax reçue le 20/12/2026 (72,5 s)
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène) — AIDA, axée sur l'urgence du 7 janvier
 # ATTENTION
 ("Enseignants, du CP1 au CM2 : encore une soirée à écrire vos fiches de leçon ?",
  ["Enseignants, du *CP1* au *CM2* :", "encore *une soirée*", "à écrire vos fiches de leçon ?"], "soir"),
 # INTÉRÊT
 ("Avec Fichéo, la fiche se remplit presque toute seule : la leçon du guide, la séance, le matériel.",
  ["Avec Fichéo, la fiche se remplit", "*presque toute seule* :", "la leçon du guide, la *séance,* le *matériel.*"], "lecon"),
 ("Et l'IA vous propose les habiletés, la situation d'apprentissage et tout le déroulement.",
  ["Et l'*IA* vous propose les habiletés,", "la situation d'apprentissage", "et *tout le déroulement.*"], "ia"),
 ("Vous relisez, vous imprimez : une fiche propre, prête pour l'inspection.",
  ["Vous relisez, vous imprimez :", "une *fiche propre,*", "*prête pour l'inspection.*"], "a4"),
 # DÉSIR
 ("Mais tout change le 7 janvier. Aujourd'hui, les fiches de leçon et l'IA sont incluses dans l'abonnement à l'année. Dès le 7 janvier, elles deviennent une option payante, en plus.",
  ["Mais *tout change le 7 janvier.*", "*Aujourd'hui* : fiches de leçon et IA", "*incluses* dans l'abonnement à l'année.", "*Dès le 7 janvier* :", "une *option payante, en plus.*"], "compare"),
 ("Abonnez-vous avant le 7 janvier : vous les gardez jusqu'au 31 août, sans rien payer de plus. Toute l'année scolaire.",
  ["Abonnez-vous *avant le 7 janvier* :", "vous les gardez *jusqu'au 31 août,*", "*sans rien payer de plus.*", "Toute l'année scolaire."], "gagne"),
 ("Déjà abonné à l'année ? C'est déjà inclus pour vous.",
  ["Déjà abonné à l'année ?", "C'est *déjà inclus* pour vous."], "deja"),
 # ACTION
 ("Il ne reste que quelques jours. Le 6 janvier à minuit, l'offre s'arrête. Ne laissez pas passer cette chance.",
  ["Il ne reste que *quelques jours.*", "*Le 6 janvier à minuit,*", "l'offre s'arrête.", "*Ne laissez pas passer cette chance.*"], "limite"),
 ("Dans Fichéo, choisissez l'abonnement à l'année et payez avec Wave, Orange Money, MTN MoMo ou Moov Money.",
  ["Dans Fichéo, choisissez", "l'*abonnement à l'année*", "et payez avec *Wave, Orange Money,*", "*MTN MoMo* ou *Moov Money.*"], "payer"),
 ("Et pensez à vos collègues : envoyez-leur cette vidéo avant qu'il ne soit trop tard.",
  ["Et pensez à *vos collègues* :", "*envoyez-leur cette vidéo*", "avant qu'il ne soit trop tard."], "partage"),
 ("Pas encore sur Fichéo ? Écrivez « FICHÉO » sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq : on vous envoie le lien.",
  ["Pas encore sur Fichéo ?", "Écrivez « *FICHÉO* » sur WhatsApp", "au +225 05 65 10 71 55 :", "on vous envoie le lien."], "action"),
 ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "soir": '''
  <div class="abs grand-q" style="top:470px;--d:0.2s">Encore vos <span>soirées</span><br>sur vos fiches ?</div>
  <div class="abs horloge pop" style="left:120px;top:900px;--d:1.0s">22:47<small>et la fiche n’est pas finie</small></div>''' + PERSO(620, 1000, 280, 0.6) + '''
  <div class="abs coeur" style="left:260px;top:1250px;--d:2.2s">📝</div>
  <div class="abs coeur" style="left:400px;top:1400px;--d:3.0s">😩</div>''',
 "lecon": tel("cap-lecon.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:112px;top:940px;width:394px;height:90px;--d:2.6s"></div>
  <div class="abs cadre" style="left:112px;top:1083px;width:394px;height:104px;--d:3.8s"></div>''' + chip(560, 820, "Leçon du guide ✓", 1.0) + chip(560, 980, "Séance ✓", 2.8) + chip(560, 1130, "Matériel ✓", 4.0) + FICTIF,
 "ia": tel("cap-ia.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:150px;top:785px;width:320px;height:70px;--d:0.6s"></div>
  <div class="abs tap" style="left:290px;top:790px;--d:1.0s"></div>''' + chip(560, 860, "Habiletés ✓", 1.6) + chip(560, 1010, "Situation ✓", 2.6) + chip(560, 1160, "Déroulement ✓", 3.8) + FICTIF,
 "a4": '''
  <div class="abs a4 pop" style="left:140px;top:640px;width:800px;--d:0.2s"><img src="cap-fiche-a4.png" alt=""></div>''' + chip(280, 1560, "Prête pour l’inspection ✓", 3.4, fs=40),
 "reserve": '''
  <div class="abs grand-q" style="top:500px;--d:0.2s">Réservé<br>aux <span>abonnés</span></div>''' + chip(130, 900, "Fiches de leçon", 1.2, False, 40) + chip(570, 900, "Aide par l’IA", 2.0, False, 40) + PERSO(400, 1060, 270, 0.8),
 "avantage": tel("cap-avantage.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:114px;top:840px;width:392px;height:212px;--d:0.8s"></div>''' + chip(560, 820, "Jusqu’au 6 janvier", 1.6) + chip(560, 980, "Fiches de leçon ✓", 3.4) + chip(560, 1130, "IA ✓", 4.2) + chip(560, 1290, "Jusqu’au 31 août", 5.2, False) + FICTIF,
 "apres": tel("cap-verrou.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:1070px;width:396px;height:62px;--d:1.4s"></div>''' + chip(560, 820, "Après le 6 janvier", 0.4) + chip(560, 980, "Option payante", 1.8, False) + chip(560, 1130, "Au mois : fiches du mois", 3.2, False, 28) + chip(560, 1280, "À la fiche", 5.6, False) + FICTIF,
 "gagne": chip(210, 520, "Abonné maintenant ?", 0.3, fs=50) + '''
  <div class="abs chip pop" style="left:200px;top:680px;font-size:44px;--d:1.6s">Toute l’année ✓</div>
  <div class="abs rond pop" style="left:280px;top:820px;--d:3.4s"><div><b>0</b><span>de plus à payer</span></div></div>''' + PERSO(790, 1220, 220, 0.8),
 "deja": chip(170, 500, "Déjà abonné à l’année ?", 0.3, fs=50) + chip(250, 700, "Fiches de leçon ✓", 2.4, fs=44) + chip(330, 840, "Aide par l’IA ✓", 2.9, fs=44) + chip(240, 1010, "Incluses jusqu’au 31 août", 3.6, False, 40) + PERSO(410, 1170, 250, 0.8),
 "compare": chip(140, 470, "Tout change le 7 janvier", 0.2, fs=50) + '''
  <div class="abs carte-cmp pop ok" style="left:90px;top:660px;--d:1.6s"><b>Aujourd’hui</b><span>Fiches de leçon ✓</span><span>Aide par l’IA ✓</span><em>Incluses dans l’année</em></div>
  <div class="abs carte-cmp pop ko" style="left:560px;top:660px;--d:6.0s"><b>Dès le 7 janvier</b><span>Fiches de leçon</span><span>Aide par l’IA</span><em>Option payante en plus</em></div>''' + PERSO(420, 1200, 230, 0.8),
 "payer": tel("cap-avantage.png", 90, 660, 0.15) + chip(560, 820, "Abonnement à l’année", 1.2, fs=30) + chip(560, 980, "Wave", 3.0, False) + chip(560, 1100, "Orange Money", 3.6, False) + chip(560, 1220, "MTN MoMo", 4.2, False) + chip(560, 1340, "Moov Money", 4.8, False) + FICTIF,
 "limite": '''
  <div class="abs grand-q" style="top:440px;--d:0.2s">N’attendez <span>pas</span></div>
  <div class="abs compteur pop" style="left:190px;top:720px;--d:0.9s">6 JANV.<small>minuit : fin de l’offre</small></div>''' + PERSO(400, 1130, 260, 0.6),
 "partage": chip(150, 480, "Partagez à vos collègues", 0.1, fs=48) + '''
  <div class="abs wa pop" style="left:130px;top:640px;--d:0.6s">
    <div class="ico"><svg width="76" height="76"><use href="#wa"/></svg></div>
    <div class="t">Envoyez <span>cette vidéo</span></div>
  </div>
  <div class="abs collegue" style="left:120px;top:1100px;--d:1.0s"><svg><use href="#collegue1"/></svg></div>
  <div class="abs collegue" style="left:430px;top:1060px;--d:1.3s"><svg><use href="#perso"/></svg></div>
  <div class="abs collegue" style="left:740px;top:1100px;--d:1.6s"><svg><use href="#collegue2"/></svg></div>''',
 "action": chip(220, 470, "Pas encore inscrit ?", 0.3, fs=50) + '''
  <div class="abs wa pop" style="left:130px;top:640px;--d:2.0s">
    <div class="ico"><svg width="76" height="76"><use href="#wa"/></svg></div>
    <div class="t">Écrivez <span>FICHÉO</span> sur WhatsApp</div>
    <div class="num">+225 05 65 10 71 55</div>
    <small>pour recevoir le lien</small>
  </div>''' + PERSO(390, 1090, 260, 1.0),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.18s">« FICHÉO » sur WhatsApp</div>
    <div class="abonne pop" style="--d:2.3s">🔔 Abonnez-vous !</div>
  </div>''',
}

# Temps de chaque paragraphe
if DEBUTS: T = DEBUTS
else:
    T = []; t = 0.3
    for voix, _, _ in P:
        d = len(voix) / 14.5; T.append((round(t, 2), round(t + d, 2))); t += d + 0.55
FIN = round(T[-1][1] + (1.6 if DEBUTS else 0.6), 2)  # avec la voix : l'écran de fin reste un peu après « abonnez-vous »
bornes = [0] + [round((T[i][1] + T[i + 1][0]) / 2, 2) for i in range(len(T) - 1)] + [999]

sous = []
for n, ((a, b), (voix, morceaux, _)) in enumerate(zip(T, P)):
    if DEBUTS and n in FIXES:
        for (x, y), m in zip(FIXES[n], morceaux): sous.append([x, y, m])
        continue
    L = sum(len(m) for m in morceaux); x = a
    for m in morceaux:
        y = x + (b - a) * len(m) / L; sous.append([round(x, 2), round(y, 2), m]); x = y
scenes = "\n".join(f'<!-- {nom} -->\n<div class="scene" style="--t:{bornes[i]}s;--f:{bornes[i + 1]}s">{SCENES[nom]}\n</div>' for i, (_, _, nom) in enumerate(P))

modele = open("../comment-ca-marche/video.html", encoding="utf-8").read()
haut = modele[:modele.index("<!-- 0. Les cinq étapes -->")]
haut = haut.replace("</style>", """.carte-cmp { width: 430px; padding: 30px 28px; border-radius: 30px; background: #fff; border: 6px solid; display: flex; flex-direction: column; gap: 14px; font-family: PJS; box-shadow: 0 16px 30px rgba(22,27,51,.12); }
.carte-cmp b { font-size: 42px; font-weight: 800; color: var(--encre); }
.carte-cmp span { font-size: 34px; font-weight: 700; color: var(--texte); }
.carte-cmp em { font-style: normal; font-size: 32px; font-weight: 800; padding: 10px 14px; border-radius: 16px; text-align: center; }
.carte-cmp.ok { border-color: #1F9D55; } .carte-cmp.ok em { background: #1F9D55; color: #fff; }
.carte-cmp.ko { border-color: var(--rouge); } .carte-cmp.ko em { background: var(--rouge); color: #fff; } .carte-cmp.ko span { text-decoration: line-through; opacity: .6; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "OFFRE · JUSQU’AU 6 JANVIER 2027")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Promo « Fiches de leçon + IA » (AIDA). FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
