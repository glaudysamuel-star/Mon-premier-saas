# Fabrique video.html (vidéo « Fichéo dans 9 pays d'Afrique ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../ia-essai/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md), puis python3 gen.py. FB=1 → video-facebook.html (« lien sous la vidéo »).
# Faits vérifiés dans src/worker.js (PAYS, PAYS_SIMPLES) le 30/12/2026 : 9 pays à l'inscription ; hors Côte d'Ivoire, notes, moyennes,
# rangs et bulletins avec l'en-tête du pays et le nom de l'inspection du pays ; tout Fichéo (PNAPAS, plans, IA) en Côte d'Ivoire.
import json, os
FB = os.environ.get("FB") == "1"
# Débuts et fins relevés sur la voix reçue le 30/12/2026 (aligner.py puis pauses)
DEBUTS = [(0.1, 10.2), (10.61, 18.4), (18.68, 25.77), (26.22, 31.62), (32.11, 34.84), (35.32, 41.83), (42.28, 47.24), (47.73, 55.9)]
FIXES = {0: [(0.1, 1.0), (1.86, 3.12), (3.96, 5.5), (5.5, 7.09), (7.6, 10.2)]}
if FB:  # voix-off-facebook.mp3 : la phrase « Pour faire l'essai… dans la bio » (50,52 à 55,04 s) est coupée
    DEBUTS = DEBUTS[:-1] + [(47.73, 51.38)]
    FIXES[7] = [(47.73, 50.06), (50.52, 51.38)]

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Neuf pays. Un seul outil pour l'école. D'Abidjan à Dakar, de Bamako à Niamey, Fichéo est maintenant ouvert chez vous !",
  ["*Neuf pays.*", "Un *seul outil* pour l'école.", "D'Abidjan à Dakar,", "de Bamako à Niamey,", "Fichéo est *ouvert chez vous !*"], "titre"),
 ("Côte d'Ivoire, Burkina Faso, Bénin, Gabon, Mali, Sénégal, Cameroun, Togo et Niger.",
  ["Côte d'Ivoire, Burkina Faso,", "Bénin, Gabon, Mali,", "Sénégal, Cameroun,", "Togo *et Niger.*"], "drapeaux"),
 ("À l'inscription, choisissez votre pays : Fichéo prend votre numéro et le nom de votre inspection.",
  ["À l'inscription,", "*choisissez votre pays :*", "Fichéo prend *votre numéro*", "et *le nom de votre inspection.*"], "inscription"),
 ("Saisissez les notes : les totaux, les moyennes et les rangs se calculent tout seuls.",
  ["*Saisissez les notes :*", "les totaux, les moyennes", "et les rangs", "se calculent *tout seuls.*"], "notes"),
 ("Et vos bulletins portent l'en-tête officiel de votre pays.",
  ["Et vos bulletins portent", "*l'en-tête officiel*", "*de votre pays.*"], "bulletins"),
 ("En Côte d'Ivoire, Fichéo va encore plus loin : fiches PNAPAS, plans de session et aide par l'IA.",
  ["*En Côte d'Ivoire,*", "Fichéo va *encore plus loin :*", "fiches PNAPAS, plans de session", "et *aide par l'IA.*"], "ci"),
 ("Ailleurs, les autres fiches arrivent avec les modèles de vos collègues. Construisons Fichéo ensemble !",
  ["Ailleurs, *les autres fiches arrivent*", "avec les modèles", "de vos collègues.", "*Construisons Fichéo ensemble !*"], "ensemble"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]
if FB:
    P[-1] = ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin")

# Drapeaux dessinés ici (viewBox 3 × 2), couleurs officielles
def etoile(cx, cy, r, c):
    import math
    pts = " ".join(f"{cx + r * (1 if i % 2 == 0 else .4) * math.sin(i * math.pi / 5):.3f},{cy - r * (1 if i % 2 == 0 else .4) * math.cos(i * math.pi / 5):.3f}" for i in range(10))
    return f'<polygon points="{pts}" fill="{c}"/>'
def v3(a, b, c): return f'<rect width="1" height="2" fill="{a}"/><rect x="1" width="1" height="2" fill="{b}"/><rect x="2" width="1" height="2" fill="{c}"/>'
def h3(a, b, c): return f'<rect width="3" height=".667" fill="{a}"/><rect y=".667" width="3" height=".667" fill="{b}"/><rect y="1.333" width="3" height=".667" fill="{c}"/>'
DRAPEAUX = {
 "Côte d’Ivoire": v3("#F77F00", "#FFFFFF", "#009E60"),
 "Burkina Faso": '<rect width="3" height="1" fill="#EF2B2D"/><rect y="1" width="3" height="1" fill="#009E49"/>' + etoile(1.5, 1, .33, "#FCD116"),
 "Bénin": '<rect width="3" height="2" fill="#E8112D"/><rect width="3" height="1" fill="#FCD116"/><rect width="1.2" height="2" fill="#008751"/>',
 "Gabon": h3("#009E60", "#FCD116", "#3A75C4"),
 "Mali": v3("#14B53A", "#FCD116", "#CE1126"),
 "Sénégal": v3("#00853F", "#FDEF42", "#E31B23") + etoile(1.5, 1, .3, "#00853F"),
 "Cameroun": v3("#007A5E", "#CE1126", "#FCD116") + etoile(1.5, 1, .3, "#FCD116"),
 "Togo": "".join(f'<rect y="{i * .4}" width="3" height=".4" fill="{"#006A4E" if i % 2 == 0 else "#FFCE00"}"/>' for i in range(5)) + '<rect width="1.2" height="1.2" fill="#D21034"/>' + etoile(.6, .6, .36, "#FFFFFF"),
 "Niger": h3("#E05206", "#FFFFFF", "#0DB02B") + '<circle cx="1.5" cy="1" r=".24" fill="#E05206"/>',
}
def drapeau(nom, x, y, w, d, nomme=True):
    t = f'<div class="nomdr">{nom}</div>' if nomme else ""
    return f'<div class="abs dr pop" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><svg viewBox="0 0 3 2" style="width:{w}px;height:{round(w * 2 / 3)}px">{DRAPEAUX[nom]}</svg>{t}</div>'
