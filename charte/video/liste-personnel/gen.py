# Fabrique video.html (vidéo « Le livret de l'enfant ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../prescolaire/. DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix reçue le 28/12/2026 (47,6 s)
DEBUTS = [(0.0, 3.85), (4.32, 10.63), (11.1, 15.55), (15.92, 20.38), (20.76, 28.41), (28.88, 30.76), (31.22, 38.8), (39.32, 47.27)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du préscolaire, le livret de l'enfant n'a jamais été aussi simple !",
  ["Enseignants du *préscolaire,*", "le *livret de l'enfant*", "n'a jamais été *aussi simple !*"], "titre"),
 ("Chaque trimestre, évaluez vos enfants domaine par domaine : touchez acquis, en cours ou non acquis.",
  ["*Chaque trimestre,*", "évaluez vos enfants", "*domaine par domaine* :", "touchez *acquis,* *en cours*", "ou *non acquis.*"], "eval"),
 ("Fichéo remplit tout seul le livret de chaque enfant : les cases sont déjà cochées.",
  ["Fichéo remplit *tout seul*", "le livret de *chaque enfant* :", "les cases sont *déjà cochées.*"], "auto"),
 ("Ajoutez une petite appréciation pour chaque enfant, si vous le souhaitez.",
  ["Ajoutez une petite *appréciation*", "pour chaque enfant,", "si vous le souhaitez."], "appr"),
 ("Puis imprimez : une page par enfant, avec votre école, la section et le trimestre déjà remplis, et la place pour les signatures.",
  ["Puis *imprimez* :", "*une page par enfant,*", "avec votre *école,* la *section*", "et le *trimestre* déjà remplis,", "et la place pour les *signatures.*"], "imprime"),
 ("Il ne reste plus qu'à le remettre aux parents.",
  ["Il ne reste plus qu'à le remettre", "*aux parents.*"], "parents"),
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
  <div class="abs grand-q" style="top:440px;--d:0.2s">Le <span>livret</span><br>de l’enfant</div>''' + chip(170, 800, "Petite section", 0.9, fs=40) + chip(560, 800, "Moyenne section", 1.3, fs=40) + chip(330, 930, "Grande section", 1.7, fs=40) + PERSO(400, 1100, 260, 0.6),
 "eval": tel("cap-eval.png", 90, 660, 0.15) + chip(560, 760, "Chaque trimestre", 0.4, False, fs=28) + chip(560, 900, "A : acquis", 3.6) + chip(560, 1020, "EC : en cours", 4.3) + chip(560, 1140, "NA : non acquis", 5.0) + FICTIF,
 "auto": '''
  <div class="abs a4 pop" style="left:90px;top:600px;width:900px;--d:0.2s"><img src="cap-livret-haut.png" alt=""></div>''' + chip(260, 1300, "Cases déjà cochées ✓", 2.6, fs=44) + FICTIF.replace("Exemple fictif", "Exemple fictif") ,
 "appr": tel("cap-livret-saisie.png", 90, 660, 0.15) + chip(560, 860, "Appréciation", 0.9) + chip(560, 1010, "Si vous voulez", 2.4) + FICTIF,
 "imprime": '''
  <div class="abs a4 pop" style="left:170px;top:560px;width:740px;--d:0.2s"><img src="cap-livret-a4.png" alt=""></div>''' + chip(110, 1480, "1 page par enfant", 1.0, fs=34) + chip(560, 1480, "Déjà rempli ✓", 3.0, fs=34) + chip(330, 1590, "Signatures ✓", 6.2, fs=34),
 "parents": '''
  <div class="abs grand-q" style="top:560px;--d:0.2s">À remettre<br><span>aux parents</span></div>''' + PERSO(400, 960, 260, 0.6),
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
    <div class="abonne pop" style="--d:6.8s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "PRÉSCOLAIRE · LIVRET DE L’ENFANT")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Le livret de l’enfant ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
