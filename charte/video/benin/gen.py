# Fabrique video.html (vidéo « Inscription au Bénin ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../liste-personnel/. DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix reçue le 28/12/2026 (47,9 s)
DEBUTS = [(0.0, 2.65), (3.12, 5.79), (6.31, 11.88), (12.38, 14.96), (15.47, 18.81), (19.34, 22.96), (23.45, 28.35), (28.86, 38.51), (38.99, 47.46)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du Bénin, Fichéo arrive chez vous !",
  ["Enseignants du *Bénin,*", "Fichéo arrive *chez vous !*"], "titre"),
 ("À l'inscription, choisissez « Bénin ».",
  ["À l'inscription,", "choisissez *« Bénin ».*"], "pays"),
 ("Tapez votre numéro WhatsApp, votre circonscription scolaire, et votre essai gratuit commence.",
  ["Tapez votre *numéro WhatsApp,*", "votre *circonscription scolaire,*", "et votre *essai gratuit* commence."], "formulaire"),
 ("Saisissez les notes de vos élèves sur le téléphone.",
  ["Saisissez les *notes* de vos élèves", "sur le *téléphone.*"], "saisie"),
 ("Fichéo calcule les moyennes et les rangs tout seul.",
  ["Fichéo calcule les *moyennes*", "et les *rangs* tout seul."], "resultats"),
 ("Les bulletins sont prêts à imprimer, avec l'en-tête de la République du Bénin.",
  ["Les *bulletins* sont prêts à imprimer,", "avec l'en-tête de la", "*République du Bénin.*"], "a4"),
 ("Vous voulez d'autres fiches ? Envoyez-nous une photo de votre modèle sur WhatsApp : nous l'ajouterons.",
  ["Vous voulez *d'autres fiches ?*", "Envoyez-nous une *photo de votre modèle*", "sur WhatsApp :", "*nous l'ajouterons.*"], "modeles"),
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
  <div class="abs grand-q" style="top:440px;--d:0.2s">Fichéo arrive<br>au <span>Bénin</span></div>''' + chip(200, 800, "Enseignants", 1.0, fs=42) + chip(580, 800, "Enseignantes", 1.4, fs=42) + PERSO(400, 1000, 260, 0.6),
 "pays": tel("cap-pays.png", 90, 660, 0.15) + chip(560, 760, "« Bénin »", 0.8, fs=40) + FICTIF,
 "formulaire": tel("cap-formulaire.png", 90, 660, 0.15) + chip(560, 760, "Numéro WhatsApp", 0.5, False, fs=28) + chip(560, 900, "Circonscription scolaire", 1.6, False, fs=26) + chip(560, 1040, "Essai gratuit ✓", 3.4) + FICTIF,
 "saisie": tel("cap-saisie.png", 90, 660, 0.15) + chip(560, 900, "Sur le téléphone", 0.8, False, fs=28) + FICTIF,
 "resultats": tel("cap-resultats.png", 90, 660, 0.15) + chip(560, 820, "Moyennes ✓", 0.6) + chip(560, 960, "Rangs ✓", 1.6) + FICTIF,
 "a4": '''
  <div class="abs a4 pop" style="left:230px;top:560px;width:620px;--d:0.2s"><img src="cap-bulletin.png" alt=""></div>''' + chip(300, 1530, "République du Bénin ✓", 1.6, fs=40) + FICTIF.replace("left:100px;top:1540px", "left:880px;top:1420px"),
 "modeles": tel("cap-classe.png", 90, 660, 0.15) + chip(560, 820, "D’autres fiches ?", 0.4, False, fs=28) + chip(560, 960, "📷 Votre modèle", 1.8, fs=30) + chip(560, 1100, "Sur WhatsApp", 3.0, fs=30) + FICTIF,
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
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>lien dans la bio</b></div>
    <div class="abonne pop" style="--d:7.9s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "BÉNIN · INSCRIPTION")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Inscription au Bénin ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