def grille(y0, w, pas_x, pas_y, d0, dd, nomme=True):
    out = []
    for i, nom in enumerate(DRAPEAUX):
        x = (1080 - 3 * w - 2 * (pas_x - w)) // 2 + (i % 3) * pas_x
        out.append(drapeau(nom, x, y0 + (i // 3) * pas_y, w, round(d0 + i * dd, 2), nomme))
    return "".join(out)

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def deux(a, b, d2): return tel(a, 50, 600, 0.15) + tel(b, 566, 640, d2)
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1590px;--d:0.6s">Exemple fictif</div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def carte(img, x, y, w, d, rot): return f'<div class="abs feuille in" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s;transform:rotate({rot}deg)"><img src="{img}" alt=""></div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:520px;--d:0.15s;font-size:150px"><span>9</span> pays</div>'
    + '<div class="abs grand-q" style="top:720px;--d:1.8s;font-size:72px">un seul outil<br>pour l’école</div>'
    + grille(1010, 210, 250, 175, 3.9, 0.12, False),
 "drapeaux": grille(560, 250, 300, 300, 0.3, 0.85),
 "inscription": tel("../mali/cap-pays.png", 50, 600, 0.15)
    + chip(590, 640, "🇨🇮 IEPP", 1.4, fs=36) + chip(590, 760, "🇧🇫 CEB", 1.8, fs=36) + chip(590, 880, "🇲🇱 CAP", 2.2, fs=36)
    + chip(590, 1000, "🇸🇳 IEF", 2.6, fs=36) + chip(590, 1120, "🇧🇯 Circonscription", 3.0, fs=32)
    + chip(590, 1240, "📱 +225 · +226 · +221…", 3.4, False, fs=30) + FICTIF,
 "notes": deux("../senegal/cap-notes.png", "../benin/cap-resultats.png", 2.6) + chip(250, 1490, "🧮 Moyennes et rangs ✓", 3.4, fs=40) + FICTIF,
 "bulletins": carte("cap-entete-mali.png", 110, 540, 860, 0.1, 0) + carte("cap-entete-senegal.png", 110, 800, 860, 0.9, 0)
    + carte("cap-entete-benin.png", 110, 1060, 860, 1.7, 0) + carte("cap-entete-burkina.png", 110, 1320, 860, 2.5, 0)
    + FICTIF.replace("top:1590px", "top:1745px"),
 "ci": tel("../ia-essai/cap-plan-lundi.png", 50, 600, 0.15) + drapeau("Côte d’Ivoire", 600, 610, 330, 0.3, False)
    + chip(580, 900, "📄 Fiches PNAPAS", 1.6, fs=34) + chip(580, 1020, "🗓 Plans de session", 2.2, fs=34)
    + chip(580, 1140, "📊 Bulletins", 2.8, fs=34) + chip(580, 1260, "💡 Aide par l’IA", 3.4, fs=34) + FICTIF,
 "ensemble": grille(560, 200, 240, 160, 0.1, 0.06, False)
    + '<div class="abs grand-q" style="top:1100px;--d:1.4s;font-size:80px">Construisons<br><span>ensemble</span> 🤝</div>' + PERSO(450, 1360, 150, 0.8),
 "fin": f'''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>{"lien sous la vidéo" if FB else "lien dans la bio"}</b></div>
    <div class="abonne pop" style="--d:{"3.4" if FB else "7.5"}s">🔔 Abonnez-vous !</div>
  </div>''',
}

# Temps de chaque paragraphe
if DEBUTS: T = DEBUTS
else:
    T = []; t = 0.3
    for voix, _, _ in P:
        d = len(voix) / 14.5; T.append((round(t, 2), round(t + d, 2))); t += d + 0.55
FIN = round(T[-1][1] + (1.6 if DEBUTS else 0.6), 2)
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
haut = haut.replace("</style>", """.feuille { background: #fff; padding: 14px; border-radius: 18px; box-shadow: 0 24px 50px rgba(22,27,51,.22); }
.feuille img { display: block; width: 100%; }
.fictif { font-size: 26px; }
.dr { text-align: center; }
.dr svg { display: block; border-radius: 12px; box-shadow: 0 12px 28px rgba(22,27,51,.20); }
.nomdr { margin-top: 14px; font-family: PJS; font-weight: 800; font-size: 34px; color: var(--encre); white-space: nowrap; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHÉO · 9 PAYS D’AFRIQUE")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Fichéo dans 9 pays d'Afrique ». FABRIQUÉE par gen.py : ne pas modifier à la main.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok", "video-facebook.html" if FB else "video.html", FIN, "s ; scènes :", bornes[:-1])
