# Fabrique video.html (tutoriel « L'aide par l'IA ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
# Voix reçue le 20/12/2026 (61,4 s) : débuts et fins relevés avec silencedetect (-35 dB, 0,2 s) ; les pauses internes tombent sur les virgules du texte
DEBUTS = [(0.05, 4.09), (4.57, 7.79), (8.10, 15.72), (16.18, 19.44), (19.92, 30.32), (30.76, 35.70), (36.20, 41.07), (41.55, 45.91), (46.33, 57.54), (58.07, 61.15)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("L'aide par l'IA dans Fichéo : votre fiche de leçon remplie en une minute.",
  ["L'*aide par l'IA* dans Fichéo :", "votre fiche de leçon remplie *en une minute.*"], "intro"),
 ("Au CM1 et au CM2, dans Ma classe, ouvrez Fiches de leçon.",
  ["Au *CM1* et au *CM2,* dans Ma classe,", "ouvrez *Fiches de leçon.*"], "classe"),
 ("Fichéo remplit déjà la date, la semaine et la leçon du guide. Ajoutez la séance, le matériel et la durée.",
  ["Fichéo remplit déjà la *date,* la *semaine*", "et la *leçon du guide.*", "Ajoutez la *séance,* le *matériel* et la *durée.*"], "entete"),
 ("Touchez Remplir avec l'aide de l'IA, et patientez quelques secondes.",
  ["Touchez « *Remplir avec l'aide de l'IA* »,", "et patientez quelques secondes."], "bouton"),
 ("L'IA propose les habiletés et les contenus, la situation d'apprentissage, et tout le déroulement : activités de l'enseignant, stratégie pédagogique et activités des élèves.",
  ["L'IA propose les *habiletés* et les *contenus,*", "la *situation d'apprentissage,*", "et tout le *déroulement* : activités de l'enseignant,", "stratégie pédagogique et activités des élèves."], "rempli"),
 ("C'est une proposition : relisez-la et corrigez-la avant d'imprimer. Vous restez l'auteur de votre fiche.",
  ["C'est une *proposition* :", "*relisez-la et corrigez-la* avant d'imprimer.", "Vous restez *l'auteur* de votre fiche."], "corriger"),
 ("Votre fiche de leçon est prête à imprimer, en A4, ou à enregistrer en PDF.",
  ["Votre fiche de leçon est *prête à imprimer,*", "en A4, ou à enregistrer en *PDF.*"], "fiche"),
 ("L'aide par l'IA est réservée aux abonnés : cinq propositions par jour.",
  ["L'aide par l'IA est réservée *aux abonnés* :", "*cinq propositions* par jour."], "abonnes"),
 ("Pas encore sur Fichéo ? Écrivez « FICHÉO » sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq : on vous envoie le lien.",
  ["Pas encore sur Fichéo ?", "Écrivez « *FICHÉO* » sur WhatsApp", "au +225 05 65 10 71 55 :", "on vous envoie le lien."], "action"),
 ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin"),
]

