# Fabrique video.html (tutoriel « Les fiches de leçon ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
# Voix reçue le 20/12/2026 (75,3 s) : débuts et fins relevés avec silencedetect (-35 dB, 0,2 s), d'après les pauses des virgules et des points
DEBUTS = [(0.05, 6.17), (6.56, 12.75), (13.25, 14.64), (15.10, 20.03), (20.50, 26.19), (26.68, 31.29), (31.78, 41.35), (41.80, 46.84),
          (47.31, 53.06), (53.54, 57.97), (58.46, 71.00), (71.50, 75.02)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Les fiches de leçon dans Fichéo : la fiche APC du CM1 et du CM2, prête à imprimer.",
  ["Les *fiches de leçon* dans Fichéo :", "la fiche *APC* du CM1 et du CM2,", "*prête à imprimer.*"], "intro"),
 ("Dans Ma classe, ouvrez Fiches de leçon. Elles sont pour le CM1 et le CM2, qui ne font pas le PNAPAS.",
  ["Dans *Ma classe,* ouvrez *Fiches de leçon.*", "Elles sont pour le *CM1* et le *CM2,*", "qui ne font pas le PNAPAS."], "classe"),
 ("Touchez Nouvelle fiche de leçon.",
  ["Touchez « *Nouvelle fiche de leçon* »."], "nouvelle"),
 ("Choisissez la discipline. Fichéo remplit la date, le niveau et la semaine.",
  ["Choisissez la *discipline.*", "Fichéo remplit la *date,* le *niveau* et la *semaine.*"], "entete"),
 ("Il retrouve aussi la leçon de la semaine dans les progressions officielles. Changez de discipline : la leçon suit.",
  ["Il retrouve aussi *la leçon de la semaine*", "dans les *progressions officielles.*", "Changez de discipline : *la leçon suit.*"], "lecon"),
 ("Écrivez la séance, le matériel et la durée. La documentation est déjà notée.",
  ["Écrivez la *séance,* le *matériel* et la *durée.*", "La documentation est *déjà notée.*"], "champs"),
 ("Remplissez ensuite les habiletés et les contenus, la situation d'apprentissage, et le déroulement : activités de l'enseignant, stratégie pédagogique et activités des élèves.",
  ["Remplissez ensuite les *habiletés* et les *contenus,*", "la *situation d'apprentissage,*", "et le *déroulement* : activités de l'enseignant,", "stratégie pédagogique et activités des élèves."], "contenu"),
 ("Tout est enregistré sur votre téléphone, même sans connexion. Vos fiches restent dans la liste.",
  ["Tout est *enregistré* sur votre téléphone,", "même *sans connexion.*", "Vos fiches restent *dans la liste.*"], "liste"),
 ("Touchez Fiche à imprimer : votre fiche est prête, en A4. Imprimez-la, ou enregistrez-la en PDF.",
  ["Touchez « *Fiche à imprimer* » :", "votre fiche est *prête,* en A4.", "Imprimez-la, ou enregistrez-la en *PDF.*"], "fiche"),
 ("Vous êtes abonné ? L'aide par l'IA peut aussi vous proposer le contenu de la fiche.",
  ["Vous êtes *abonné ?*", "L'*aide par l'IA* peut aussi vous proposer", "le contenu de la fiche."], "ia"),
 ("Essayez Fichéo gratuitement pendant 14 jours. Écrivez « FICHÉO » sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq : on vous envoie le lien.",
  ["Essayez Fichéo *gratuitement* pendant 14 jours.", "Écrivez « *FICHÉO* » sur WhatsApp", "au +225 05 65 10 71 55 :", "on vous envoie le lien."], "action"),
 ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin"),
]

