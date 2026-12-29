# Fabrique video.html (vidéo « Espace parents compris dans l’abonnement ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../liste-personnel/. DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Débuts et fins relevés sur la voix reçue le 29/12/2026 (aligner.py puis pauses)
DEBUTS = [(0.0, 4.76), (5.2, 8.76), (9.25, 12.74), (13.2, 18.87), (19.37, 23.73), (24.18, 27.86), (28.32, 32.23), (32.75, 40.05), (40.59, 48.39)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Vous êtes enseignant, et abonné à Fichéo ? Vos enfants vont aussi à l'école.",
  ["Vous êtes *enseignant,*", "et *abonné à Fichéo ?*", "Vos enfants vont aussi *à l'école.*"], "titre"),
 ("Suivez-les avec l'espace parents : il est compris dans votre abonnement.",
  ["Suivez-les avec *l'espace parents :*", "il est *compris* dans votre abonnement."], "inclus"),
 ("Ouvrez le menu de votre compte, puis touchez « Mes enfants ».",
  ["Ouvrez le *menu* de votre compte,", "puis touchez *« Mes enfants ».*"], "menu"),
 ("Touchez « Ajouter un enfant », tapez le code donné par son enseignant, et envoyez la demande.",
  ["Touchez *« Ajouter un enfant »,*", "tapez le *code* donné par son enseignant,", "et *envoyez la demande.*"], "ajouter"),
 ("Dès que l'enseignant accepte, vous voyez les absences et les notes de votre enfant.",
  ["Dès que l'enseignant *accepte,*", "vous voyez les *absences*", "et les *notes* de votre enfant."], "suivi"),
 ("Vous pouvez même signaler une absence, depuis votre téléphone.",
  ["Vous pouvez même *signaler une absence,*", "depuis votre *téléphone.*"], "absence"),
 ("Directeurs, conseillers et inspecteurs abonnés : c'est compris pour vous aussi.",
  ["*Directeurs, conseillers*", "et *inspecteurs* abonnés :", "c'est *compris pour vous aussi.*"], "roles"),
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
  <div class="abs grand-q" style="top:420px;--d:0.2s">L’espace<br><span>parents</span></div>''' + chip(170, 760, "Pour les enseignants abonnés", 1.0, fs=40) + PERSO(400, 960, 260, 0.6),
 "inclus": tel("cap-enfants.png", 90, 660, 0.15) + chip(560, 780, "Compris ✓", 0.8, fs=44) + chip(560, 930, "Rien de plus à payer", 2.0, False, fs=28) + FICTIF,
 "menu": tel("cap-menu.png", 90, 660, 0.15) + chip(560, 820, "Menu du compte", 0.4, False, fs=28) + chip(560, 960, "👪 Mes enfants", 1.8, fs=34) + FICTIF,
 "ajouter": tel("cap-ajouter.png", 90, 660, 0.15) + chip(560, 760, "Ajouter un enfant", 0.3, False, fs=28) + chip(560, 900, "Code de l’enseignant", 1.6, fs=28) + chip(560, 1040, "Envoyer ✓", 3.6, fs=34) + FICTIF,
 "suivi": tel("cap-presences.png", 90, 660, 0.15) + chip(560, 820, "Absences ✓", 1.4) + chip(560, 960, "Notes ✓", 2.6) + FICTIF,
 "absence": tel("cap-absence.png", 90, 660, 0.15) + chip(560, 860, "Signaler une absence", 0.5, fs=28) + chip(560, 1000, "📱 Du téléphone", 2.0, False, fs=28) + FICTIF,
 "roles": chip(230, 520, "Compris aussi pour :", 0.2, False, fs=44) + chip(280, 700, "Directeurs ✓", 0.9, fs=48) + chip(280, 860, "Conseillers ✓", 1.6, fs=48) + chip(280, 1020, "Inspecteurs ✓", 2.5, fs=48) + PERSO(420, 1180, 220, 0.6),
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
haut = haut.replace("</style>", """.carte-cmp { width: 430px; padding: 30px 28px; border-radius: 30px; background: #fff; border: 6px solid; display: flex; flex-direction: column; gap: 14px; font-family: PJS; box-shadow: 0 16px 30px rgba(22,27,51,.12); }
.carte-cmp b { font-size: 42px; font-weight: 800; color: var(--encre); }
.carte-cmp span { font-size: 34px; font-weight: 700; color: var(--texte); }
.carte-cmp em { font-style: normal; font-size: 32px; font-weight: 800; padding: 10px 14px; border-radius: 16px; text-align: center; }
.carte-cmp.ok { border-color: #1F9D55; } .carte-cmp.ok em { background: #1F9D55; color: #fff; }
.carte-cmp.ko { border-color: var(--rouge); } .carte-cmp.ko em { background: var(--rouge); color: #fff; } .carte-cmp.ko span { text-decoration: line-through; opacity: .6; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "ESPACE PARENTS · ABONNÉS")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Espace parents compris dans l’abonnement ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
