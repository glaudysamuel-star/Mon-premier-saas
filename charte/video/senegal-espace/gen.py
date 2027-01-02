# Fabrique video.html (TikTok « Les fiches du Sénégal », 02/01/2027) : captures de ../../captures-sn/ (données fictives).
# Paragraphes de la voix off, sous-titres et scènes au même endroit. Même modèle que ../reflexion-reprise/.
# Sans voix : temps estimés (DEBUTS = []). Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 avec un fichier des seuls paragraphes de VOIX.md, puis recaler sur les pauses), puis python3 gen.py.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio »)
# Débuts et fins relevés sur la voix reçue le 02/01/2027 (pauses de ffmpeg silencedetect)
DEBUTS = [(0.0, 3.93), (4.57, 7.04), (7.39, 10.94), (11.55, 18.27), (18.77, 24.1), (24.6, 29.78), (30.3, 34.47), (34.99, 40.65)]
FIXES = {2: [(7.39, 8.76), (9.26, 10.1), (10.1, 10.94)], 3: [(11.55, 14.02), (14.54, 15.72), (16.19, 18.27)],
         4: [(18.77, 21.43), (21.97, 22.83), (23.0, 24.1)], 5: [(24.6, 27.73), (28.05, 29.78)], 6: [(30.3, 32.88), (33.19, 34.47)],
         7: [(34.99, 37.62), (37.96, 39.79), (40.1, 40.65)]}

if FB:  # voix de Facebook (voix-off-facebook.mp3) : « Essai gratuit : lien dans la bio. » coupé (37,79 à 40,0 s)
    DEBUTS = DEBUTS[:-1] + [(34.99, 38.44)]
    FIXES = {**FIXES, 7: [(34.99, 37.62), (37.89, 38.44)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du Sénégal, vos fiches de leçon prêtes à imprimer, avec votre en-tête.",
  ["*Enseignants du Sénégal,*", "vos *fiches de leçon* prêtes à imprimer,", "avec *votre en-tête.*"], "titre"),
 ("Dans ma classe, j'ouvre les fiches de leçon.",
  ["Dans ma classe, j’ouvre", "les *fiches de leçon.*"], "classe"),
 ("Le niveau de ma classe est déjà là. J'écris la discipline et l'objet de la leçon.",
  ["Le *niveau de ma classe* est déjà là.", "J’écris la *discipline*", "et l’*objet de la leçon.*"], "saisie"),
 ("Je remplis le plan de la leçon : les activités du maître et celles des élèves.",
  ["Je remplis le *plan de la leçon :*", "les activités *du maître*", "et celles *des élèves.*"], "plan"),
 ("Compétence de base, palier, objectif : tout est bien rangé, comme le demande l'inspection.",
  ["Compétence de base, palier, objectif :", "tout est *bien rangé,*", "comme le demande *l’inspection.*"], "lecon"),
 ("Au CI et au CP, j'écris le son étudié, la phrase-clé et le mot-clé.",
  ["Au *CI et au CP,* j’écris *le son étudié,*", "la phrase-clé et le mot-clé."], "son"),
 ("Fichéo prépare la fiche de lecture, avec ses quatre séances.",
  ["Fichéo prépare la *fiche de lecture,*", "avec ses *4 séances.*"], "lecture"),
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
 "titre": '<div class="abs grand-q" style="top:500px;--d:0.2s">Vos fiches<br><span>de leçon</span></div>'
    + chip(330, 840, "Enseignants du Sénégal", 1.2, fs=44) + PERSO(420, 1010, 230, 0.6),
 "classe": un("cap-classe.png") + chip(600, 1090, "👆 Fiches de leçon", 1.4, False, fs=34) + FICTIF,
 "saisie": un("cap-saisie.png") + chip(660, 800, "Niveau de ma classe", 0.6, fs=34) + chip(640, 1000, "Discipline", 2.0, False, fs=34) + FICTIF,
 "plan": un("cap-plan.png") + chip(650, 700, "Maître", 1.6, fs=36) + chip(650, 1040, "Élèves", 3.0, fs=36) + FICTIF,
 "lecon": feuille("cap-lecon.png") + chip(230, 1390, "Prête à imprimer", 1.2, fs=40) + FICTIF_BAS,
 "son": un("cap-son.png") + chip(690, 700, "Son étudié", 1.0, fs=36) + chip(150, 1200, "Phrase-clé", 2.6, False, fs=34) + FICTIF,
 "lecture": feuille("cap-lecture.png") + chip(300, 1390, "CI · CP · 4 séances", 1.0, fs=40) + FICTIF_BAS,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:2.9s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
    <div class="sous-fin in" style="--d:''' + ("2.9" if FB else "5.1") + '''s;font-size:56px;line-height:1.3;color:var(--encre)"><b>Abonnez-vous !</b></div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHES DE LEÇON · SÉNÉGAL")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "TikTok « Les fiches du Sénégal ». FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../pretes-tutoriel/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
