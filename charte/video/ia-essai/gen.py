# Fabrique video.html (vidéo « L'aide par l'IA : 3 essais gratuits ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../mali/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md), puis python3 gen.py.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio », voir LISEZMOI.md)
# Débuts et fins relevés sur la voix reçue le 30/12/2026 (aligner.py puis pauses)
DEBUTS = [(0.0, 4.04), (4.47, 10.41), (10.74, 19.49), (19.98, 25.76), (26.3, 31.11), (31.61, 37.96), (38.41, 43.14), (43.58, 54.35), (54.79, 62.68)]
FIXES = {}
if FB:  # la voix de Facebook (voix-off-facebook.mp3) n'a plus la phrase « Pour faire l'essai… dans la bio » (57,87 à 61,90 s, coupée)
    DEBUTS = DEBUTS[:-1] + [(54.79, 58.65)]
    FIXES = {8: [(54.79, 57.5), (57.87, 58.65)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants, essayez l'aide par l'IA de Fichéo, gratuitement !",
  ["Enseignants, essayez", "*l'aide par l'IA* de Fichéo,", "*gratuitement !*"], "titre"),
 ("Pendant votre essai gratuit, vous avez trois essais de l'IA, sur la fiche de votre choix.",
  ["Pendant votre essai gratuit,", "vous avez *trois essais de l'IA,*", "sur *la fiche de votre choix.*"], "essais"),
 ("Fiche de leçon : touchez « Remplir avec l'aide de l'IA ». En une minute, la situation et le déroulement sont prêts.",
  ["*Fiche de leçon :* touchez", "« *Remplir avec l'aide de l'IA* ».", "En *une minute,* la situation", "et le déroulement *sont prêts.*"], "lecon"),
 ("Au préscolaire, l'IA reprend le programme officiel et écrit le déroulement pour les tout-petits.",
  ["*Au préscolaire,* l'IA reprend", "*le programme officiel*", "et écrit le déroulement", "pour *les tout-petits.*"], "presco"),
 ("Plan de session : écrivez l'objectif de la semaine, l'IA propose toutes les séances.",
  ["*Plan de session :* écrivez", "*l'objectif de la semaine,*", "l'IA propose *toutes les séances.*"], "plan"),
 ("Fiche de réflexion : notez quelques mots, l'IA les met au propre et propose des suggestions.",
  ["*Fiche de réflexion :*", "notez *quelques mots,*", "l'IA les *met au propre*", "et propose *des suggestions.*"], "reflexion"),
 ("Relisez, corrigez, imprimez : vous restez l'auteur de vos fiches.",
  ["*Relisez, corrigez, imprimez :*", "vous restez *l'auteur de vos fiches.*"], "auteur"),
 ("Abonnez-vous à l'année scolaire avant le 7 janvier : l'aide par l'IA est comprise jusqu'au 31 août. Après le 7 janvier, elle sera dans une formule à part.",
  ["Abonnez-vous à *l'année scolaire*", "*avant le 7 janvier :*", "l'aide par l'IA est comprise", "*jusqu'au 31 août.*", "Après le 7 janvier,", "elle sera dans *une formule à part.*"], "offre"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]
if FB:
    P[-1] = ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin")

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def deux(a, b, d2): return tel(a, 50, 600, 0.15) + tel(b, 566, 640, d2)  # deux téléphones : avant, puis après l'aide de l'IA
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1590px;--d:0.6s">Exemple fictif · texte de l’IA écrit pour la vidéo</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def feuille(img, x, y, w, d): return f'<div class="abs feuille in" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><img src="{img}" alt=""></div>'
SCENES = {
 "titre": '''
  <div class="abs grand-q" style="top:560px;--d:0.2s">L’aide par l’IA<br><span>3 essais gratuits</span></div>''' + chip(390, 900, "💡 Fichéo", 0.9, fs=44) + PERSO(400, 1080, 250, 0.6),
 "essais": '<div class="abs grand-q" style="top:560px;--d:0.15s"><span>3</span> essais offerts</div>'
    + chip(120, 820, "Fiche de leçon", 1.6, fs=40) + chip(560, 820, "Préscolaire", 2.0, fs=40)
    + chip(120, 960, "Plan de session", 2.4, fs=40) + chip(560, 960, "Fiche de réflexion", 2.8, fs=40)
    + chip(250, 1140, "🎁 Pendant l’essai gratuit", 3.4, False, fs=36) + PERSO(420, 1260, 200, 0.6),
 "lecon": deux("cap-lecon-bouton.png", "cap-lecon-deroulement.png", 5.0) + chip(330, 1490, "⏱ 1 minute", 5.2, fs=40) + FICTIF,
 "presco": deux("cap-presco-bouton.png", "cap-presco-rempli.png", 4.1) + chip(260, 1490, "📘 Programme officiel", 1.2, fs=38) + FICTIF,
 "plan": deux("cap-plan-bouton.png", "cap-plan-lundi.png", 2.8) + chip(300, 1490, "8 séances ✓", 3.6, fs=40) + FICTIF,
 "reflexion": deux("cap-ref-notes.png", "cap-ref-propre.png", 3.5) + chip(160, 1490, "Vos mots → au propre ✓", 3.7, fs=38) + FICTIF,
 "auteur": feuille("cap-plan-a4.png", 215, 520, 650, 0.15).replace("--d:", "height:auto;--d:") + chip(110, 1490, "Relire ✓", 0.6, fs=40) + chip(400, 1490, "Corriger ✓", 1.2, fs=40) + chip(720, 1490, "Imprimer ✓", 1.8, fs=40),
 "offre": '<div class="abs grand-q" style="top:540px;--d:0.15s">Avant le<br><span>7 janvier</span></div>'
    + chip(170, 880, "📅 Abonnement année scolaire", 1.0, fs=40) + chip(170, 1030, "💡 IA comprise jusqu’au 31 août ✓", 3.3, fs=40)
    + chip(170, 1230, "Après le 7 janvier : formule à part", 7.8, False, fs=36) + PERSO(450, 1320, 150, 0.6),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
    <div class="abonne pop" style="--d:''' + ("3.3" if FB else "7.9") + '''s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHÉO · AIDE PAR L’IA")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « L'aide par l'IA : 3 essais gratuits ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
