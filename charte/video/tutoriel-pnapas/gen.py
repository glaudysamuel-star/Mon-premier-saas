# Fabrique video.html (tutoriel « Les fiches pratiques PNAPAS ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
# Voix reçue le 23/12/2026 (MiniMax « Female Anchor », 92,9 s) : débuts et fins relevés avec silencedetect (-35 dB, 0,2 s)
DEBUTS = [(0.05, 5.99), (6.44, 12.20), (12.69, 14.69), (15.09, 24.71), (25.32, 31.28), (31.86, 38.30), (39.07, 45.97),
          (46.42, 50.43), (51.23, 56.34), (56.82, 63.22), (63.67, 73.31), (73.77, 88.13), (88.62, 92.89)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Les fiches pratiques PNAPAS dans Fichéo : du CP1 au CE2, en français et en mathématiques.",
  ["Les *fiches pratiques PNAPAS* dans Fichéo :", "du *CP1 au CE2,*", "en *français* et en *mathématiques.*"], "intro"),
 ("Dans Ma classe, ouvrez Fiches pratiques PNAPAS. Les autres disciplines ont leurs fiches de leçon APC.",
  ["Dans *Ma classe,* ouvrez", "« *Fiches pratiques PNAPAS* ».", "Les autres disciplines ont", "leurs *fiches de leçon APC.*"], "classe"),
 ("Touchez Nouvelle fiche pratique PNAPAS.",
  ["Touchez « *Nouvelle fiche pratique PNAPAS* »."], "nouvelle"),
 ("Choisissez la discipline. Pour l'exploitation de texte, une fenêtre s'ouvre : vocabulaire ou orthographe, grammaire ou conjugaison.",
  ["Choisissez la *discipline.*", "Pour l'*exploitation de texte,* une fenêtre s'ouvre :", "*vocabulaire* ou *orthographe,*", "*grammaire* ou *conjugaison.*"], "volet"),
 ("Écrivez le thème. Fichéo remplit la date, la semaine et le niveau.",
  ["Écrivez le *thème.*", "Fichéo remplit la *date,* la *semaine* et le *niveau.*"], "entete"),
 ("Il retrouve aussi la séquence de la semaine dans le guide, seulement la partie choisie : ici, le pluriel des noms en al.",
  ["Il retrouve aussi *la séquence de la semaine*", "dans le guide, seulement *la partie choisie* :", "ici, *le pluriel des noms en « al ».*"], "sequence"),
 ("Ajoutez le support et le numéro de la fiche. Le matériel, les documents et la durée sont déjà notés.",
  ["Ajoutez le *support* et le *numéro de la fiche.*", "Le matériel, les documents et la durée", "sont *déjà notés.*"], "champs"),
 ("Vous êtes abonné ? Touchez Remplir avec l'aide de l'IA.",
  ["Vous êtes *abonné ?*", "Touchez « *Remplir avec l'aide de l'IA* »."], "bouton"),
 ("L'IA propose les contenus, la mise en situation et le déroulement : je fais, nous faisons, tu fais.",
  ["L'IA propose les *contenus,*", "la *mise en situation* et le *déroulement* :", "*je fais, nous faisons, tu fais.*"], "contenu"),
 ("Touchez Fiche à imprimer : votre fiche est prête, en A4. Imprimez-la, ou enregistrez-la en PDF.",
  ["Touchez « *Fiche à imprimer* » :", "votre fiche est *prête,* en A4.", "Imprimez-la, ou enregistrez-la en *PDF.*"], "fiche"),
 ("En haut de la fiche : votre DRENA, votre IEPP, votre école et votre nom. Relisez et corrigez : vous restez l'auteur de votre fiche.",
  ["En haut de la fiche : votre *DRENA,*", "votre *IEPP,* votre *école* et *votre nom.*", "*Relisez et corrigez* :", "vous restez l'auteur de votre fiche."], "a4"),
 ("Essayez Fichéo gratuitement pendant 14 jours. Écrivez « FICHÉO » sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq : on vous envoie le lien.",
  ["Essayez Fichéo *gratuitement* pendant 14 jours.", "Écrivez « *FICHÉO* » sur WhatsApp", "au +225 05 65 10 71 55 :", "on vous envoie le lien."], "action"),
 ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin"),
]