def badge(n, txt): return f'<div class="abs badge" style="--d:0.05s"><b>{n}</b>{txt}</div>'
def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>'
SCENES = {
 "intro": '''
  <div class="abs grand-q" style="top:600px;--d:0.2s">L’aide<br>par l’<span>IA</span></div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:240px;top:1130px;--d:1.2s">📝</div>
  <div class="abs coeur" style="left:730px;top:1100px;--d:1.6s">💡</div>
  <div class="abs coeur" style="left:740px;top:1350px;--d:2.0s">🖨️</div>''',
 "classe": badge(1, "Ouvrir") + tel("cap-classe.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:106px;top:964px;width:404px;height:162px;--d:1.0s"></div>
  <div class="abs tap" style="left:420px;top:1000px;--d:1.6s"></div>
  <div class="abs chip plein pop" style="left:580px;top:830px;font-size:34px;--d:0.6s">CM1 · CM2</div>
  <div class="abs chip pop" style="left:580px;top:1000px;font-size:32px;--d:2.0s">Fiches de leçon (APC)</div>''' + FICTIF,
 "entete": badge(2, "L’en-tête") + tel("cap-entete.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:102px;top:950px;width:380px;height:156px;--d:0.8s"></div>
  <div class="abs chip plein pop" style="left:560px;top:820px;font-size:30px;--d:0.6s">Date · semaine · leçon ✓</div>
  <div class="abs cadre" style="left:102px;top:1150px;width:380px;height:300px;--d:4.6s"></div>
  <div class="abs chip pop" style="left:560px;top:1240px;font-size:30px;--d:4.8s">Séance · matériel · durée</div>''' + FICTIF,
 "bouton": badge(3, "Toucher") + tel("cap-bouton.png", 90, 660, 0.15) + tel("cap-attente.png", 90, 660, 2.4) + '''
  <div class="abs cadre" style="left:104px;top:1060px;width:378px;height:80px;--d:0.6s"></div>
  <div class="abs tap" style="left:250px;top:1055px;--d:1.2s"></div>
  <div class="abs chip plein pop" style="left:560px;top:1180px;font-size:32px;--d:2.6s">Quelques secondes…</div>''' + FICTIF,
 "rempli": badge(4, "La proposition") + tel("cap-rempli.png", 90, 660, 0.15) + tel("cap-situation.png", 90, 660, 4.0) + tel("cap-deroulement.png", 90, 660, 7.4) + '''
  <div class="abs chip plein pop" style="left:580px;top:760px;font-size:32px;--d:1.0s">Habiletés ✓</div>
  <div class="abs chip plein pop" style="left:580px;top:900px;font-size:32px;--d:4.2s">Situation ✓</div>
  <div class="abs chip plein pop" style="left:580px;top:1040px;font-size:32px;--d:7.6s">Déroulement ✓</div>
  <div class="abs chip pop" style="left:580px;top:1180px;font-size:26px;--d:9.0s">TC · TG · TI</div>''' + FICTIF,
 "corriger": badge(5, "Relire") + tel("cap-rempli.png", 90, 660, 0.15) + tel("cap-corriger.png", 90, 660, 2.4) + '''
  <div class="abs cadre" style="left:106px;top:905px;width:400px;height:150px;--d:0.8s"></div>
  <div class="abs cadre" style="left:106px;top:990px;width:400px;height:220px;--d:2.9s"></div>
  <div class="abs chip plein pop" style="left:580px;top:1260px;font-size:32px;--d:3.3s">Vous corrigez ✍️</div>''' + FICTIF,
 "fiche": badge(6, "La fiche") + '''
  <div class="abs a4 pop" style="left:140px;top:660px;width:800px;--d:0.2s"><img src="cap-fiche-a4.png" alt=""></div>
  <div class="abs chip plein pop" style="left:720px;top:1600px;--d:3.0s">PDF ✓</div>
  <div class="abs fictif in" style="left:140px;top:1720px;--d:0.6s">Exemple fictif</div>''',
 "abonnes": '''
  <div class="abs chip plein pop" style="left:170px;top:650px;font-size:46px;--d:0.3s">Réservé aux abonnés</div>
  <div class="abs rond pop" style="left:280px;top:820px;--d:1.8s"><div><b>5</b><span>par jour</span></div></div>
  <div class="abs perso" style="left:700px;top:1250px;width:240px;height:456px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "action": '''
  <div class="abs chip plein pop" style="left:220px;top:470px;font-size:50px;--d:0.3s">Pas encore inscrit ?</div>
  <div class="abs wa pop" style="left:130px;top:640px;--d:2.0s">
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
    <div class="sous-fin in" style="--d:1.18s">« FICHÉO » sur WhatsApp</div>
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · AIDE PAR L’IA")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « L’aide par l’IA ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
