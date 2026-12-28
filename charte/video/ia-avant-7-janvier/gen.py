# Fabrique video.html (vidéo courte « L'IA toute l'année : abonnez-vous avant le 7 janvier ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../promo-fiches-ia/. Avec la voix : DEBUTS = début et fin de chaque paragraphe (../aligner.py puis silencedetect), puis python3 gen.py.
import json
# Voix reçue le 28/12/2026 (37,4 s) : aligner.py + silencedetect (-35 dB, 0,2 s)
DEBUTS = [(0.0, 3.71), (4.13, 8.86), (9.37, 13.77), (14.18, 22.43), (22.96, 31.79), (32.28, 37.09)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants, attention : il ne reste que quelques jours.",
  ["Enseignants, *attention* :", "il ne reste que *quelques jours.*"], "limite"),
 ("Aujourd'hui, l'aide de l'IA pour vos fiches de leçon est comprise dans l'abonnement à l'année.",
  ["*Aujourd'hui,* l'aide de l'*IA*", "pour vos fiches de leçon", "est *comprise* dans l'abonnement à l'année."], "ia"),
 ("À partir du 7 janvier, elle passe en abonnement au mois. Il faudra payer chaque mois.",
  ["*À partir du 7 janvier,*", "elle passe en *abonnement au mois.*", "Il faudra *payer chaque mois.*"], "compare"),
 ("Abonnez-vous avant le 7 janvier : vous gardez l'aide de l'IA pour toute l'année scolaire, jusqu'au 31 août, sans rien payer de plus.",
  ["Abonnez-vous *avant le 7 janvier* :", "vous gardez l'aide de l'IA", "pour *toute l'année scolaire,*", "*jusqu'au 31 août,*", "*sans rien payer de plus.*"], "gagne"),
 ("Ouvrez Fichéo et touchez Abonnement. Une question ? Écrivez-nous sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq.",
  ["Ouvrez Fichéo", "et touchez *Abonnement.*", "Une question ?", "Écrivez-nous sur *WhatsApp*", "au *+225 05 65 10 71 55.*"], "action"),
 ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin"),
]

def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "limite": '''
  <div class="abs grand-q" style="top:440px;--d:0.2s">Plus que<br><span>quelques jours</span></div>
  <div class="abs compteur pop" style="left:190px;top:720px;--d:0.9s">7 JANV.<small>tout change pour l’IA</small></div>''' + PERSO(400, 1130, 260, 0.6),
 "ia": tel("cap-ia.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:150px;top:785px;width:320px;height:70px;--d:0.6s"></div>
  <div class="abs tap" style="left:290px;top:790px;--d:1.0s"></div>''' + chip(560, 860, "Aide par l’IA ✓", 1.2) + chip(560, 1010, "Aujourd’hui :", 2.4, False) + chip(560, 1130, "comprise dans l’année", 3.0, fs=28) + FICTIF,
 "compare": chip(140, 470, "Tout change le 7 janvier", 0.2, fs=50) + '''
  <div class="abs carte-cmp pop ok" style="left:90px;top:660px;--d:0.5s"><b>Aujourd’hui</b><span>Aide par l’IA ✓</span><span>Fiches de leçon ✓</span><em>Comprise dans l’année</em></div>
  <div class="abs carte-cmp pop ko" style="left:560px;top:660px;--d:1.2s"><b>Dès le 7 janvier</b><span>Aide par l’IA</span><span>Fiches de leçon</span><em>À payer chaque mois</em></div>''' + PERSO(420, 1200, 230, 0.8),
 "gagne": chip(150, 500, "Abonné avant le 7 janvier ?", 0.3, fs=50) + '''
  <div class="abs chip pop" style="left:170px;top:660px;font-size:44px;--d:1.8s">L’IA toute l’année ✓</div>
  <div class="abs chip plein pop" style="left:250px;top:790px;font-size:44px;--d:3.6s">Jusqu’au 31 août</div>
  <div class="abs rond pop" style="left:280px;top:940px;--d:5.6s"><div><b>0</b><span>de plus à payer</span></div></div>''' + PERSO(800, 1180, 200, 0.8),
 "action": chip(150, 470, "Ouvrez Fichéo → Abonnement", 0.3, fs=46) + '''
  <div class="abs wa pop" style="left:130px;top:640px;--d:2.4s">
    <div class="ico"><svg width="76" height="76"><use href="#wa"/></svg></div>
    <div class="t">Une <span>question ?</span></div>
    <div class="num">+225 05 65 10 71 55</div>
    <small>écrivez-nous sur WhatsApp</small>
  </div>''' + PERSO(390, 1090, 260, 1.0),
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.18s">Avant le 7 janvier</div>
    <div class="abonne pop" style="--d:2.3s">🔔 Abonnez-vous !</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "OFFRE · JUSQU’AU 6 JANVIER 2027")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Promo « L’IA toute l’année : abonnez-vous avant le 7 janvier ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
