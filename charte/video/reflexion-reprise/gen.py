# Fabrique video.html (TikTok « Votre fiche de réflexion prête pour la reprise », Côte d'Ivoire, 02/01/2027) :
# script de la tâche du matin, voix reçue le 02/01/2027. Paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../pretes-tutoriel/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md, puis recaler sur les pauses), puis python3 gen.py.
import json
# Débuts et fins relevés sur la voix reçue le 02/01/2027 (pauses de ffmpeg silencedetect)
DEBUTS = [(0.0, 5.09), (5.58, 9.9), (10.44, 14.89), (15.4, 19.18), (19.67, 22.58), (23.05, 26.55), (27.06, 33.0)]
FIXES = {6: [(27.06, 29.46), (29.95, 31.95), (32.2, 33.0)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Lundi 4 janvier, on reprend la classe. Votre fiche de réflexion est-elle prête ?",
  ["*Lundi 4 janvier,* on reprend la classe.", "Votre *fiche de réflexion*", "est-elle prête ?"], "titre"),
 ("Chaque semaine, c'est pareil. On la refait à la main, et la soirée passe.",
  ["Chaque semaine, c’est pareil.", "On la refait *à la main,*", "et *la soirée passe.*"], "main"),
 ("Moi, j'ouvre Fichéo sur mon téléphone. Je choisis la fiche de réflexion.",
  ["Moi, j’ouvre *Fichéo* sur mon téléphone.", "Je choisis la *fiche de réflexion.*"], "classe"),
 ("Je la prépare pour ma classe. Ici, c'est un exemple fictif.",
  ["Je la prépare *pour ma classe.*", "Ici, c’est un *exemple fictif.*"], "saisie"),
 ("Je relis toujours. C'est moi qui connais mes élèves.",
  ["Je *relis* toujours.", "C’est moi qui *connais mes élèves.*"], "relire"),
 ("Puis je l'imprime. Ma fiche est prête pour la reprise.",
  ["Puis *je l’imprime.*", "Ma fiche est *prête pour la reprise.*"], "fiche"),
 ("Fichéo, toute l'école dans un seul outil. Essai gratuit : lien dans la bio. Abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit* : lien dans la bio.", "*Abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def un(img): return tel(img, 320, 540, 0.15)
def feuille(img): return f'<div class="abs feuille in" style="left:70px;top:430px;width:940px;--d:0.15s"><img src="{img}" alt=""></div>'
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1440px;--d:0.4s">Exemple fictif · école, classe et enseignante créées pour la vidéo</div>'
FICTIF_BAS = FICTIF.replace("top:1440px", "top:1460px")
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:500px;--d:0.2s">Lundi<br><span>4 janvier</span></div>'
    + chip(250, 830, "Votre fiche de réflexion est prête ?", 2.4, fs=42) + PERSO(420, 1010, 230, 0.6),
 "main": '<div class="abs grand-q" style="top:520px;--d:0.15s">Chaque semaine…<br><span>à la main ✍️</span></div>'
    + chip(330, 880, "🌙 Et la soirée passe", 2.4, fs=46),
 "classe": un("cap-classe.png") + chip(600, 880, "👆 Fiches de réflexion", 2.4, False, fs=34) + FICTIF,
 "saisie": un("cap-saisie.png") + chip(170, 1290, "Positifs · à améliorer · suggestions", 0.8, False, fs=34) + FICTIF,
 "relire": un("cap-relire.png") + chip(650, 700, "✓ Je relis", 0.5, fs=38) + chip(600, 1150, "Je connais mes élèves", 2.0, False, fs=32) + FICTIF,
 "fiche": feuille("cap-fiche.png") + chip(250, 1350, "🖨️ Prête pour la reprise", 1.0, fs=40) + FICTIF_BAS,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:2.9s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit :<br><b>lien dans la bio</b></div>
    <div class="sous-fin in" style="--d:5.1s;font-size:56px;line-height:1.3;color:var(--encre)"><b>Abonnez-vous !</b></div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHE DE RÉFLEXION · REPRISE")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "TikTok « Fiche de réflexion prête pour la reprise ». FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../pretes-tutoriel/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
