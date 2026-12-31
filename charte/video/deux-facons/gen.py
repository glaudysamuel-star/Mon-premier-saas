# Fabrique video.html (tutoriel « Deux façons de créer votre fiche ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../ia-remplit-tout/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md), puis python3 gen.py.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio »)
# Débuts et fins relevés sur la voix reçue le 31/12/2026 (aligner.py)
DEBUTS = [(0.0, 6.14), (6.61, 18.92), (19.32, 28.85), (29.15, 40.15), (40.49, 48.52), (48.91, 56.03), (56.49, 61.06), (61.32, 69.37)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Dans Fichéo, il y a deux façons de créer votre fiche pratique avec l'IA. Voyons la différence.",
  ["Dans Fichéo, il y a", "*deux façons* de créer votre fiche", "pratique *avec l'IA.*", "Voyons *la différence.*"], "titre"),
 ("Première façon : « Demandez votre fiche ». Écrivez simplement la leçon voulue, par exemple : lecture, la lettre n, séance deux. Puis touchez « Créer la fiche ».",
  ["*Première façon :*", "« *Demandez votre fiche* ».", "Écrivez simplement *la leçon voulue,*", "par exemple : *lecture, la lettre n,*", "*séance 2.*", "Puis touchez « *Créer la fiche* »."], "demande"),
 ("Fichéo trouve tout seul la discipline, la leçon et la séance dans la progression. Puis l'IA remplit toute la fiche, sans autre geste.",
  ["Fichéo trouve *tout seul*", "la discipline, *la leçon et la séance*", "dans la progression.", "Puis *l'IA remplit toute la fiche,*", "sans autre geste."], "rempli"),
 ("Deuxième façon : le bouton orange, « Nouvelle fiche pratique ». Ici, c'est vous qui choisissez la discipline, la date, la leçon et la séance, case par case.",
  ["*Deuxième façon :* le bouton orange,", "« *Nouvelle fiche pratique* ».", "Ici, *c'est vous qui choisissez*", "la discipline, la date,", "la leçon et la séance,", "*case par case.*"], "nouvelle"),
 ("Ensuite, touchez « Remplir avec l'aide de l'IA ». Ou, si vous préférez, écrivez vous-même votre déroulement.",
  ["Ensuite, touchez", "« *Remplir avec l'aide de l'IA* ».", "Ou, si vous préférez,", "*écrivez vous-même* votre déroulement."], "bouton"),
 ("En résumé : la demande écrite, c'est le plus rapide. La nouvelle fiche, c'est pour tout choisir vous-même.",
  ["*En résumé :*", "la demande écrite, *c'est le plus rapide.*", "La nouvelle fiche,", "c'est pour *tout choisir vous-même.*"], "resume"),
 ("Dans les deux cas, relisez la fiche et cochez chaque partie, la durée aussi, avant d'imprimer.",
  ["*Dans les deux cas,*", "relisez la fiche et *cochez chaque partie,*", "*la durée aussi,* avant d'imprimer."], "relire"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]
if FB:
    P[-1] = ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin")

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def deux(a, b, d2): return tel(a, 50, 600, 0.15) + tel(b, 566, 640, d2)  # deux téléphones : avant, puis après
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1590px;--d:0.6s">Exemple fictif · proposition de l’IA écrite pour la vidéo</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def col(x, y, n, coul, titre, lignes, d, cls):
    return (f'<div class="abs col {cls} in" style="left:{x}px;top:{y}px;--d:{d}s"><span class="num" style="background:{coul}">{n}</span><h3>{titre}</h3>'
            + "".join(f"<p>{l}</p>" for l in lignes) + "</div>")
BLEU, ORANGE = "var(--encre)", "#C2410C"
SCENES = {
 "titre": '<div class="abs grand-q" style="top:370px;--d:0.2s">2 manières<br><span>de créer votre fiche</span></div>'
    + tel("cap-liste.png", 320, 640, 1.2) + chip(40, 1010, "① Demandez votre fiche", 2.4, fs=34) + chip(560, 1310, "② Nouvelle fiche pratique", 3.4, fs=34),
 "demande": tel("cap-liste.png", 50, 600, 0.15) + tel("cap-demande.png", 566, 640, 2.6) + chip(110, 1490, "① J’écris la leçon voulue", 0.8, fs=40) + FICTIF,
 "rempli": deux("cap-entete.png", "cap-ia-rempli.png", 4.0) + chip(80, 1490, "Leçon et séance trouvées ✓", 0.8, fs=38) + chip(560, 1490, "L’IA remplit tout ✓", 4.4, fs=38) + FICTIF,
 "nouvelle": deux("cap-nouvelle.png", "cap-nouvelle-seance.png", 4.0) + chip(110, 1490, "② Je choisis case par case", 0.8, fs=40) + FICTIF,
 "bouton": tel("cap-bouton-ia.png", 320, 560, 0.15) + chip(90, 1460, "Remplir avec l’aide de l’IA", 0.9, fs=38) + chip(250, 1580, "… ou j’écris moi-même", 3.6, plein=False, fs=38),
 "resume": '<div class="abs grand-q" style="top:420px;--d:0.1s;font-size:90px">En résumé</div>'
    + col(50, 640, "1", BLEU, "Demandez votre fiche", ["J’écris une phrase.", "Fichéo trouve la leçon.", "L’IA remplit tout.", "<b>Le plus rapide.</b>"], 0.6, "bleu")
    + col(560, 640, "2", ORANGE, "Nouvelle fiche pratique", ["Je choisis chaque case.", "L’IA aide si je veux.", "Ou j’écris moi-même.", "<b>Tout choisir.</b>"], 3.4, "orange"),
 "relire": deux("cap-revoir.png", "cap-cocher.png", 2.4) + chip(170, 1490, "Relire ✓ Cocher ✓ Imprimer", 3.4, fs=40) + FICTIF,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
    <div class="abonne pop" style="--d:''' + ("3.5" if FB else "6.8") + '''s">🔔 Abonnez-vous !</div>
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
.col { width: 470px; box-sizing: border-box; background: #fff; border-radius: 36px; padding: 40px 34px; box-shadow: 0 30px 60px rgba(22,27,51,.18); font-family: PJS; color: var(--encre); }
.col h3 { margin: 0 0 22px; font-size: 44px; line-height: 1.15; font-weight: 800; }
.col p { margin: 14px 0 0; font-size: 34px; line-height: 1.35; font-weight: 600; color: var(--texte); }
.col.bleu { border: 6px solid var(--encre); } .col.orange { border: 6px solid #C2410C; } .col.orange h3 { color: #C2410C; }
.num { display: inline-block; width: 70px; height: 70px; line-height: 70px; text-align: center; border-radius: 50%; color: #fff; font-size: 42px; font-weight: 800; margin-bottom: 18px; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · DEUX FAÇONS DE CRÉER VOTRE FICHE")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Deux façons de créer votre fiche ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
