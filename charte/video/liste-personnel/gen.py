# Fabrique video.html (vidéo « Liste du personnel ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../prescolaire/. DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix reçue le 28/12/2026 (56,1 s)
DEBUTS = [(0.0, 5.58), (6.01, 14.13), (14.6, 21.87), (22.34, 28.8), (29.3, 33.79), (34.27, 37.79), (38.29, 46.97), (47.41, 55.97)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Directeurs et directrices, vos enseignants ne sont pas encore sur Fichéo ? Pas de problème !",
  ["*Directeurs* et *directrices,*", "vos enseignants ne sont pas encore", "sur Fichéo ?", "*Pas de problème !*"], "titre"),
 ("Dans Mon école, ouvrez « Personnel de l'école » et tapez vous-même la liste : le nom, la classe tenue et le numéro WhatsApp.",
  ["Dans *Mon école,* ouvrez", "*« Personnel de l'école »*", "et tapez *vous-même* la liste :", "le *nom,* la *classe tenue*", "et le *numéro WhatsApp.*"], "saisie"),
 ("Pour chaque enseignant, touchez « Inviter » : WhatsApp s'ouvre avec un message tout prêt et le lien de l'école.",
  ["Pour chaque enseignant,", "touchez *« Inviter »* :", "WhatsApp s'ouvre avec un *message tout prêt*", "et le *lien de l'école.*"], "inviter"),
 ("L'enseignant s'inscrit avec ce numéro, touche « Rejoindre », et c'est fait : vous n'avez rien à accepter.",
  ["L'enseignant s'inscrit *avec ce numéro,*", "touche *« Rejoindre »,*", "et *c'est fait* :", "vous n'avez *rien à accepter.*"], "rejoindre"),
 ("D'un coup d'œil, vous voyez qui a rejoint l'école et qui n'est pas encore inscrit.",
  ["D'un *coup d'œil,* vous voyez", "qui *a rejoint* l'école", "et qui n'est *pas encore inscrit.*"], "statuts"),
 ("Et vous imprimez la liste du personnel en A4.",
  ["Et vous *imprimez*", "la *liste du personnel* en A4."], "a4"),
 ("Une question ? Écrivez-nous sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq.",
  ["Une question ?", "Écrivez-nous sur *WhatsApp*", "au *+225 05 65 10 71 55.*"], "action"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
BULLE = '''
  <div class="abs pop" style="left:430px;top:1010px;width:560px;--d:2.4s;background:#DCF8C6;border-radius:28px 28px 6px 28px;padding:26px 30px;box-shadow:0 10px 30px rgba(0,0,0,.18);font:500 27px/1.4 var(--f-corps,sans-serif);color:#111">
    Bonjour BAMBA Issa 👋 Notre école EPP Les Flamboyants utilise maintenant Fichéo. Je vous ai mis dans la liste du personnel de l’école.<br><br>Pour nous rejoindre :<br>1. Touchez ce lien…
    <div style="text-align:right;font-size:22px;color:#667;margin-top:8px">✓✓</div></div>'''
SCENES = {
 "titre": '''
  <div class="abs grand-q" style="top:440px;--d:0.2s">Le <span>personnel</span><br>de l’école</div>''' + chip(200, 800, "Directeurs", 1.0, fs=42) + chip(560, 800, "Directrices", 1.5, fs=42) + PERSO(400, 1000, 260, 0.6),
 "saisie": tel("cap-saisie.png", 90, 660, 0.15) + chip(560, 760, "Personnel de l’école", 1.2, False, fs=26) + chip(560, 900, "Nom", 4.0) + chip(560, 1020, "Classe tenue", 5.4) + chip(560, 1140, "WhatsApp", 6.8) + FICTIF,
 "inviter": tel("cap-liste.png", 90, 660, 0.15) + chip(560, 760, "Inviter", 0.9) + BULLE + FICTIF,
 "rejoindre": tel("cap-rejoindre.png", 90, 660, 0.15) + chip(560, 860, "Avec ce numéro", 0.6, False, fs=28) + chip(560, 1000, "« Rejoindre »", 1.8) + chip(560, 1140, "Rien à accepter ✓", 4.2, fs=28) + FICTIF,
 "statuts": tel("cap-statuts.png", 90, 660, 0.15) + chip(560, 900, "A rejoint ✓", 1.4) + chip(560, 1040, "Pas encore inscrit", 2.8, fs=28) + FICTIF,
 "a4": '''
  <div class="abs a4 pop" style="left:90px;top:700px;width:900px;--d:0.2s"><img src="cap-fiche-a4.png" alt=""></div>''' + chip(320, 1220, "Liste en A4 ✓", 1.4, fs=44) + FICTIF,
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
    <div class="abonne pop" style="--d:7.2s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "MON ÉCOLE · PERSONNEL")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Liste du personnel ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
