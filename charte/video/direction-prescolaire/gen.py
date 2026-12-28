# Fabrique video.html (vidéo « Espace directeur du préscolaire ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../prescolaire/. DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix reçue le 28/12/2026 (55,7 s) ; les paragraphes 3 et 4 sont coupés en plusieurs scènes
DEBUTS = [(0.0, 4.21), (4.61, 10.48), (10.96, 14.45), (14.9, 17.86), (18.38, 23.05), (23.43, 30.37), (30.9, 33.27), (33.76, 36.6), (37.1, 46.26), (46.73, 55.5)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Directeurs et directrices du préscolaire, Fichéo a maintenant votre espace !",
  ["*Directeurs* et *directrices*", "du *préscolaire,*", "Fichéo a maintenant *votre espace !*"], "titre"),
 ("Créez votre école et choisissez « Préscolaire » : le préscolaire a sa direction à part.",
  ["Créez *votre école*", "et choisissez *« Préscolaire »* :", "le préscolaire a sa *direction à part.*"], "creer"),
 ("Partagez le code de l'école avec vos enseignantes et vos enseignants.",
  ["Partagez le *code de l'école*", "avec vos *enseignantes*", "et vos *enseignants.*"], "code"),
 ("Ils le tapent dans Fichéo, et vous acceptez leur demande.",
  ["Ils le tapent dans Fichéo,", "et vous *acceptez* leur demande."], "membres"),
 ("Dans le tableau de bord, voyez vos classes, vos effectifs de garçons et de filles,",
  ["Dans le *tableau de bord,*", "voyez vos *classes,*", "vos effectifs de *garçons* et de *filles,*"], "tableau"),
 ("et l'évaluation de chaque trimestre : domaine par domaine, combien d'enfants ont acquis, sont en cours, ou n'ont pas acquis.",
  ["et l'*évaluation* de chaque trimestre :", "*domaine par domaine,*", "combien d'enfants ont *acquis,*", "sont *en cours,*", "ou *n'ont pas acquis.*"], "evalEcole"),
 ("Pour toute l'école, puis pour chaque classe.",
  ["Pour *toute l'école,*", "puis pour *chaque classe.*"], "evalClasse"),
 ("Et sans jamais voir le nom d'un enfant.",
  ["Et sans jamais voir", "le *nom d'un enfant.*"], "sansnom"),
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
  <div class="abs grand-q" style="top:440px;--d:0.2s">Espace<br><span>directeur</span><br>du préscolaire</div>''' + chip(200, 900, "Directeurs", 1.0, fs=42) + chip(560, 900, "Directrices", 1.6, fs=42) + PERSO(400, 1090, 260, 0.6),
 "creer": tel("cap-creer.png", 90, 660, 0.15) + chip(560, 820, "Votre école", 0.6) + chip(560, 980, "« Préscolaire » ✓", 1.9) + chip(560, 1140, "Direction à part", 3.6) + FICTIF,
 "code": tel("cap-ecole.png", 90, 660, 0.15) + chip(560, 1020, "Code de l’école", 0.6) + chip(560, 1170, "Par WhatsApp", 1.8) + FICTIF,
 "membres": tel("cap-enseignants.png", 90, 660, 0.15) + chip(560, 860, "Ils tapent le code", 0.4, fs=28) + chip(560, 1010, "Vous acceptez ✓", 1.8) + FICTIF,
 "tableau": tel("cap-tableau.png", 90, 660, 0.15) + chip(560, 820, "Vos classes", 1.2) + chip(560, 970, "Garçons · filles", 2.6) + FICTIF,
 "evalEcole": tel("cap-eval-ecole.png", 90, 660, 0.15) + chip(560, 760, "Domaine par domaine", 0.9, False, fs=26) + chip(560, 900, "Acquis", 2.9) + chip(560, 1020, "En cours", 4.6) + chip(560, 1140, "Non acquis", 5.6) + FICTIF,
 "evalClasse": tel("cap-eval-classe.png", 90, 660, 0.15) + chip(560, 860, "Toute l’école", 0.2) + chip(560, 1010, "Chaque classe ✓", 1.2) + FICTIF,
 "sansnom": '''
  <div class="abs grand-q" style="top:560px;--d:0.2s">Aucun<br><span>nom d’enfant</span></div>''' + chip(300, 900, "Seulement des chiffres", 1.0, fs=42),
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "DIRECTION DU PRÉSCOLAIRE")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Espace directeur du préscolaire ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
