# Fabrique video.html (publicité TikTok « Rentrée du 4 janvier : le registre d'appel », 02/01/2027). Captures fictives de ../registre-appel/.
# Même modèle que ../togo-espace/. Sans voix : temps estimés (DEBUTS = []). Avec la voix : DEBUTS et FIXES relevés sur les pauses.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio »)
DEBUTS = []
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Lundi 4 janvier, c'est la rentrée. Et chaque matin, il faut tenir le registre d'appel.",
  ["Lundi *4 janvier,* c’est la *rentrée.*", "Et chaque matin,", "il faut tenir le *registre d’appel.*"], "titre"),
 ("Avec Fichéo, vous faites l'appel chaque jour, en quelques secondes : un toucher par absent.",
  ["Avec Fichéo, vous faites *l’appel chaque jour,*", "en *quelques secondes :*", "*un toucher* par absent."], "appel"),
 ("À la fin du mois, les états des présences et des absences sont déjà calculés : pour la classe, les filles et les garçons.",
  ["À la *fin du mois,* les états", "des *présences* et des *absences*", "sont *déjà calculés :*", "pour la classe, les filles et les garçons."], "mois"),
 ("Et le registre du mois est déjà rempli, prêt à imprimer.",
  ["Et le *registre du mois*", "est *déjà rempli,* prêt à imprimer."], "fiche"),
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
 "titre": '<div class="abs grand-q" style="top:470px;--d:0.2s">Rentrée du<br><span>4 janvier</span></div>'
    + chip(300, 830, "📋 Le registre d’appel", 1.6, fs=44) + PERSO(420, 1010, 230, 0.6),
 "appel": tel("cap-appel-vide.png", 320, 540, 0.15) + tel("cap-appel.png", 320, 540, 2.2) + chip(600, 1060, "👆 Un toucher", 2.6, fs=36) + FICTIF,
 "mois": un("cap-mois.png") + chip(640, 760, "Déjà calculé", 1.4, fs=36) + chip(620, 1120, "Filles · Garçons", 4.2, False, fs=34) + FICTIF,
 "fiche": feuille("cap-fiche-a4.png") + chip(230, 1390, "Prêt à imprimer", 1.0, fs=40) + FICTIF_BAS,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:''' + ("2.9" if FB else "2.9") + '''s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "RENTRÉE · REGISTRE D’APPEL")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Publicité « Rentrée du 4 janvier ». FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../togo-espace/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
