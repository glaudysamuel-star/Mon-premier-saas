# Fabrique video.html (tutoriel « La fiche de réflexion hebdomadaire », Côte d'Ivoire, 02/01/2027, demande du propriétaire).
# Paragraphes de la voix off, sous-titres et scènes au même endroit. Même modèle que ../reflexion-reprise/.
# Même modèle que ../pretes-tutoriel/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md, puis recaler sur les pauses), puis python3 gen.py.
import json
# Débuts et fins relevés sur la voix reçue le 02/01/2027 (aligner.py, vérifiés sur les pauses de ffmpeg silencedetect)
DEBUTS = [(0.0, 5.31), (5.86, 9.44), (9.9, 14.65), (15.14, 21.03), (21.57, 27.34), (27.88, 34.45), (34.91, 39.45), (39.96, 43.36), (43.88, 48.98), (49.45, 55.1)]
FIXES = {9: [(49.45, 51.64), (52.29, 53.9), (53.95, 55.1)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Tutoriel : votre fiche de réflexion hebdomadaire sur Fichéo, prête en quelques minutes.",
  ["Tutoriel : votre *fiche de réflexion*", "*hebdomadaire* sur Fichéo,", "prête en *quelques minutes.*"], "titre"),
 ("Ouvrez votre classe et touchez « Fiches de réflexion ».",
  ["Ouvrez votre classe et touchez", "« *Fiches de réflexion* »."], "classe"),
 ("Touchez « Nouvelle fiche de réflexion ». La semaine et les dates sont déjà proposées.",
  ["Touchez « *Nouvelle fiche de réflexion* ».", "La *semaine et les dates*", "sont déjà proposées."], "liste"),
 ("En haut, votre nom, votre école et votre inspection sont déjà remplis. Choisissez le niveau et la matière.",
  ["En haut, *votre nom, votre école*", "et *votre inspection* sont déjà remplis.", "Choisissez le *niveau et la matière.*"], "entete"),
 ("Pour chaque rubrique, écrivez les aspects positifs, les aspects à améliorer et vos suggestions.",
  ["Pour *chaque rubrique,* écrivez", "les *aspects positifs,* les *aspects à améliorer*", "et vos *suggestions.*"], "saisie"),
 ("Dans la deuxième partie, vos pratiques enseignantes. Vous pouvez changer les domaines et les rubriques selon votre matière.",
  ["Dans la *deuxième partie,*", "vos *pratiques enseignantes.*", "Vous pouvez changer *les domaines*", "et *les rubriques* selon votre matière."], "p2"),
 ("Touchez « Fiche à imprimer », puis « Imprimer ou enregistrer en PDF ».",
  ["Touchez « *Fiche à imprimer* »,", "puis « *Imprimer ou enregistrer en PDF* »."], "imprimer"),
 ("Votre fiche est prête, au format A4, avec votre en-tête.",
  ["Votre fiche est *prête,*", "au *format A4,* avec *votre en-tête.*"], "fiche"),
 ("La semaine suivante, la nouvelle fiche reprend vos rubriques : il ne reste qu'à écrire.",
  ["La *semaine suivante,*", "la nouvelle fiche *reprend vos rubriques* :", "il ne reste *qu’à écrire.*"], "suivante"),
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
 "titre": '<div class="abs grand-q" style="top:500px;--d:0.2s">Tutoriel<br><span>Fiche de réflexion</span></div>'
    + chip(300, 830, "Prête en quelques minutes", 1.8, fs=44) + PERSO(420, 1010, 230, 0.6),
 "classe": un("cap-classe.png") + chip(110, 700, "1", 0.3, fs=48) + chip(600, 880, "👆 Fiches de réflexion", 0.9, False, fs=34) + FICTIF,
 "liste": un("cap-liste.png") + chip(110, 700, "2", 0.3, fs=48) + chip(560, 1000, "👆 Nouvelle fiche", 0.9, False, fs=36) + FICTIF,
 "entete": un("cap-entete.png") + chip(110, 700, "3", 0.3, fs=48) + chip(620, 760, "✓ Déjà rempli", 0.9, fs=36) + FICTIF,
 "saisie": un("cap-saisie.png") + chip(110, 700, "4", 0.3, fs=48) + chip(170, 1290, "Positifs · à améliorer · suggestions", 0.9, False, fs=34) + FICTIF,
 "p2": un("cap-p2.png") + chip(110, 700, "5", 0.3, fs=48) + chip(600, 760, "Mes pratiques", 0.9, False, fs=36) + FICTIF,
 "imprimer": un("cap-imprimer.png") + chip(110, 700, "6", 0.3, fs=48) + chip(600, 820, "👆 Imprimer ou PDF", 0.9, False, fs=36) + FICTIF,
 "fiche": feuille("cap-fiche.png") + chip(300, 1350, "🖨️ Format A4", 1.0, fs=40) + FICTIF_BAS,
 "suivante": '<div class="abs grand-q" style="top:520px;--d:0.15s">Semaine suivante<br><span>rubriques reprises</span></div>'
    + chip(330, 880, "✍️ Il ne reste qu’à écrire", 1.8, fs=44),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:3.2s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit :<br><b>lien dans la bio</b></div>
    <div class="sous-fin in" style="--d:4.8s;font-size:56px;line-height:1.3;color:var(--encre)"><b>Abonnez-vous !</b></div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · FICHE DE RÉFLEXION")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « La fiche de réflexion hebdomadaire ». FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../pretes-tutoriel/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
