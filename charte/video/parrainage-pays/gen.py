# Fabrique video.html (vidéo « Parrainage dans les 8 pays et ambassadeurs ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../ia-remplit-tout/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md), puis python3 gen.py.
import json, os
FB = os.environ.get("FB") == "1"  # FB=1 python3 gen.py → video-facebook.html (sans « lien dans la bio »)
# Débuts et fins relevés sur la voix reçue le 30/12/2026 (aligner.py puis pauses)
DEBUTS = [(0.0, 7.93), (8.43, 16.07), (16.47, 22.0), (22.51, 26.82), (27.24, 34.44), (34.97, 40.88), (41.42, 50.27)]
FIXES = {}
if FB:  # voix de Facebook (voix-off-facebook.mp3) : « Pour faire l'essai… dans la bio » coupé (44,4 à 49,55 s)
    DEBUTS = DEBUTS[:-1] + [(41.42, 45.12)]
    FIXES = {6: [(41.42, 44.17), (44.61, 45.12)]}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du Sénégal, du Mali, du Burkina Faso, du Bénin, du Cameroun, du Togo, du Niger et du Gabon : invitez vos collègues sur Fichéo !",
  ["Enseignants du *Sénégal,* du *Mali,*", "du *Burkina Faso,* du *Bénin,*", "du *Cameroun,* du *Togo,*", "du *Niger* et du *Gabon :*", "*invitez vos collègues* sur Fichéo !"], "titre"),
 ("Dans Mon compte, touchez « Inviter des collègues ». Votre lien personnel et le message sont prêts : partagez-les sur WhatsApp.",
  ["Dans *Mon compte,* touchez", "« *Inviter des collègues* ».", "*Votre lien personnel* et le message", "sont prêts : *partagez-les sur WhatsApp.*"], "inviter"),
 ("Votre collègue a un essai gratuit plus long. Et quand il s'abonne, vous gagnez des mois gratuits.",
  ["Votre collègue a", "*un essai gratuit plus long.*", "Et quand il s'abonne,", "vous gagnez *des mois gratuits.*"], "gains"),
 ("Grande nouvelle : Fichéo recherche un ambassadeur dans chacun de vos pays !",
  ["*Grande nouvelle :*", "Fichéo recherche *un ambassadeur*", "dans *chacun de vos pays !*"], "ambassadeur"),
 ("Jusqu'au 2 janvier à minuit, l'enseignant qui aura le plus de parrainages dans son pays sera choisi comme ambassadeur.",
  ["*Jusqu'au 2 janvier à minuit,*", "l'enseignant qui aura", "*le plus de parrainages* dans son pays", "sera choisi *comme ambassadeur.*"], "concours"),
 ("L'ambassadeur est rémunéré sur chaque compte abonné avec son lien, pendant vingt-quatre mois. Il faut être abonné à l'année.",
  ["L'ambassadeur est *rémunéré*", "sur *chaque compte abonné* avec son lien,", "*pendant 24 mois.*", "Il faut être *abonné à l'année.*"], "remuneration"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]
if FB:
    P[-1] = ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin")

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def deux(a, b, d2): return tel(a, 50, 600, 0.15) + tel(b, 566, 640, d2)  # deux téléphones : avant, puis après l'aide de l'IA
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1590px;--d:0.6s">Exemple fictif · chiffres écrits pour la vidéo</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def feuille(img, x, y, w, d): return f'<div class="abs feuille in" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><img src="{img}" alt=""></div>'
PAYS = [('🇸🇳', 'Sénégal'), ('🇲🇱', 'Mali'), ('🇧🇫', 'Burkina Faso'), ('🇧🇯', 'Bénin'), ('🇨🇲', 'Cameroun'), ('🇹🇬', 'Togo'), ('🇳🇪', 'Niger'), ('🇬🇦', 'Gabon')]
def drapeaux(y, d0, pas=0.45, fs=36): return "".join(chip(120 + (i % 2) * 440, y + (i // 2) * 120, f"{e} {n}", d0 + i * pas, i % 3 == 0, fs=fs) for i, (e, n) in enumerate(PAYS))
SCENES = {
 "titre": '<div class="abs grand-q" style="top:470px;--d:0.2s">Invitez vos<br><span>collègues</span></div>' + drapeaux(780, 0.8, 0.5) + PERSO(440, 1300, 170, 0.6),
 "inviter": deux("cap-compte.png", "cap-inviter.png", 3.4) + chip(220, 1490, "🔗 Lien + message prêts", 4.0, fs=40),
 "gains": tel("cap-invitee.png", 50, 600, 0.15) + feuille("cap-carte-plein.png", 560, 700, 470, 2.9).replace("--d:", "height:auto;--d:")
    + chip(80, 1490, "🎁 Collègue : essai plus long", 0.9, fs=34) + chip(560, 1490, "Vous : mois gratuits ✓", 3.4, fs=34) + FICTIF,
 "ambassadeur": '<div class="abs grand-q" style="top:470px;--d:0.15s">Fichéo recherche<br><span>un ambassadeur</span></div>' + chip(260, 760, "dans chacun de vos pays", 1.4, False, fs=40) + drapeaux(900, 1.9, 0.3, 34),
 "concours": '<div class="abs grand-q" style="top:500px;--d:0.15s">Jusqu’au 2 janvier<br><span>à minuit</span></div>'
    + chip(110, 880, "🏆 Le plus de parrainages dans son pays", 3.0, fs=38) + chip(300, 1030, "= l’ambassadeur ✓", 5.3, fs=44) + PERSO(450, 1190, 180, 0.6),
 "remuneration": '<div class="abs grand-q" style="top:480px;--d:0.15s">Ambassadeur<br><span>rémunéré</span></div>'
    + chip(110, 830, "💰 Sur chaque abonné avec son lien", 1.2, fs=40) + chip(110, 980, "📅 Pendant 24 mois", 3.5, fs=40)
    + chip(110, 1130, "Condition : être abonné à l’année", 4.9, False, fs=36) + PERSO(450, 1260, 170, 0.6),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>''' + ("lien sous la vidéo" if FB else "lien dans la bio") + '''</b></div>
    <div class="abonne pop" style="--d:''' + ("3.5" if FB else "8.6") + '''s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHÉO · PARRAINAGE ET AMBASSADEURS")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Parrainage dans les 8 pays et ambassadeurs ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
