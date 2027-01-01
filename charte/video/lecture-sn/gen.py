# Fabrique video.html (tutoriel « Votre fiche de lecture CI-CP », Sénégal, 01/01/2027, demande du propriétaire) :
# pour l'enseignant du Sénégal qui a envoyé son modèle. Paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../pretes-tutoriel/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md, puis recaler sur les pauses), puis python3 gen.py.
import json
# Débuts et fins relevés sur la voix reçue le 01/01/2027 (aligner.py, puis recalés sur les pauses)
DEBUTS = [(0.0, 7.18), (7.55, 11.39), (11.89, 16.31), (16.78, 18.76), (19.16, 22.66), (23.07, 30.86), (31.33, 40.3), (40.81, 46.18), (46.72, 53.69), (54.17, 60.01)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Bonjour ! Voici la fiche de lecture CI-CP que Fichéo a préparée d'après votre modèle. Voici comment l'essayer.",
  ["Bonjour !", "Voici la *fiche de lecture CI-CP*", "préparée *d’après votre modèle.*", "Voici comment l’essayer."], "titre"),
 ("Inscrivez-vous en choisissant le Sénégal, puis créez votre classe.",
  ["Inscrivez-vous en choisissant *le Sénégal,*", "puis *créez votre classe.*"], "pays"),
 ("Dans votre classe, touchez « Fiches de lecture CI-CP ».",
  ["Dans votre classe, touchez", "« *Fiches de lecture CI-CP* »."], "carte"),
 ("Touchez « Nouvelle fiche de lecture ».",
  ["Touchez « *Nouvelle fiche de lecture* »."], "liste"),
 ("Écrivez le son du jour, la phrase-clé et le mot-clé.",
  ["Écrivez *le son du jour,*", "la *phrase-clé* et le *mot-clé.*"], "saisie"),
 ("Touchez « Proposer des mots et des phrases » : l'IA propose des mots, des phrases et des dictées. Vous relisez et vous corrigez.",
  ["Touchez « *Proposer des mots et des phrases* » :", "l’IA propose des *mots, des phrases*", "et des *dictées.*", "Vous relisez et vous corrigez."], "ia"),
 ("Touchez « Voir et imprimer la fiche ». En haut : votre école, votre IEF, votre classe et votre effectif. Les moyens suivent votre modèle.",
  ["Touchez « *Voir et imprimer la fiche* ».", "En haut : *votre école, votre IEF,*", "*votre classe et votre effectif.*", "Les moyens suivent *votre modèle.*"], "fiche"),
 ("Les quatre séances sont prêtes, et les syllabes se forment toutes seules avec les lettres déjà étudiées.",
  ["Les *quatre séances* sont prêtes,", "et les *syllabes se forment toutes seules*", "avec les lettres déjà étudiées."], "syllabes"),
 ("La fiche vous plaît ? Devenez notre ambassadeur au Sénégal : vous êtes rémunéré pour chaque collègue qui s'abonne grâce à vous.",
  ["La fiche vous plaît ?", "Devenez *notre ambassadeur au Sénégal :*", "vous êtes *rémunéré* pour chaque collègue", "qui s’abonne grâce à vous."], "ambassadeur"),
 ("Dites-nous sur WhatsApp ce qu'il faut corriger ou ajouter. Fichéo, toute l'école dans un seul outil.",
  ["Dites-nous sur WhatsApp", "ce qu’il faut *corriger ou ajouter.*", "Fichéo, toute l’école dans un *seul outil.*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def un(img): return tel(img, 320, 540, 0.15)
def feuille(img): return f'<div class="abs feuille in" style="left:70px;top:430px;width:940px;--d:0.15s"><img src="{img}" alt=""></div>'
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1440px;--d:0.6s">Exemple fictif · école, classe et enseignante créées pour la vidéo</div>'
FICTIF_BAS = FICTIF.replace("top:1440px", "top:1460px")
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:500px;--d:0.2s">Votre fiche de lecture<br><span>CI-CP</span></div>'
    + chip(240, 820, "Préparée d’après votre modèle", 1.6, fs=44) + PERSO(420, 1010, 230, 0.6),
 "pays": '<div class="abs grand-q" style="top:560px;--d:0.15s">Inscrivez-vous<br><span>🇸🇳 Sénégal</span></div>'
    + chip(300, 900, "Puis créez votre classe", 1.6, fs=46),
 "carte": un("cap-carte.png") + chip(110, 700, "1", 0.3, fs=48) + chip(600, 1080, "👆 Fiches de lecture", 0.8, False, fs=34) + FICTIF,
 "liste": un("cap-liste.png") + chip(110, 700, "2", 0.3, fs=48) + chip(620, 760, "👆 Nouvelle fiche", 0.8, False, fs=36) + FICTIF,
 "saisie": un("cap-saisie.png") + chip(110, 700, "3", 0.3, fs=48) + chip(560, 880, "Son · phrase-clé · mot-clé", 0.8, False, fs=30) + FICTIF,
 "ia": un("cap-ia.png") + chip(110, 700, "4", 0.3, fs=48) + chip(650, 640, "💡 L’IA propose", 0.8, False, fs=36) + chip(650, 1200, "✓ Vous relisez", 2.6, fs=36) + FICTIF,
 "fiche": feuille("cap-fiche.png") + chip(170, 1350, "Votre école · votre classe · votre effectif", 0.9, fs=36) + FICTIF_BAS,
 "syllabes": feuille("cap-syllabes.png") + chip(210, 1350, "Les syllabes se forment toutes seules", 0.9, fs=36) + FICTIF_BAS,
 "ambassadeur": '<div class="abs grand-q" style="top:480px;--d:0.15s">Devenez notre ambassadeur<br><span>au Sénégal</span></div>'
    + chip(230, 830, "💰 Rémunéré pour chaque collègue", 1.8, fs=44) + PERSO(420, 1010, 230, 0.6),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="sous-fin in" style="--d:0.3s;font-size:46px;line-height:1.3;color:var(--encre)">Vos remarques :<br><b>sur WhatsApp</b></div>
    <div class="slogan in" style="--d:2.6s">Toute l’école<br>dans un seul outil</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · FICHE DE LECTURE CI-CP")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Votre fiche de lecture CI-CP » (Sénégal). FABRIQUÉ par gen.py : ne pas modifier à la main. Même modèle que ../pretes-tutoriel/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
