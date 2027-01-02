# Fabrique video.html (TikTok « L'espace du Togo », 02/01/2027) : captures de ../../captures-tg/ (données fictives).
# Paragraphes de la voix off, sous-titres et scènes au même endroit. Même modèle que ../senegal-espace/.
# Sans voix : temps estimés (DEBUTS = []). Avec la voix : DEBUTS = début et fin de chaque paragraphe (pauses relevées par
# ffmpeg -i voix-off.mp3 -af silencedetect=noise=-30dB:d=0.12 -f null -), puis python3 gen.py.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio »)
# Débuts et fins relevés sur la voix reçue le 02/01/2027 (pauses de ffmpeg silencedetect)
DEBUTS = [(0.18, 4.79), (5.33, 9.1), (9.71, 13.42), (14.16, 17.04), (17.6, 20.93), (21.52, 25.05), (25.41, 28.07), (28.47, 36.09)]
FIXES = {0: [(0.18, 1.17), (1.48, 3.3), (3.72, 4.79)], 1: [(5.33, 6.6), (6.6, 7.58), (8.05, 9.1)], 2: [(9.71, 11.58), (11.96, 13.42)],
         3: [(14.16, 15.67), (16.0, 17.04)], 4: [(17.6, 18.5), (19.16, 20.0), (20.0, 20.93)], 5: [(21.52, 22.69), (23.28, 25.05)],
         6: [(25.41, 26.42), (26.99, 28.07)], 7: [(28.47, 32.38), (32.97, 34.91), (35.55, 36.09)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du Togo, vos notes par trimestre et vos bulletins, calculés par Fichéo.",
  ["*Enseignants du Togo,*", "vos *notes par trimestre*", "et vos *bulletins,* calculés par Fichéo."], "titre"),
 ("Dans ma classe, je saisis les notes du trimestre, matière par matière.",
  ["Dans ma classe, je saisis", "les *notes du trimestre,*", "matière par matière."], "saisie"),
 ("Fichéo calcule les moyennes, les rangs et le taux de réussite.",
  ["Fichéo calcule *les moyennes,*", "*les rangs* et le *taux de réussite.*"], "resultats"),
 ("Le bulletin de chaque élève est prêt, avec l'en-tête du Togo.",
  ["Le *bulletin* de chaque élève est prêt,", "avec *l’en-tête du Togo.*"], "bulletin"),
 ("En fin d'année, la moyenne des trois trimestres et la décision du maître.",
  ["En fin d’année, la moyenne", "des *trois trimestres*", "et la *décision du maître.*"], "annuel"),
 ("Au CM2, je prépare le CEPD avec deux examens blancs.",
  ["Au *CM2,* je prépare le *CEPD*", "avec *deux examens blancs.*"], "examens"),
 ("La fiche de résultats est prête à imprimer.",
  ["La *fiche de résultats*", "est prête à imprimer."], "examen"),
 ("Fichéo, toute l'école dans un seul outil. Essai gratuit : lien dans la bio. Abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit* : lien dans la bio.", "*Abonnez-vous !*"], "fin"),
]

if FB: P[-1] = ("Fichéo, toute l'école dans un seul outil. Abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "*Abonnez-vous !*"], "fin")

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def un(img): return tel(img, 320, 540, 0.15)
def feuille(img): return f'<div class="abs feuille in" style="left:70px;top:430px;width:940px;--d:0.15s"><img src="{img}" alt=""></div>'
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1440px;--d:0.4s">Exemple fictif · école, classes et enseignante créées pour la vidéo</div>'
FICTIF_BAS = FICTIF.replace("top:1440px", "top:1460px")
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:500px;--d:0.2s">Notes et<br><span>bulletins</span></div>'
    + chip(360, 840, "Enseignants du Togo", 1.2, fs=44) + PERSO(420, 1010, 230, 0.6),
 "saisie": un("cap-saisie.png") + chip(640, 720, "1er trimestre", 0.6, fs=36) + chip(600, 1150, "Note par note", 1.8, False, fs=34) + FICTIF,
 "resultats": un("cap-resultats.png") + chip(650, 820, "Moyenne", 0.5, fs=36) + chip(650, 1130, "Rang", 1.8, False, fs=36) + FICTIF,
 "bulletin": feuille("cap-bulletin.png") + chip(230, 1390, "République togolaise", 1.2, fs=40) + FICTIF_BAS,
 "annuel": feuille("cap-annuel.png") + chip(260, 1390, "Moyenne annuelle", 1.2, fs=40) + FICTIF_BAS,
 "examens": un("cap-examens.png") + chip(640, 760, "CEPD", 0.6, fs=40) + chip(580, 1100, "2 examens blancs", 1.8, False, fs=34) + FICTIF,
 "examen": feuille("cap-examen.png") + chip(230, 1390, "Prête à imprimer", 1.0, fs=40) + FICTIF_BAS,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:''' + ("2.9" if FB else "4.6") + '''s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
    <div class="sous-fin in" style="--d:''' + ("2.9" if FB else "7.2") + '''s;font-size:56px;line-height:1.3;color:var(--encre)"><b>Abonnez-vous !</b></div>
  </div>''',
}

# Temps de chaque paragraphe
if DEBUTS: T = DEBUTS
else:
    T = []; t = 0.3
    for voix, _, _ in P:
        d = max(2.2, len(voix) / 14.5); T.append((round(t, 2), round(t + d, 2))); t += d + 0.55
FIN = round(T[-1][1] + (1.6 if DEBUTS else 1.2), 2)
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
haut = haut.replace("</style>", """.feuille { background: #fff; padding: 14px; border-radius: 18px; box-shadow: 0 30px 60px rgba(22,27,51,.22); }
.feuille img { display: block; width: 100%; }
.fictif { font-size: 26px; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "NOTES ET BULLETINS · TOGO")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "TikTok « L’espace du Togo ». FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../senegal-espace/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
