# Fabrique video.html (vidéo « Les enseignants parlent de Fichéo ») à partir de AVIS ci-dessous.
# AVIS : avis RÉELS publiés sur la page d'accueil (GET /api/avis/publics, relevés le 19/12/2026) : publiés avec l'accord de leur auteur
# ET de l'administrateur. Textes recopiés MOT POUR MOT (fautes comprises) ; « … » marque seulement une coupe en fin d'avis.
# Retiré : l'avis du propriétaire de Fichéo (« samuel G. ») : ce n'est pas un témoignage d'utilisateur.
# Utilisation : python3 gen.py → video.html, puis sons.py, rendu.js, mixer (voir LISEZMOI.md).
import html, json
AVIS = [
  ("Très bonne application je la recommande", "Alex G.", "Enseignant, IEPP DIVO 3"),
  ("Meilleure outil de travail pour l'enseignant", "N'DOLI S.", "Directeur d'école, IEPP Divo3"),
  ("C'est une excellente appli. Elle est salutaire et recommandée. …", "BAMBA H.", "Enseignant, IEPP KOUASSI-DATEKRO"),
  ("J'adore😍😍😍😍😍", "Marc A.", "Directeur d'école, IEPP Divo-3"),
  ("Rien à signaler cette application est complète", "KOUASSI G.", "Directeur d'école, IEPP Divo 3"),
  ("La rapidité.\nIl faut une amélioration continue", "IBRAHIM D.", "Enseignant, IEPP BOUANDOUGOU"),
  ("Bonne aplication", "Koffi", "Conseiller pédagogique, IEPP Divo-3"),
]
INTRO = 4.6
t = INTRO; scenes = []
for i, (txt, nom, lieu) in enumerate(AVIS):
    d = round(3.6 + len(txt) / 28, 2)
    scenes.append((t, t + d, txt, nom, lieu, i)); t = round(t + d, 2)
T_BILAN = t; T_OU = round(t + 4.2, 2); T_CTA = round(T_OU + 5.6, 2); T_FIN = round(T_CTA + 6.5, 2); FIN = round(T_FIN + 5.5, 2)

def mots(txt, d0, dur):
    out = []; ws = txt.replace("\n", " \n ").split(" "); n = len([w for w in ws if w and w != "\n"]); k = 0
    for w in ws:
        if not w: continue
        if w == "\n": out.append("<br>"); continue
        out.append(f'<span class="mot" style="--d:{d0 + dur * k / max(1, n):.2f}s">{html.escape(w)}</span>'); k += 1
    return " ".join(out)

blocs = []
for (a, b, txt, nom, lieu, i) in scenes:
    ini = nom[0]
    etoiles = "".join(f'<span class="etoile" style="--d:{0.35 + 0.12 * j:.2f}s">★</span>' for j in range(5))
    lecture = min(2.2, 0.5 + len(txt) / 40)
    blocs.append(f'''<!-- Avis {i + 1} : {html.escape(nom)} -->
<div class="scene" style="--t:{a}s;--f:{b}s">
  <div class="abs carte-avis {'gg' if i % 2 == 0 else 'gd'}" style="--d:0.05s">
    <div class="guill">“</div>
    <div class="etoiles">{etoiles}</div>
    <div class="texte">{mots(txt, 1.0, lecture)}</div>
    <div class="auteur in" style="--d:{1.0 + lecture + 0.2:.2f}s"><b class="ini">{html.escape(ini)}</b><div><b>{html.escape(nom)}</b><span>{html.escape(lieu)}</span></div></div>
  </div>
  <div class="abs compte in" style="--d:0.3s">{i + 1} / {len(AVIS)}</div>
</div>''')

page = open("modele.html", encoding="utf-8").read()
page = page.replace("<!--AVIS-->", "\n\n".join(blocs))
for k, v in {"T_INTRO_F": INTRO, "T_BILAN": T_BILAN, "T_OU": T_OU, "T_CTA": T_CTA, "T_FIN": T_FIN, "FIN": FIN, "N_AVIS": len(AVIS)}.items():
    page = page.replace("{{" + k + "}}", str(v))
open("video.html", "w", encoding="utf-8").write(page)
print("ok video.html", "durée", FIN, "s")
