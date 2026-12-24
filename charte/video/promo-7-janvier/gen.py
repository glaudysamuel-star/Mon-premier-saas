# Fabrique video.html (vidéo publicitaire « Abonnez-vous avant le 7 janvier ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
# Voix MiniMax « Female Anchor » du 24/12/2026 (52,9 s) : pauses relevées avec silencedetect
DEBUTS = [(0.0, 3.15), (3.55, 9.08), (9.57, 16.98), (17.28, 23.03), (23.34, 27.90), (28.26, 35.25), (35.84, 47.84), (48.07, 52.7)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 # ATTENTION
 ("Attention : le 7 janvier, tout change sur Fichéo.",
  ["*Attention :* le *7 janvier,*", "tout change sur *Fichéo.*"], "date"),
 ("Jusqu'au 6 janvier, l'abonnement à l'année scolaire est à prix réduit. C'est le cadeau de Noël de Fichéo.",
  ["Jusqu’au *6 janvier,*", "l’abonnement à l’*année scolaire*", "est à *prix réduit.*", "C’est le *cadeau de Noël* de Fichéo."], "cadeau"),
 # INTÉRÊT
 ("Et ce n'est pas tout : si vous vous abonnez avant le 7 janvier, les fiches de leçon avec l'aide de l'IA sont comprises jusqu'à la fin de l'année scolaire.",
  ["Et ce n’est pas tout : abonnez-vous", "*avant le 7 janvier,*", "et les *fiches de leçon avec l’aide de l’IA*", "sont *comprises* jusqu’à la *fin de l’année.*"], "ia"),
 ("Fiches PNAPAS et APC, ASER, plans de session, présences, notes et bulletins : vous avez toutes les fonctionnalités de Fichéo.",
  ["*Fiches PNAPAS* et *APC,* *ASER,*", "plans de session, présences,", "*notes* et *bulletins :*", "*toutes les fonctionnalités* de Fichéo."], "tout"),
 # DÉSIR
 ("Vos fiches sont prêtes en quelques minutes, en A4, à votre nom, avec votre école, votre IEPP et votre DRENA.",
  ["Vos fiches sont *prêtes en quelques minutes,*", "en A4, *à votre nom,*", "avec votre *école,* votre *IEPP* et votre *DRENA.*"], "a4"),
 ("À partir du 7 janvier, le prix normal revient, et les fiches de leçon avec l'IA auront leur propre formule. Ne laissez pas passer cette chance.",
  ["À partir du *7 janvier,* le *prix normal* revient,", "et les fiches de leçon avec l’IA", "auront *leur propre formule.*", "*Ne laissez pas passer cette chance.*"], "apres"),
 # ACTION
 ("Abonnez-vous dès aujourd'hui : ouvrez Fichéo et touchez Abonnement. Une question ? Écrivez-nous sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq.",
  ["Abonnez-vous *dès aujourd’hui :*", "ouvrez Fichéo, touchez « *Abonnement* ».", "Une question ? *WhatsApp*", "au +225 05 65 10 71 55."], "action"),
 ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def cadre(l, t, w, h, d): return f'<div class="abs cadre" style="left:{l}px;top:{t}px;width:{w}px;height:{h}px;--d:{d}s"></div>'
def chip(l, t, txt, d, plein=True, taille=30): return f'<div class="abs chip {"plein " if plein else ""}pop" style="left:{l}px;top:{t}px;font-size:{taille}px;--d:{d}s">{txt}</div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def calendrier(top, d, barre=False):
    return (f'<div class="abs cal pop" style="left:290px;top:{top}px;--d:{d}s"><div class="cal-h">JANVIER</div><div class="cal-n">7</div>'
            + ('<div class="cal-x"></div>' if barre else "") + '</div>')
STYLE = """
<style>
.cal { width: 500px; height: 520px; background: #fff; border-radius: 48px; box-shadow: 0 24px 60px rgba(36,59,122,.18); overflow: hidden; text-align: center; }
.cal-h { background: var(--encre); color: #fff; font-family: PJS; font-weight: 800; font-size: 64px; letter-spacing: 6px; padding: 26px 0; }
.cal-n { font-family: PJS; font-weight: 800; font-size: 300px; line-height: 1.25; color: var(--encre); }
.cal-x { position: absolute; left: 60px; right: 60px; top: 290px; height: 18px; background: #c0392b; border-radius: 9px; transform: rotate(-12deg); animation: fadeIn .3s calc(var(--t) + var(--d) + 1.6s) both; }
.cadeau { font-size: 260px; line-height: 1; }
.badge-promo { font-family: PJS; font-weight: 800; font-size: 64px; color: #fff; background: #c0392b; border-radius: 30px; padding: 18px 40px; transform: rotate(-4deg); }
</style>"""
SCENES = {
 "date": '<div class="abs grand-q" style="top:420px;--d:0.15s">Le <span>7 janvier,</span><br>tout change</div>' + calendrier(860, 0.6)
   + chip(330, 1460, "⏳ Plus que quelques jours", 1.8, True, 36),
 "cadeau": '<div class="abs cadeau pop" style="left:410px;top:430px;--d:0.15s">🎁</div>'
   + '<div class="abs badge-promo pop" style="left:250px;top:760px;--d:0.9s">PRIX RÉDUIT</div>'
   + chip(180, 960, "Abonnement année scolaire", 1.8, False, 40) + chip(290, 1090, "Jusqu’au 6 janvier", 3.0, True, 44)
   + chip(250, 1240, "Cadeau de Noël de Fichéo 🎄", 4.4, False, 36)
   + '<div class="abs perso" style="left:430px;top:1275px;width:170px;height:323px;--d:0.5s"><svg><use href="#perso"/></svg></div>',
 "ia": tel("cap-bouton.png", 90, 660, 0.15) + cadre(114, 1066, 378, 66, 0.8)
   + '<div class="abs tap" style="left:260px;top:1054px;--d:1.2s"></div>'
   + tel("cap-deroulement.png", 90, 660, 4.0) + chip(570, 800, "Avant le 7 janvier", 0.6, True, 30)
   + chip(570, 930, "Fiches de leçon ✓", 2.2) + chip(570, 1040, "Aide par l’IA 💡", 3.2) + chip(570, 1150, "Jusqu’à fin août ✓", 5.2, False) + FICTIF,
 "tout": tel("cap-classe.png", 90, 660, 0.15)
   + chip(560, 700, "Fiches PNAPAS", 0.6, False) + chip(560, 800, "Fiches APC", 1.2, False) + chip(560, 900, "ASER", 1.8, False)
   + chip(560, 1000, "Plans de session", 2.6, False) + chip(560, 1100, "Présences", 3.2, False) + chip(560, 1200, "Notes · Bulletins", 4.0, False)
   + chip(540, 1330, "Tout est compris ✓", 5.4, True, 32) + FICTIF,
 "a4": '<div class="abs a4 in" style="left:60px;top:560px;width:960px;--d:0.1s"><img src="cap-fiche-a4.png" alt=""></div>'
   + chip(230, 470, "Prête en quelques minutes ⏱️", 0.6, taille=34) + cadre(70, 566, 940, 64, 2.6)
   + chip(320, 1700, "À votre nom ✓", 3.2, False, 34),
 "apres": calendrier(470, 0.15, True)
   + chip(250, 1060, "Prix normal à partir du 7 janvier", 1.4, False, 34)
   + chip(190, 1180, "Fiches de leçon + IA : formule à part", 3.2, False, 32)
   + chip(270, 1340, "Ne laissez pas passer ça ⚡", 5.4, True, 38),
 "action": """
  <div class="abs chip plein pop" style="left:150px;top:470px;font-size:50px;--d:0.3s">Abonnez-vous aujourd’hui</div>
  <div class="abs chip pop" style="left:200px;top:610px;font-size:38px;--d:1.4s">Fichéo → « Abonnement »</div>
  <div class="abs wa pop" style="left:130px;top:780px;--d:3.6s">
    <div class="ico"><svg width="76" height="76"><use href="#wa"/></svg></div>
    <div class="t">Une question ? <span>WhatsApp</span></div>
    <div class="num">+225 05 65 10 71 55</div>
    <small>on vous répond</small>
  </div>
  <div class="abs perso" style="left:410px;top:1200px;width:200px;height:380px;--d:1.0s"><svg><use href="#perso"/></svg></div>""",
 "fin": """
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.18s">Prix réduit jusqu’au 6 janvier</div>
    <div class="abonne pop" style="--d:2.3s">🔔 Abonnez-vous !</div>
  </div>""",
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "CADEAU DE NOËL · AVANT LE 7 JANVIER")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo publicitaire « Abonnez-vous avant le 7 janvier ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
haut = haut.replace("</head>", STYLE + "\n</head>")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
