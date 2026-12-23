# Fabrique video.html (vidéo de vente AIDA « Fiches pratiques PNAPAS ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
DEBUTS = []  # à remplir quand la voix off sera reçue
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 # ATTENTION
 ("Encore une soirée à écrire votre fiche PNAPAS à la main ?",
  ["Encore une *soirée* à écrire", "votre *fiche PNAPAS* à la main ?"], "nuit"),
 ("Le thème, la séquence, les contenus, la mise en situation, le déroulement… Et demain, il faut recommencer.",
  ["Le *thème,* la *séquence,* les *contenus,*", "la *mise en situation,* le *déroulement…*", "Et demain, il faut *recommencer.*"], "charge"),
 # INTÉRÊT
 ("Avec Fichéo, votre fiche pratique PNAPAS se prépare sur votre téléphone, du CP1 au CE2, en français et en mathématiques.",
  ["Avec *Fichéo,* votre fiche pratique PNAPAS", "se prépare *sur votre téléphone,*", "du *CP1 au CE2,*", "en *français* et en *mathématiques.*"], "classe"),
 ("Fichéo retrouve la séquence de la semaine dans le guide. En exploitation de texte, choisissez vocabulaire, orthographe, grammaire ou conjugaison.",
  ["Fichéo retrouve *la séquence de la semaine*", "dans le *guide.*", "En exploitation de texte, choisissez", "*vocabulaire, orthographe, grammaire* ou *conjugaison.*"], "guide"),
 ("Touchez Remplir avec l'aide de l'IA : contenus, mise en situation et déroulement. Je fais, nous faisons, tu fais.",
  ["Touchez « *Remplir avec l'aide de l'IA* » :", "*contenus, mise en situation* et *déroulement.*", "*Je fais, nous faisons, tu fais.*"], "ia"),
 # DÉSIR
 ("En quelques minutes, votre fiche est prête, en A4, à votre nom, avec votre école, votre IEPP et votre DRENA.",
  ["En *quelques minutes,* votre fiche est *prête,*", "en A4, *à votre nom,*", "avec votre *école,* votre *IEPP* et votre *DRENA.*"], "a4"),
 ("Plus de nuits blanches. Vous relisez, vous imprimez, et vous gardez du temps pour votre classe et pour votre famille.",
  ["Plus de *nuits blanches.*", "Vous *relisez,* vous *imprimez,*", "et vous gardez *du temps*", "pour votre classe et pour votre *famille.*"], "serein"),
 # ACTION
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
 "nuit": """
  <div class="abs grand-q" style="top:560px;--d:0.2s">Encore<br>une <span>soirée</span><br>à écrire ?</div>
  <div class="abs perso" style="left:390px;top:1040px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:220px;top:1120px;--d:1.0s">🌙</div>
  <div class="abs coeur" style="left:740px;top:1150px;--d:1.4s">✍️</div>
  <div class="abs coeur" style="left:230px;top:1380px;--d:1.8s">📄</div>
  <div class="abs coeur" style="left:760px;top:1400px;--d:2.2s">😩</div>""",
 "charge": chip(140, 600, "Thème", 0.3, False, 40) + chip(520, 690, "Séquence", 1.0, False, 40) + chip(160, 800, "Contenus", 1.8, False, 40)
   + chip(420, 910, "Mise en situation", 2.6, False, 40) + chip(200, 1020, "Déroulement", 3.6, False, 40)
   + chip(300, 1180, "Et demain… on recommence 😓", 5.0, True, 36)
   + '<div class="abs perso" style="left:410px;top:1250px;width:200px;height:380px;--d:0.4s"><svg><use href="#perso"/></svg></div>',
 "classe": tel("cap-classe.png", 90, 660, 0.15) + cadre(110, 1051, 400, 214, 1.2)
   + chip(570, 860, "Sur le téléphone 📱", 0.6, taille=30) + chip(570, 990, "CP1 → CE2", 2.6, taille=40) + chip(570, 1120, "Français · Maths", 4.0, False) + FICTIF,
 "guide": tel("cap-sequence.png", 90, 660, 0.15) + cadre(114, 897, 378, 92, 0.8) + chip(560, 860, "Séquence du guide ✓", 1.2, taille=28)
   + tel("cap-volet.png", 90, 660, 4.2) + cadre(119, 1371, 382, 66, 5.4) + cadre(119, 1438, 382, 66, 6.0)
   + chip(560, 1000, "Vocabulaire · Orthographe", 5.2, False, 26) + chip(560, 1110, "Grammaire · Conjugaison", 6.4, False, 26) + FICTIF,
 "ia": tel("cap-bouton.png", 90, 660, 0.15) + cadre(114, 1066, 378, 66, 0.6)
   + '<div class="abs tap" style="left:260px;top:1054px;--d:1.0s"></div>'
   + tel("cap-deroulement.png", 90, 660, 2.6) + chip(570, 800, "Aide par l’IA 💡", 0.4, taille=32)
   + chip(570, 940, "Contenus ✓", 3.0) + chip(570, 1050, "Mise en situation ✓", 3.6) + chip(570, 1160, "Déroulement ✓", 4.2)
   + chip(560, 1290, "Je fais · Nous faisons · Tu fais", 5.6, False, 22) + FICTIF,
 "a4": '<div class="abs a4 in" style="left:60px;top:560px;width:960px;--d:0.1s"><img src="cap-fiche-a4.png" alt=""></div>'
   + chip(230, 470, "Prête en quelques minutes ⏱️", 0.6, taille=34) + cadre(70, 566, 940, 64, 2.6)
   + chip(320, 1700, "À votre nom ✓", 3.2, False, 34),
 "serein": """
  <div class="abs grand-q" style="top:560px;--d:0.2s">Plus de<br><span>nuits blanches</span></div>""" + chip(180, 900, "Relire ✓", 1.6, False, 36) + chip(560, 900, "Imprimer 🖨️", 2.4, False, 36)
   + chip(260, 1040, "Du temps pour la famille 💛", 3.6, True, 34)
   + '<div class="abs perso" style="left:390px;top:1160px;width:260px;height:494px;--d:0.6s"><svg><use href="#perso"/></svg></div>'
   + '<div class="abs coeur" style="left:250px;top:1300px;--d:4.4s">😊</div><div class="abs coeur" style="left:740px;top:1260px;--d:4.8s">☀️</div>',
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHES PRATIQUES PNAPAS")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo de vente AIDA « Fiches pratiques PNAPAS ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
