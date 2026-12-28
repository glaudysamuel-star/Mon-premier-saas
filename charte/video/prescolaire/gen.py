# Fabrique video.html (vidéo « Fichéo pour le préscolaire ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../promo-fiches-ia/. DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix reçue le 28/12/2026 (70,3 s) ; le 3e paragraphe est coupé en deux scènes (préparation, puis fiche A4)
DEBUTS = [(0.0, 3.11), (3.62, 12.93), (13.41, 28.41), (28.88, 34.01), (34.54, 41.11), (41.56, 45.87), (46.32, 51.67), (52.14, 60.37), (60.88, 70.1)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du préscolaire, Fichéo est aussi pour vous !",
  ["Enseignants du *préscolaire,*", "Fichéo est *aussi pour vous !*"], "titre"),
 ("Petite section, moyenne section, grande section : créez votre classe et ajoutez vos enfants, même en photo de votre liste.",
  ["*Petite section,* *moyenne section,*", "*grande section* :", "créez votre classe", "et ajoutez vos enfants,", "même *en photo* de votre liste."], "classe"),
 ("Préparez chaque activité : langage, graphisme, pré-mathématiques, éveil, comptines. Écrivez l'objectif, le matériel et le déroulement, étape par étape.",
  ["Préparez *chaque activité* :", "*langage, graphisme,*", "*pré-mathématiques, éveil, comptines.*", "Écrivez l'*objectif,* le *matériel*", "et le *déroulement,* étape par étape."], "prepa"),
 ("Votre fiche de préparation s'imprime en A4, avec votre école déjà remplie.",
  ["Votre *fiche de préparation*", "s'imprime en *A4,*", "avec votre école *déjà remplie.*"], "a4"),
 ("Pour évaluer, pas de notes : pour chaque enfant, touchez acquis, en cours ou non acquis, domaine par domaine.",
  ["Pour évaluer, *pas de notes* :", "pour chaque enfant, touchez", "*acquis, en cours* ou *non acquis,*", "domaine par domaine."], "eval"),
 ("Et Fichéo remplit tout seul le livret de chaque enfant, à remettre aux parents.",
  ["Et Fichéo remplit *tout seul*", "le *livret* de chaque enfant,", "à remettre *aux parents.*"], "livret"),
 ("Et toujours l'appel du matin et de l'après-midi, avec le registre du mois.",
  ["Et toujours *l'appel*", "du *matin* et de l'*après-midi,*", "avec le *registre du mois.*"], "appel"),
 ("Une question ? Écrivez-nous sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq.",
  ["Une question ?", "Écrivez-nous sur *WhatsApp*", "au *+225 05 65 10 71 55.*"], "action"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "titre": '''
  <div class="abs grand-q" style="top:440px;--d:0.2s">Fichéo pour le<br><span>préscolaire</span></div>''' + chip(150, 800, "Petite section", 0.9, fs=40) + chip(560, 800, "Moyenne section", 1.3, fs=40) + chip(330, 930, "Grande section", 1.7, fs=40) + PERSO(400, 1100, 260, 0.6),
 "classe": tel("cap-classe.png", 90, 660, 0.15) + chip(560, 820, "PS · MS · GS", 0.8) + chip(560, 980, "Vos enfants", 3.6) + chip(560, 1130, "En photo ✓", 6.4) + FICTIF,
 "prepa": tel("cap-prepa.png", 90, 660, 0.15) + chip(560, 720, "Langage", 0.9, False) + chip(560, 820, "Graphisme", 1.5, False) + chip(560, 920, "Pré-maths", 2.4, False) + chip(560, 1020, "Éveil", 3.2, False) + chip(560, 1120, "Comptines", 3.8, False)
   + chip(560, 1250, "Objectif ✓", 6.2) + chip(560, 1350, "Matériel ✓", 7.4) + chip(560, 1450, "Déroulement ✓", 8.8) + FICTIF,
 "a4": '''
  <div class="abs a4 pop" style="left:140px;top:600px;width:800px;--d:0.2s"><img src="cap-fiche-a4.png" alt=""></div>''' + chip(250, 1460, "Votre école déjà remplie ✓", 2.6, fs=40),
 "eval": tel("cap-eval.png", 90, 660, 0.15) + chip(560, 760, "Pas de notes", 0.6, False) + chip(560, 900, "A : acquis", 2.8) + chip(560, 1020, "EC : en cours", 3.6) + chip(560, 1140, "NA : non acquis", 4.4) + FICTIF,
 "livret": '''
  <div class="abs a4 pop" style="left:170px;top:560px;width:740px;--d:0.2s"><img src="cap-livret-a4.png" alt=""></div>''' + chip(230, 1500, "Livret prêt pour les parents ✓", 2.2, fs=38),
 "appel": tel("cap-appel.png", 90, 660, 0.15) + chip(560, 860, "Matin ✓", 1.4) + chip(560, 1010, "Après-midi ✓", 2.4) + chip(560, 1160, "Registre du mois ✓", 3.6, fs=28) + FICTIF,
 "action": chip(250, 480, "Une question ?", 0.2, fs=50) + '''
  <div class="abs wa pop" style="left:130px;top:640px;--d:1.4s">
    <div class="ico"><svg width="76" height="76"><use href="#wa"/></svg></div>
    <div class="t">Écrivez-nous sur <span>WhatsApp</span></div>
    <div class="num">+225 05 65 10 71 55</div>
  </div>''' + PERSO(390, 1090, 260, 1.0),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:2.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>lien dans la bio</b></div>
    <div class="abonne pop" style="--d:7.4s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "PRÉSCOLAIRE · PS · MS · GS")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Fichéo pour le préscolaire ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
