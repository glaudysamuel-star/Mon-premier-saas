# Fabrique video.html (tutoriel « Imprimer une fiche préconçue pendant l'essai », 01/01/2027, demande du propriétaire) :
# paragraphes de la voix off, sous-titres et scènes au même endroit. Même modèle que ../ia-essai/.
# Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md, puis recaler sur les pauses), puis python3 gen.py.
import json
# Débuts et fins relevés sur la voix reçue le 01/01/2027 (aligner.py, puis recalés sur les pauses)
DEBUTS = [(0.0, 5.01), (5.47, 10.02), (10.52, 11.57), (12.07, 15.61), (16.11, 22.19), (22.67, 31.16), (31.65, 35.28), (35.82, 42.3)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Pendant votre essai gratuit, imprimez une fiche préconçue dans chaque matière. Voici comment.",
  ["Pendant votre *essai gratuit,*", "imprimez *une fiche préconçue*", "dans *chaque matière.*", "Voici comment."], "titre"),
 ("Dans votre classe, ouvrez les fiches pratiques, puis touchez « Fiches toutes prêtes ».",
  ["Dans votre classe,", "ouvrez les *fiches pratiques,*", "puis touchez « *Fiches toutes prêtes* »."], "carte"),
 ("Choisissez le mois.",
  ["Choisissez *le mois.*"], "mois"),
 ("Sur la fiche que vous voulez, touchez « Imprimer ».",
  ["Sur la fiche que vous voulez,", "touchez « *Imprimer* »."], "liste"),
 ("La fiche s'ouvre au nom de votre école. Touchez « Imprimer ou enregistrer en PDF ».",
  ["La fiche s'ouvre", "*au nom de votre école.*", "Touchez « *Imprimer", "ou enregistrer en PDF* »."], "fiche"),
 ("Une fiche par matière : les autres fiches de cette matière sont marquées « déjà prise ». Les autres matières restent libres.",
  ["*Une fiche par matière :*", "les autres de cette matière", "sont marquées « *déjà prise* ».", "Les autres matières", "*restent libres.*"], "prise"),
 ("Vous voulez la changer avant ? Touchez « Ajouter à mes fiches ».",
  ["Vous voulez *la changer* avant ?", "Touchez « *Ajouter à mes fiches* »."], "changer"),
 ("Fichéo, toute l'école dans un seul outil. Essai gratuit : lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit :* lien dans la bio.", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def un(img): return tel(img, 320, 540, 0.15)
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1440px;--d:0.6s">Exemple fictif · classe et fiches créées pour la vidéo</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def feuille(img, x, y, w, d): return f'<div class="abs feuille in" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><img src="{img}" alt=""></div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:520px;--d:0.2s">Fiche préconçue<br><span>imprimée</span><br>pendant l’essai</div>'
    + chip(300, 940, "🖨 Une par matière", 1.6, fs=44) + PERSO(420, 1090, 230, 0.6),
 "carte": un("cap-carte.png") + chip(110, 700, "1", 1.2, fs=48) + FICTIF,
 "mois": un("cap-essai.png") + chip(110, 980, "2", 0.5, fs=48) + FICTIF,
 "liste": un("cap-liste.png") + chip(110, 860, "3", 0.5, fs=48) + chip(700, 1020, "🖨 Imprimer", 1.0, fs=38) + FICTIF,
 "fiche": tel("cap-fiche.png", 70, 540, 0.15) + feuille("cap-a4.png", 560, 640, 470, 1.6).replace("--d:", "height:auto;--d:") + chip(580, 560, "4", 0.5, fs=48) + FICTIF,
 "prise": un("cap-prise.png") + chip(700, 1275, "Déjà prise", 1.6, False, fs=36) + chip(740, 1075, "Libre ✓", 4.0, fs=36) + FICTIF,
 "changer": un("cap-liste.png") + chip(600, 820, "✏️ Ajouter à mes fiches", 1.2, False, fs=34) + FICTIF,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit :<br><b>lien dans la bio</b></div>
    <div class="abonne pop" style="--d:3.6s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · ESSAI GRATUIT")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Imprimer une fiche préconçue pendant l'essai ». FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../ia-essai/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