def badge(n, txt): return f'<div class="abs badge" style="--d:0.05s"><b>{n}</b>{txt}</div>'
def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
SCENES = {
 "intro": '''
  <div class="abs grand-q" style="top:600px;--d:0.2s">Les fiches<br>de <span>leçon</span></div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:240px;top:1130px;--d:1.2s">📘</div>
  <div class="abs coeur" style="left:730px;top:1100px;--d:1.6s">✏️</div>
  <div class="abs coeur" style="left:740px;top:1350px;--d:2.0s">🖨️</div>''',
 "classe": badge(1, "Ouvrir") + tel("cap-classe.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:106px;top:964px;width:404px;height:162px;--d:1.0s"></div>
  <div class="abs tap" style="left:420px;top:1000px;--d:1.6s"></div>
  <div class="abs chip plein pop" style="left:580px;top:900px;font-size:40px;--d:2.4s">CM1 · CM2</div>
  <div class="abs chip pop" style="left:580px;top:1060px;font-size:30px;--d:3.6s">Pas de PNAPAS</div>''' + FICTIF,
 "nouvelle": badge(2, "Nouvelle fiche") + tel("cap-liste-vide.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:106px;top:1180px;width:320px;height:74px;--d:0.6s"></div>
  <div class="abs tap" style="left:240px;top:1172px;--d:1.0s"></div>''' + FICTIF,
 "entete": badge(3, "L’en-tête") + tel("cap-entete-maths.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:104px;top:1028px;width:384px;height:68px;--d:0.6s"></div>
  <div class="abs cadre" style="left:104px;top:1138px;width:384px;height:182px;--d:2.2s"></div>
  <div class="abs chip plein pop" style="left:580px;top:1000px;font-size:30px;--d:0.9s">Mathématiques</div>
  <div class="abs chip pop" style="left:580px;top:1180px;font-size:30px;--d:2.6s">Date · niveau · semaine ✓</div>''' + FICTIF,
 "lecon": badge(3, "La leçon du guide") + tel("cap-entete-maths.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:104px;top:806px;width:330px;height:80px;--d:0.8s"></div>''' + tel("cap-entete-sciences.png", 90, 660, 3.6) + tel("cap-lecon-sciences.png", 90, 660, 4.8) + '''
  <div class="abs chip plein pop" style="left:560px;top:820px;font-size:30px;--d:1.2s">« Le pourcentage » ✓</div>
  <div class="abs chip plein pop" style="left:560px;top:1010px;font-size:28px;--d:3.9s">Sciences : la leçon suit ✓</div>
  <div class="abs cadre" style="left:104px;top:964px;width:384px;height:168px;--d:5.1s"></div>''' + FICTIF,
 "champs": badge(4, "À écrire") + tel("cap-champs.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:104px;top:850px;width:384px;height:180px;--d:0.6s"></div>
  <div class="abs cadre" style="left:104px;top:1180px;width:384px;height:72px;--d:1.8s"></div>
  <div class="abs chip plein pop" style="left:580px;top:1080px;font-size:30px;--d:3.2s">Documentation ✓</div>''' + FICTIF,
 "contenu": badge(5, "Le contenu") + tel("cap-habiletes.png", 90, 660, 0.15) + tel("cap-situation.png", 90, 660, 3.6) + tel("cap-deroulement.png", 90, 660, 6.0) + '''
  <div class="abs chip plein pop" style="left:580px;top:760px;font-size:32px;--d:0.8s">Habiletés</div>
  <div class="abs chip plein pop" style="left:580px;top:900px;font-size:32px;--d:3.8s">Situation</div>
  <div class="abs chip plein pop" style="left:580px;top:1040px;font-size:32px;--d:6.2s">Déroulement</div>
  <div class="abs chip pop" style="left:580px;top:1180px;font-size:26px;--d:8.4s">TC · TG · TI</div>''' + FICTIF,
 "liste": badge(6, "Enregistré") + tel("cap-liste.png", 90, 660, 0.15) + '''
  <div class="abs enregistre pop" style="left:560px;top:820px;--d:0.6s"><i></i>Enregistré</div>
  <div class="abs cadre" style="left:104px;top:958px;width:404px;height:160px;--d:3.4s"></div>''' + FICTIF,
 "fiche": badge(7, "Imprimer") + tel("cap-fiche-tel.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:108px;top:896px;width:384px;height:74px;--d:0.6s"></div>
  <div class="abs a4 pop" style="left:240px;top:700px;width:800px;--d:2.6s"><img src="cap-fiche-a4.png" alt=""></div>
  <div class="abs chip plein pop" style="left:780px;top:1680px;--d:4.6s">PDF ✓</div>''' + FICTIF,
 "ia": '''
  <div class="abs chip plein pop" style="left:200px;top:650px;font-size:44px;--d:0.3s">Abonnés : aide par l’IA 💡</div>
  <div class="abs chip pop" style="left:220px;top:800px;font-size:30px;--d:1.8s">Habiletés · situation · déroulement</div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "action": '''
  <div class="abs chip plein pop" style="left:200px;top:470px;font-size:52px;--d:0.3s">14 jours gratuits</div>
  <div class="abs wa pop" style="left:130px;top:640px;--d:3.0s">
    <div class="ico"><svg width="76" height="76"><use href="#wa"/></svg></div>
    <div class="t">Écrivez <span>FICHÉO</span> sur WhatsApp</div>
    <div class="num">+225 05 65 10 71 55</div>
    <small>pour recevoir le lien</small>
  </div>
  <div class="abs perso" style="left:390px;top:1090px;width:260px;height:494px;--d:1.0s"><svg><use href="#perso"/></svg></div>''',
 "fin": '''
  <div class="abs final">
    <img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">
    <div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>
    <div class="sous-fin in" style="--d:1.18s">Essai gratuit · « FICHÉO » sur WhatsApp</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · FICHES DE LEÇON")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Les fiches de leçon ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
