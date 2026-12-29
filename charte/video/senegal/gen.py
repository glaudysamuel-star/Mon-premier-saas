# Fabrique video.html (vidéo « Fichéo arrive au Sénégal ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../parents-pros/. DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Débuts et fins relevés sur la voix reçue le 29/12/2026 (aligner.py puis pauses)
DEBUTS = [(0.0, 3.22), (3.55, 9.17), (9.61, 13.46), (13.85, 19.86), (20.35, 25.27), (25.76, 32.14), (32.51, 40.76)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du Sénégal, Fichéo arrive chez vous !",
  ["Enseignants du *Sénégal,*", "Fichéo *arrive chez vous !*"], "titre"),
 ("À l'inscription, choisissez le Sénégal, puis écrivez votre numéro et votre IEF.",
  ["À l'inscription, choisissez *le Sénégal,*", "puis écrivez votre *numéro* et votre *IEF.*"], "inscription"),
 ("Écrivez vos matières et leur note maximale, une seule fois pour toute l'année.",
  ["Écrivez vos *matières*", "et leur *note maximale,*", "une seule fois pour *toute l'année.*"], "matieres"),
 ("Saisissez les notes de vos élèves. Fichéo calcule tout seul les totaux, les moyennes et les rangs.",
  ["Saisissez les *notes* de vos élèves.", "Fichéo calcule *tout seul*", "les *totaux,* les *moyennes* et les *rangs.*"], "notes"),
 ("Imprimez ensuite les bulletins, avec l'en-tête de la République du Sénégal et de votre IEF.",
  ["Imprimez ensuite *les bulletins,*", "avec l'en-tête de la *République du Sénégal*", "et de *votre IEF.*"], "bulletin"),
 ("Préparations, cahier journal : les autres fiches arriveront avec vos modèles. Construisons Fichéo ensemble !",
  ["*Préparations, cahier journal :*", "les autres fiches arriveront *avec vos modèles.*", "*Construisons Fichéo ensemble !*"], "ensemble"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def feuille(img, x, y, w, d): return f'<div class="abs feuille in" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><img src="{img}" alt=""></div>'
SCENES = {
 "titre": '''
  <div class="abs grand-q" style="top:360px;--d:0.2s">Fichéo arrive<br>au <span>Sénégal</span></div>
  <div class="abs drapeau pop" style="left:420px;top:700px;--d:0.9s">🇸🇳</div>''' + PERSO(400, 1000, 260, 0.6),
 "inscription": tel("cap-pays.png", 90, 660, 0.15) + chip(560, 800, "🇸🇳 Sénégal", 0.6, fs=36) + chip(560, 950, "Numéro +221", 2.4, False, fs=28) + chip(560, 1080, "Votre IEF", 3.4, False, fs=28) + FICTIF,
 "matieres": tel("cap-matieres.png", 90, 660, 0.15) + chip(560, 820, "Vos matières", 0.4, fs=34) + chip(560, 960, "Sur 10, sur 20…", 1.6, False, fs=28) + chip(560, 1100, "Une seule fois ✓", 3.0, fs=30) + FICTIF,
 "notes": tel("cap-notes.png", 90, 660, 0.15) + chip(560, 780, "Totaux ✓", 2.6) + chip(560, 920, "Moyennes ✓", 3.4) + chip(560, 1060, "Rangs ✓", 4.2) + FICTIF,
 "bulletin": feuille("cap-bulletin-feuille.png", 150, 470, 780, 0.15) + chip(200, 1560, "🇸🇳 République du Sénégal", 2.0, fs=40) + FICTIF.replace("top:1540px", "top:1670px"),
 "ensemble": chip(200, 520, "Bientôt :", 0.2, False, fs=44) + chip(250, 680, "Préparations", 0.8, fs=46) + chip(250, 840, "Cahier journal", 1.4, fs=46) + chip(180, 1020, "📄 Avec vos modèles", 3.2, False, fs=36) + PERSO(420, 1200, 220, 0.6),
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
haut = haut.replace("</style>", """.feuille { background: #fff; padding: 18px; border-radius: 18px; box-shadow: 0 30px 60px rgba(22,27,51,.22); }
.feuille img { display: block; width: 100%; }
.drapeau { font-size: 230px; line-height: 1; }
.carte-cmp { width: 430px; padding: 30px 28px; border-radius: 30px; background: #fff; border: 6px solid; display: flex; flex-direction: column; gap: 14px; font-family: PJS; box-shadow: 0 16px 30px rgba(22,27,51,.12); }
.carte-cmp b { font-size: 42px; font-weight: 800; color: var(--encre); }
.carte-cmp span { font-size: 34px; font-weight: 700; color: var(--texte); }
.carte-cmp em { font-style: normal; font-size: 32px; font-weight: 800; padding: 10px 14px; border-radius: 16px; text-align: center; }
.carte-cmp.ok { border-color: #1F9D55; } .carte-cmp.ok em { background: #1F9D55; color: #fff; }
.carte-cmp.ko { border-color: var(--rouge); } .carte-cmp.ko em { background: var(--rouge); color: #fff; } .carte-cmp.ko span { text-decoration: line-through; opacity: .6; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHÉO · SÉNÉGAL")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Fichéo arrive au Sénégal ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
