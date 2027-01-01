# Fabrique video.html (tutoriel « La formule Fiches toutes prêtes au trimestre », 01/01/2027, demande du propriétaire) :
# paragraphes de la voix off, sous-titres et scènes au même endroit. Même modèle que ../ia-essai/.
# Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md, puis recaler sur les pauses), puis python3 gen.py.
import json
# Débuts et fins relevés sur la voix reçue le 01/01/2027 (aligner.py, puis recalés sur les pauses)
DEBUTS = [(0.0, 5.68), (6.15, 11.8), (12.31, 18.1), (18.56, 20.61), (21.14, 28.8), (29.3, 34.55), (35.02, 38.78), (39.28, 42.03), (42.53, 46.06), (46.56, 52.6)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Vous êtes abonné à l'année ? Ajoutez les fiches préconçues avec la formule au trimestre. Voici comment.",
  ["Vous êtes *abonné à l’année ?*", "Ajoutez les *fiches préconçues*", "avec la *formule au trimestre.*", "Voici comment."], "titre"),
 ("Abonné avant le 7 janvier ? Rien à faire : les fiches toutes prêtes sont déjà comprises.",
  ["Abonné *avant le 7 janvier ?*", "Rien à faire :", "elles sont *déjà comprises.*"], "avantage"),
 ("Sinon, dans votre classe, ouvrez les fiches pratiques, puis touchez « Fiches toutes prêtes ».",
  ["Sinon, dans votre classe,", "ouvrez les *fiches pratiques,*", "puis touchez « *Fiches toutes prêtes* »."], "carte"),
 ("Touchez « Voir la formule ».",
  ["Touchez « *Voir la formule* »."], "refus"),
 ("La formule au trimestre est déjà choisie. Elle va jusqu'à la fin du trimestre : le 28 février, puis le 31 mai.",
  ["La formule au trimestre", "est *déjà choisie.*", "Elle va jusqu’à *la fin du trimestre :*", "le 28 février, puis le 31 mai."], "offre"),
 ("Touchez « Payer », puis payez avec Wave, Orange Money, MTN, Moov ou la carte bancaire.",
  ["Touchez « *Payer* »,", "puis payez avec *Wave, Orange Money,*", "*MTN, Moov* ou la carte bancaire."], "payer"),
 ("C'est fait : vos fiches toutes prêtes sont ouvertes jusqu'à la fin du trimestre.",
  ["*C’est fait :*", "vos fiches toutes prêtes sont ouvertes", "jusqu’à *la fin du trimestre.*"], "bandeau"),
 ("Revenez dans « Fiches toutes prêtes » et touchez le mois.",
  ["Revenez dans « Fiches toutes prêtes »", "et touchez *le mois.*"], "mois"),
 ("Tout le mois s'imprime d'un coup, au nom de votre école.",
  ["*Tout le mois* s’imprime d’un coup,", "*au nom de votre école.*"], "imprimer"),
 ("Fichéo, toute l'école dans un seul outil. Essai gratuit : lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit :* lien dans la bio.", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def un(img): return tel(img, 320, 540, 0.15)
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1440px;--d:0.6s">Exemple fictif · classe et fiches créées pour la vidéo</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:500px;--d:0.2s">Fiches préconçues<br><span>au trimestre</span></div>'
    + chip(250, 820, "Pour les abonnés à l’année", 1.6, fs=44) + PERSO(420, 1010, 230, 0.6),
 "avantage": '<div class="abs grand-q" style="top:560px;--d:0.15s">Abonné avant<br><span>le 7 janvier ?</span></div>'
    + chip(330, 900, "✓ Déjà compris", 1.8, fs=52),
 "carte": un("cap-carte.png") + chip(110, 700, "1", 0.8, fs=48) + FICTIF,
 "refus": un("cap-refus.png") + chip(110, 700, "2", 0.3, fs=48) + chip(650, 1050, "👆 Voir la formule", 0.8, False, fs=34) + FICTIF,
 "offre": un("cap-offre.png") + chip(600, 860, "28 février · 31 mai", 2.2, False, fs=34) + FICTIF,
 "payer": un("cap-payer.png") + chip(110, 700, "3", 0.3, fs=48) + chip(720, 1030, "👆 Payer", 0.8, False, fs=38) + FICTIF,
 "bandeau": un("cap-bandeau.png") + chip(720, 700, "✓ Ouvert", 0.8, fs=38) + FICTIF,
 "mois": un("cap-mois.png") + chip(110, 700, "4", 0.3, fs=48) + chip(720, 985, "👆 Le mois", 0.8, False, fs=36) + FICTIF,
 "imprimer": un("cap-imprimer.png") + chip(660, 800, "🖨 Tout le mois", 0.8, fs=38) + FICTIF,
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · FORMULE AU TRIMESTRE")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « La formule Fiches toutes prêtes au trimestre ». FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../ia-essai/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
