# Fabrique video.html (vidéo « Inscription au Bénin ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../benin/. Tutoriel PRIVÉ (pas pour les réseaux) : ni slogan ni « Abonnez-vous ». DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix à recevoir : en attendant, temps estimés d'après la longueur des textes
DEBUTS = []
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Tutoriel : publier une vidéo sur la Page Facebook de Fichéo, depuis l'admin.",
  ["*Tutoriel :* publier une vidéo", "sur la *Page Facebook* de Fichéo,", "depuis *l'admin.*"], "titre"),
 ("Dans l'admin, ouvrez l'onglet « Facebook ».",
  ["Dans l'admin, ouvrez", "l'onglet *« Facebook ».*"], "onglet"),
 ("La première fois, collez l'identifiant de la Page et son jeton d'accès, puis touchez « Enregistrer ». Le jeton est vérifié, chiffré, et n'est jamais réaffiché.",
  ["La *première fois,* collez", "l'*identifiant de la Page*", "et son *jeton d'accès,*", "puis touchez *« Enregistrer ».*", "Le jeton est *vérifié,* *chiffré,*", "et n'est *jamais réaffiché.*"], "relier"),
 ("Attention : n'envoyez jamais ce jeton à personne, ni en message, ni en capture d'écran.",
  ["*Attention :*", "n'envoyez *jamais* ce jeton à personne,", "ni en *message,*", "ni en *capture d'écran.*"], "attention"),
 ("Ensuite, touchez « Choisir la vidéo », puis écrivez le titre et la description avec les hashtags.",
  ["Ensuite, touchez *« Choisir la vidéo »,*", "puis écrivez le *titre*", "et la *description* avec les *hashtags.*"], "video"),
 ("Choisissez « Tout de suite », ou une date et une heure pour la programmer.",
  ["Choisissez *« Tout de suite »,*", "ou une *date* et une *heure*", "pour la *programmer.*"], "quand"),
 ("Touchez « Envoyer sur Facebook », et ne fermez pas la page pendant l'envoi.",
  ["Touchez *« Envoyer sur Facebook »,*", "et *ne fermez pas* la page", "pendant l'envoi."], "envoyer"),
 ("La liste montre l'état de chaque vidéo. Touchez « Actualiser » pour savoir si elle est publiée.",
  ["La liste montre *l'état* de chaque vidéo.", "Touchez *« Actualiser »*", "pour savoir si elle est *publiée.*"], "liste"),
 ("Facebook accepte jusqu'à trente vidéos par jour. Bonne publication !",
  ["Facebook accepte jusqu'à", "*30 vidéos par jour.*", "*Bonne publication !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "titre": '''
  <div class="abs grand-q" style="top:440px;--d:0.2s">Publier sur<br><span>Facebook</span></div>''' + chip(250, 820, "Depuis l’admin", 1.2, fs=46) + PERSO(400, 1000, 260, 0.6),
 "onglet": tel("cap-onglet.png", 90, 660, 0.15) + chip(560, 700, "Onglet « Facebook »", 0.6, fs=28) + FICTIF,
 "relier": tel("cap-relier.png", 90, 660, 0.15) + chip(560, 820, "Identifiant", 1.2) + chip(560, 960, "Jeton d’accès", 2.6) + chip(560, 1100, "Enregistrer", 4.6) + chip(560, 1240, "Chiffré 🔒", 6.6) + FICTIF,
 "attention": chip(300, 460, "⚠️ Attention", 0.2, fs=56) + '''
  <div class="abs pop" style="left:110px;top:640px;width:860px;--d:0.8s;background:#fff;border:6px solid var(--rouge);border-radius:36px;padding:44px 40px;text-align:center;font:800 50px/1.3 PJS;color:var(--encre)">Le jeton ne s’envoie<br><span style="color:var(--rouge)">à personne</span></div>''' + chip(140, 1040, "❌ Pas de message", 1.8, False, fs=36) + chip(560, 1040, "❌ Pas de capture", 3.0, False, fs=36) + PERSO(400, 1180, 230, 0.6),
 "video": tel("cap-video.png", 90, 660, 0.15) + chip(560, 760, "Choisir la vidéo", 0.6, fs=28) + chip(560, 900, "Titre", 2.2) + chip(560, 1040, "Description #", 3.4) + FICTIF,
 "quand": tel("cap-quand.png", 90, 660, 0.15) + chip(560, 820, "Tout de suite", 0.6) + chip(560, 960, "Ou programmée 📅", 2.0, fs=28) + FICTIF,
 "envoyer": tel("cap-envoyer.png", 90, 660, 0.15) + chip(560, 820, "Envoyer", 0.5) + chip(560, 960, "Ne fermez pas la page", 2.4, False, fs=24) + FICTIF,
 "liste": tel("cap-liste.png", 90, 660, 0.15) + chip(560, 820, "État de la vidéo", 0.5, fs=28) + chip(560, 960, "Actualiser", 2.6) + chip(560, 1100, "Publiée ✓", 4.0) + FICTIF,
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">30 vidéos<br>par jour</div>
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Tutoriel de l’admin<br><b>Bonne publication !</b></div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "ADMIN · FACEBOOK")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel privé « Publier sur Facebook depuis l'admin ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
