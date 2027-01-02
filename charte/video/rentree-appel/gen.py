# Fabrique video.html (publicité TikTok « Rentrée du 4 janvier : le registre d'appel », 02/01/2027). Captures fictives de ../registre-appel/.
# Même modèle que ../togo-espace/. Sans voix : temps estimés (DEBUTS = []). Avec la voix : DEBUTS et FIXES relevés sur les pauses.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio »)
DEBUTS = [(0.18, 5.33), (5.84, 12.84), (13.31, 18.22), (18.73, 26.98), (27.49, 34.63), (34.86, 41.13), (41.65, 47.68)]
FIXES = {0: [(0.18, 2.26), (2.83, 3.52), (3.94, 5.33)], 1: [(5.84, 9.23), (9.92, 10.97), (11.78, 12.84)], 2: [(13.31, 15.0), (15.0, 16.5), (16.97, 18.22)],
  3: [(18.73, 22.02), (22.36, 23.98), (24.75, 26.98)], 4: [(27.49, 30.45), (30.62, 31.93), (32.45, 34.63)], 5: [(34.86, 36.9), (36.9, 38.92), (39.3, 41.13)],
  6: [(41.65, 44.17), (44.71, 46.72), (47.12, 47.68)]}
if FB:  # voix de Facebook (voix-off-facebook.mp3) : « Essai gratuit : lien dans la bio. » coupé (44,44 à 46,92 s)
    DEBUTS = DEBUTS[:-1] + [(41.65, 45.2)]
    FIXES = {**FIXES, 6: [(41.65, 44.17), (44.64, 45.2)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Lundi 4 janvier, c'est la rentrée. Et chaque matin, il faut tenir le registre d'appel.",
  ["Lundi *4 janvier,* c’est la *rentrée.*", "Et chaque matin,", "il faut tenir le *registre d’appel.*"], "titre"),
 ("Avec Fichéo, vous faites l'appel chaque jour, en quelques secondes : un toucher par absent.",
  ["Avec Fichéo, vous faites *l’appel chaque jour,*", "en *quelques secondes :*", "*un toucher* par absent."], "appel"),
 ("À la fin du mois, votre registre est déjà rempli, sur le modèle que vous connaissez.",
  ["À la fin du mois, votre *registre*", "est *déjà rempli,*", "sur le *modèle que vous connaissez.*"], "fiche"),
 ("En haut, votre DRENA, votre inspection, votre école et le mois. Puis la liste de vos élèves.",
  ["En haut, votre *DRENA,* votre *inspection,*", "votre école et *le mois.*", "Puis la *liste de vos élèves.*"], "zoomEntete"),
 ("Un tiret pour une absence le matin, une barre l'après-midi, une croix pour toute la journée.",
  ["Un *tiret* pour une absence le matin,", "une *barre* l’après-midi,", "une *croix* pour toute la journée."], "zoomGrille"),
 ("Et les états des présences et des absences sont déjà calculés : les totaux, les motifs et les pourcentages.",
  ["Et les états des *présences*", "et des *absences* sont *déjà calculés :*", "les totaux, les motifs et les pourcentages."], "zoomTotaux"),
 ("Fichéo, toute l'école dans un seul outil. Essai gratuit : lien dans la bio. Abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit* : lien dans la bio.", "*Abonnez-vous !*"], "fin"),
]

if FB: P[-1] = ("Fichéo, toute l'école dans un seul outil. Abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "*Abonnez-vous !*"], "fin")

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def un(img): return tel(img, 320, 540, 0.15)
def zoom(img, top, w=980):  # partie du registre agrandie, comme à la loupe
    return f'<div class="abs pop" style="left:{(1080 - w) // 2}px;top:{top}px;width:{w}px;--d:0.1s;background:#fff;padding:12px;border-radius:18px;border:6px solid var(--mangue);box-shadow:0 30px 60px rgba(22,27,51,.22)"><img src="{img}" alt="" style="display:block;width:100%;height:auto"></div>'
def feuille(img): return f'<div class="abs feuille in" style="left:70px;top:430px;width:940px;--d:0.15s"><img src="{img}" alt=""></div>'
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1440px;--d:0.4s">Exemple fictif · école, classes et enseignante créées pour la vidéo</div>'
FICTIF_BAS = FICTIF.replace("top:1440px", "top:1460px")
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:470px;--d:0.2s">Rentrée du<br><span>4 janvier</span></div>'
    + chip(300, 830, "📋 Le registre d’appel", 1.6, fs=44) + PERSO(420, 1010, 230, 0.6),
 "appel": tel("cap-appel-vide.png", 320, 540, 0.15) + tel("cap-appel.png", 320, 540, 2.2) + chip(600, 1060, "👆 Un toucher", 2.6, fs=36) + FICTIF,
 "fiche": feuille("cap-fiche-hd.png") + chip(200, 1390, "Comme votre registre", 1.0, fs=40) + FICTIF_BAS,
 "zoomEntete": zoom("zoom-entete.png", 420) + chip(300, 1200, "🔍 En-tête et élèves", 0.6, fs=40) + FICTIF_BAS,
 "zoomGrille": zoom("zoom-grille.png", 400) + chip(150, 1330, "–  matin", 0.3, fs=40) + chip(440, 1330, "|  après-midi", 3.1, fs=40) + chip(300, 1430, "+  journée", 5.0, False, fs=40),
 "zoomTotaux": zoom("zoom-totaux.png", 330, 640) + chip(640, 560, "Déjà calculé", 1.0, fs=40) + chip(320, 1310, "99,1 % de présence", 2.6, False, fs=38) + FICTIF_BAS,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:''' + ("3.2" if FB else "3.0") + '''s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
    <div class="sous-fin in" style="--d:''' + ("3.2" if FB else "5.4") + '''s;font-size:56px;line-height:1.3;color:var(--encre)"><b>Abonnez-vous !</b></div>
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
