# Fabrique video.html (tutoriel privé « Les comptes démo ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../benin/. Tutoriel PRIVÉ (pas pour les réseaux) : ni slogan ni « Abonnez-vous ». DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix à recevoir : en attendant, temps estimés d'après la longueur des textes
DEBUTS = []
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Tutoriel : essayer Fichéo comme un enseignant d'un autre pays, avec les comptes démo.",
  ["*Tutoriel :* essayer Fichéo", "comme un enseignant", "*d'un autre pays,*", "avec les *comptes démo.*"], "titre"),
 ("Dans l'admin, ouvrez l'onglet « Comptes démo ».",
  ["Dans l'admin, ouvrez", "l'onglet *« Comptes démo ».*"], "onglet"),
 ("Il y a un compte pour chacun des huit pays : Burkina Faso, Bénin, Gabon, Mali, Sénégal, Cameroun, Togo et Niger.",
  ["Un compte pour chacun", "des *huit pays :*", "Burkina Faso, Bénin, Gabon,", "Mali, Sénégal, Cameroun,", "Togo et Niger."], "liste"),
 ("Touchez « Ouvrir » à côté du pays, puis « Copier le lien ».",
  ["Touchez *« Ouvrir »*", "à côté du pays,", "puis *« Copier le lien ».*"], "lien"),
 ("Collez ce lien dans une fenêtre de navigation privée, pas dans celle de l'admin. Il sert une seule fois, pendant dix minutes.",
  ["Collez ce lien dans une", "*fenêtre de navigation privée,*", "*pas* dans celle de l'admin.", "Il sert *une seule fois,*", "pendant *dix minutes.*"], "prive"),
 ("Vous voilà dans le compte démo, comme un enseignant du Sénégal : créez une classe, saisissez des notes, imprimez un bulletin.",
  ["Vous voilà dans *le compte démo,*", "comme un enseignant *du Sénégal :*", "créez une classe,", "saisissez des notes,", "imprimez *un bulletin.*"], "demo"),
 ("Ce que vous créez reste pour la prochaine fois. Pour revenir, redemandez simplement un lien.",
  ["Ce que vous créez *reste*", "pour la prochaine fois.", "Pour revenir,", "*redemandez un lien.*"], "classe"),
 ("Ces comptes n'ont pas de numéro WhatsApp, et ne comptent pas dans vos statistiques. Les vrais inscrits de chaque pays sont dans « Statistiques », carte « Par pays ».",
  ["Ces comptes n'ont *pas de WhatsApp,*", "et *ne comptent pas*", "dans vos statistiques.", "Les *vrais inscrits* de chaque pays :", "« Statistiques », carte *« Par pays ».*"], "stats"),
 ("Bonne découverte !",
  ["*Bonne découverte !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
DR = ["🇧🇫", "🇧🇯", "🇬🇦", "🇲🇱", "🇸🇳", "🇨🇲", "🇹🇬", "🇳🇪"]
SCENES = {
 "titre": '''
  <div class="abs grand-q" style="top:440px;--d:0.2s">Les comptes<br><span>démo</span></div>''' + chip(300, 820, "8 pays à essayer", 1.2, fs=46) + PERSO(400, 1000, 260, 0.6),
 "onglet": tel("cap-onglet.png", 90, 660, 0.15) + chip(560, 700, "Onglet « Comptes démo »", 0.6, fs=26) + chip(560, 840, "Super-admin 🔒", 1.6, False, fs=28) + FICTIF,
 "liste": tel("cap-liste.png", 90, 660, 0.15) + "".join(chip(600 + (i % 2) * 170, 700 + (i // 2) * 130, DR[i], round(1.6 + i * 0.6, 2), False, fs=56) for i in range(8)) + FICTIF,
 "lien": tel("cap-lien.png", 90, 660, 0.15) + chip(560, 820, "1. Ouvrir", 0.5) + chip(560, 960, "2. Copier le lien", 1.8, fs=30) + FICTIF,
 "prive": chip(260, 460, "🕶️ Navigation privée", 0.2, fs=52) + '''
  <div class="abs pop" style="left:110px;top:660px;width:860px;--d:0.8s;background:#fff;border:6px solid var(--mangue);border-radius:36px;padding:44px 40px;text-align:center;font:800 50px/1.3 PJS;color:var(--encre)">Collez le lien dans une<br>fenêtre privée,<br><span style="color:var(--rouge)">pas dans celle de l’admin</span></div>'''
    + chip(170, 1180, "1 seule fois", 4.0, fs=40) + chip(560, 1180, "⏱ 10 minutes", 4.8, fs=40) + PERSO(450, 1320, 150, 0.6),
 "demo": tel("cap-demo-accueil.png", 90, 660, 0.15) + chip(560, 760, "🇸🇳 Démo Sénégal", 0.6, fs=30) + chip(560, 900, "Classe", 3.2) + chip(560, 1040, "Notes", 4.0) + chip(560, 1180, "Bulletin", 4.8) + FICTIF,
 "classe": tel("cap-demo-classe.png", 90, 660, 0.15) + chip(560, 820, "Tout reste ✓", 0.6) + chip(560, 960, "Nouveau lien", 3.2) + FICTIF,
 "stats": tel("cap-stats.png", 90, 660, 0.15) + chip(560, 760, "Pas de WhatsApp", 0.6, fs=28) + chip(560, 900, "Hors statistiques", 2.4, fs=28) + chip(560, 1040, "Carte « Par pays »", 6.0, fs=28) + FICTIF,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">8 pays<br>à essayer</div>
    <div class="sous-fin in" style="--d:1.0s;font-size:46px;line-height:1.3;color:var(--encre)">Tutoriel de l’admin<br><b>Bonne découverte !</b></div>
  </div>''',
}

# Temps de chaque paragraphe
if DEBUTS: T = DEBUTS
else:
    T = []; t = 0.3
    for voix, _, _ in P:
        d = len(voix) / 14.5; T.append((round(t, 2), round(t + d, 2))); t += d + 0.55
FIN = round(T[-1][1] + (2.4 if DEBUTS else 2.0), 2)  # avec la voix : l'écran de fin reste un peu après « abonnez-vous »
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "ADMIN · COMPTES DÉMO")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel privé « Les comptes démo ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
