# Fabrique video.html (vidéo « L'IA remplit vos fiches de fond en comble ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../ia-essai/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md), puis python3 gen.py.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio »)
# Débuts et fins relevés sur la voix reçue le 30/12/2026 (aligner.py puis pauses)
DEBUTS = [(0.0, 4.65), (5.15, 12.31), (12.87, 18.74), (19.25, 23.52), (24.08, 28.46), (28.98, 34.58), (35.09, 44.68)]
FIXES = {}
if FB:  # voix de Facebook (voix-off-facebook.mp3) : « Pour faire l'essai… dans la bio » coupé (38,2 à 43,6 s)
    DEBUTS = DEBUTS[:-1] + [(35.09, 39.28)]
    FIXES = {6: [(35.09, 37.95), (38.34, 39.28)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants, l'IA de Fichéo remplit maintenant vos fiches de fond en comble !",
  ["Enseignants, *l'IA de Fichéo*", "remplit maintenant vos fiches", "*de fond en comble !*"], "titre"),
 ("Plan de session : même vide, touchez « Remplir avec l'aide de l'IA ». Les objectifs et les huit séances sont prêts.",
  ["*Plan de session :* même vide,", "touchez « *Remplir avec l'aide de l'IA* ».", "*Les objectifs* et *les huit séances*", "sont prêts."], "plan"),
 ("Il s'imprime au modèle officiel, en couleur, avec votre DRENA, votre IEP et votre école.",
  ["Il s'imprime au *modèle officiel,*", "*en couleur,* avec votre DRENA,", "votre IEP et *votre école.*"], "a4"),
 ("Plan par groupes de niveau : l'IA remplit chaque groupe, chaque jour.",
  ["*Plan par groupes de niveau :*", "l'IA remplit *chaque groupe,*", "*chaque jour.*"], "groupes"),
 ("Fiche de réflexion : toutes les rubriques sont remplies, d'après votre plan de la semaine.",
  ["*Fiche de réflexion :*", "*toutes les rubriques* sont remplies,", "d'après *votre plan de la semaine.*"], "reflexion"),
 ("Relisez, corrigez, imprimez : vous restez l'auteur de vos fiches.",
  ["*Relisez, corrigez, imprimez :*", "vous restez *l'auteur de vos fiches.*"], "auteur"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]
if FB:
    P[-1] = ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin")

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def deux(a, b, d2): return tel(a, 50, 600, 0.15) + tel(b, 566, 640, d2)  # deux téléphones : avant, puis après l'aide de l'IA
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1590px;--d:0.6s">Exemple fictif · propositions de l’IA écrites pour la vidéo</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def feuille(img, x, y, w, d): return f'<div class="abs feuille in" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><img src="{img}" alt=""></div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:520px;--d:0.2s">L’IA remplit<br><span>tout</span></div>'
    + chip(120, 860, "Plan de session", 1.4, fs=40) + chip(560, 860, "Plan par groupes", 1.8, fs=40)
    + chip(120, 1000, "Fiche de réflexion", 2.2, fs=40) + chip(560, 1000, "Fiche de leçon", 2.6, fs=40) + PERSO(420, 1180, 220, 0.6),
 "plan": deux("cap-plan-vide.png", "cap-plan-objectifs.png", 4.4) + tel("cap-plan-lundi.png", 566, 640, 6.3) + chip(170, 1490, "Objectifs + 8 séances ✓", 6.5, fs=40) + FICTIF,
 "a4": feuille("cap-plan-a4.png", 40, 560, 1000, 0.15).replace("--d:", "height:auto;--d:") + chip(150, 1160, "🎨 Modèle officiel en couleur", 1.0, fs=40) + chip(150, 1300, "DRENA · IEP · École ✓", 3.2, fs=40),
 "groupes": deux("cap-pg-vide.png", "cap-pg-lundi.png", 2.2) + chip(140, 1490, "Chaque groupe, chaque jour ✓", 2.6, fs=38) + FICTIF,
 "reflexion": deux("cap-ref-vide.png", "cap-ref-rempli.png", 1.8) + chip(170, 1490, "Toutes les rubriques ✓", 2.4, fs=40) + FICTIF,
 "auteur": feuille("cap-ref-a4.png", 250, 470, 580, 0.15).replace("--d:", "height:auto;--d:") + chip(110, 1490, "Relire ✓", 0.6, fs=40) + chip(400, 1490, "Corriger ✓", 1.2, fs=40) + chip(720, 1490, "Imprimer ✓", 1.8, fs=40),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
    <div class="abonne pop" style="--d:''' + ("3.5" if FB else "8.9") + '''s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("</style>", """.feuille { background: #fff; padding: 18px; border-radius: 18px; box-shadow: 0 30px 60px rgba(22,27,51,.22); }
.feuille img { display: block; width: 100%; }
.fictif { font-size: 26px; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHÉO · L’IA REMPLIT TOUT")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « L'IA remplit vos fiches ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