def badge(n, txt): return f'<div class="abs badge" style="--d:0.05s"><b>{n}</b>{txt}</div>'
def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
def cadre(l, t, w, h, d): return f'<div class="abs cadre" style="left:{l}px;top:{t}px;width:{w}px;height:{h}px;--d:{d}s"></div>'
def chip(l, t, txt, d, plein=True, taille=30): return f'<div class="abs chip {"plein " if plein else ""}pop" style="left:{l}px;top:{t}px;font-size:{taille}px;--d:{d}s">{txt}</div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
SCENES = {
 "intro": """
  <div class="abs grand-q" style="top:560px;--d:0.2s">Les fiches<br>pratiques<br><span>PNAPAS</span></div>
  <div class="abs perso" style="left:390px;top:1040px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:220px;top:1150px;--d:1.2s">📗</div>
  <div class="abs coeur" style="left:740px;top:1110px;--d:1.6s">🔢</div>
  <div class="abs coeur" style="left:750px;top:1360px;--d:2.0s">🖨️</div>""",
 "classe": badge(1, "Ouvrir") + tel("cap-classe.png", 90, 660, 0.15) + cadre(110, 1051, 400, 214, 1.0)
   + '<div class="abs tap" style="left:420px;top:1110px;--d:1.6s"></div>'
   + chip(570, 880, "CP1 → CE2", 2.4, taille=40) + chip(570, 1000, "Français · Maths", 3.2, False) + FICTIF,
 "nouvelle": badge(2, "Nouvelle fiche") + tel("cap-liste-vide.png", 90, 660, 0.15) + cadre(110, 1183, 382, 68, 0.6)
   + '<div class="abs tap" style="left:250px;top:1172px;--d:1.0s"></div>' + FICTIF,
 "volet": badge(3, "La discipline") + tel("cap-volet.png", 90, 660, 0.15) + cadre(119, 1371, 382, 66, 2.6) + cadre(119, 1438, 382, 66, 4.0)
   + '<div class="abs tap" style="left:270px;top:1426px;--d:4.6s"></div>'
   + chip(560, 800, "Exploitation de texte 1", 0.6, taille=28) + chip(560, 920, "Vocabulaire · Orthographe", 2.0, False, 26)
   + chip(560, 1040, "Texte 2 : Grammaire · Conjugaison", 5.4, False, 22) + FICTIF,
 "entete": badge(4, "L’en-tête") + tel("cap-entete.png", 90, 660, 0.15) + cadre(114, 822, 378, 68, 0.6)
   + cadre(114, 1154, 378, 68, 2.0) + cadre(114, 1266, 378, 68, 2.4) + cadre(114, 1376, 378, 68, 2.8)
   + chip(560, 820, "Thème", 0.9) + chip(560, 1270, "Date · semaine · niveau ✓", 3.2, False, 26) + FICTIF,
 "sequence": badge(4, "La séquence") + tel("cap-sequence.png", 90, 660, 0.15) + cadre(114, 897, 378, 92, 0.8)
   + chip(560, 860, "Semaine 13 du guide ✓", 1.4, taille=28) + chip(560, 980, "Partie : orthographe", 3.4, False, 28) + FICTIF,
 "champs": badge(5, "Support et N°") + tel("cap-champs.png", 90, 660, 0.15) + cadre(114, 828, 378, 68, 0.6) + cadre(114, 1303, 378, 68, 1.6)
   + chip(560, 940, "Matériel ✓", 3.2) + chip(560, 1060, "Documents ✓", 3.6) + chip(560, 1180, "Durée ✓", 4.0) + FICTIF,
 "bouton": badge(6, "L’aide par l’IA") + tel("cap-bouton.png", 90, 660, 0.15) + cadre(114, 1066, 378, 66, 0.8)
   + '<div class="abs tap" style="left:260px;top:1054px;--d:1.4s"></div>' + chip(560, 880, "Abonnés 💡", 0.4) + chip(560, 1000, "5 par jour", 1.2, False) + FICTIF,
 "contenu": badge(6, "Proposé par l’IA") + tel("cap-contenus.png", 90, 660, 0.15) + tel("cap-situation.png", 90, 660, 1.6) + tel("cap-deroulement.png", 90, 660, 3.4)
   + chip(580, 760, "Contenus", 0.6, taille=32) + chip(580, 900, "Mise en situation", 1.8, taille=30) + chip(580, 1040, "Déroulement", 3.6, taille=32)
   + chip(580, 1180, "Je fais · Nous faisons · Tu fais", 4.6, False, 22) + FICTIF,
 "fiche": badge(7, "Imprimer") + tel("cap-fiche-tel.png", 90, 660, 0.15) + cadre(110, 899, 376, 68, 0.6)
   + '<div class="abs a4 pop" style="left:240px;top:700px;width:800px;--d:2.6s"><img src="cap-fiche-a4.png" alt=""></div>'
   + chip(780, 1680, "PDF ✓", 4.6) + FICTIF,
 "a4": '<div class="abs a4 in" style="left:60px;top:560px;width:960px;--d:0.1s"><img src="cap-fiche-a4.png" alt=""></div>'
   + cadre(70, 566, 940, 64, 0.8) + chip(260, 470, "Fiche personnalisée ✓", 1.2, taille=34)
   + chip(300, 1700, "Relisez · corrigez ✏️", 5.0, False, 32),
 "action": """
  <div class="abs chip plein pop" style="left:200px;top:470px;font-size:52px;--d:0.3s">14 jours gratuits</div>
  <div class="abs wa pop" style="left:130px;top:640px;--d:3.0s">
    <div class="ico"><svg width="76" height="76"><use href="#wa"/></svg></div>
    <div class="t">Écrivez <span>FICHÉO</span> sur WhatsApp</div>
    <div class="num">+225 05 65 10 71 55</div>
    <small>pour recevoir le lien</small>
  </div>
  <div class="abs perso" style="left:390px;top:1090px;width:260px;height:494px;--d:1.0s"><svg><use href="#perso"/></svg></div>""",
 "fin": """
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.18s">Essai gratuit · « FICHÉO » sur WhatsApp</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · FICHES PNAPAS")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Les fiches pratiques PNAPAS ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
