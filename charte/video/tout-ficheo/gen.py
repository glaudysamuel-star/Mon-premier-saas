# Fabrique video.html (vidéo « Tout ce que fait Fichéo », pour chaque profil) : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
DEBUTS = [(0.0, 4.49), (4.92, 11.32), (11.74, 19.32), (19.73, 27.96), (28.37, 40.36), (40.75, 46.67), (47.41, 57.16), (57.63, 63.15), (63.96, 70.38), (71.12, 74.32), (74.67, 79.10), (79.42, 84.26), (84.67, 94.32), (94.57, 98.49)]  # voix MiniMax reçue le 21/12/2026 (99,8 s)
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Fichéo, c'est toute l'école dans un seul outil. Voici tout ce qu'il fait pour vous.",
  ["Fichéo, *toute l'école*", "dans *un seul outil.*", "Voici *tout ce qu'il fait* pour vous."], "intro"),
 ("Enseignants : vos fiches PNAPAS sont prêtes en quelques minutes. Test ASER, plans de session et fiches de réflexion.",
  ["*Enseignants* : vos *fiches PNAPAS*", "prêtes *en quelques minutes.*", "*Test ASER,* *plans de session,*", "*fiches de réflexion.*"], "pnapas"),
 ("Les fiches de leçon APC, du CP1 au CM2, se remplissent presque seules. Et l'aide par l'IA vous propose la situation et le déroulement.",
  ["Les *fiches de leçon APC,* du CP1 au CM2,", "se remplissent *presque seules.*", "Et l'*aide par l'IA* propose", "la *situation* et le *déroulement.*"], "lecons"),
 ("Votre classe est saisie une seule fois : liste des élèves, registre d'appel, répartition mensuelle, groupes d'EPS, tableau récapitulatif et certificat de scolarité.",
  ["Votre classe, *saisie une seule fois* :", "*liste des élèves,* *registre d'appel,*", "*répartition mensuelle,* *groupes d'EPS,*", "*tableau récapitulatif,* *certificat de scolarité.*"], "classe"),
 ("Les notes se calculent toutes seules : moyennes, rangs, fiches de résultats, bilan de fin d'année et bulletins. Avec l'export Excel.",
  ["Les notes se calculent *toutes seules* :", "*moyennes,* *rangs,* *fiches de résultats,*", "*bilan de fin d'année* et *bulletins.*", "Avec l'*export Excel.*"], "notes"),
 ("Fichéo marche même sans connexion, et s'installe sur votre téléphone comme une application.",
  ["Fichéo marche *même sans connexion,*", "et s'installe sur votre *téléphone*", "comme une *application.*"], "partout"),
 ("Directeurs : créez votre école et partagez son code. Votre tableau de bord montre les effectifs, les moyennes, les admis et l'ASER de chaque classe, et vous imprimez les fiches de l'école.",
  ["*Directeurs* : créez votre école", "et *partagez son code.*", "Votre *tableau de bord* : effectifs,", "moyennes, admis, ASER de chaque classe,", "et les *fiches de l'école.*"], "directeur"),
 ("Conseillers pédagogiques : suivez les écoles de votre secteur, et remplissez vos bulletins de visite et d'inspection sur le téléphone.",
  ["*Conseillers pédagogiques* :", "suivez les *écoles de votre secteur,*", "remplissez vos *bulletins de visite*", "*et d'inspection* sur le téléphone."], "conseiller"),
 ("Inspections : le tableau de toute la circonscription, de secteur en secteur, et l'espace Examens et concours.",
  ["*Inspections* : le tableau", "de *toute la circonscription,*", "de *secteur en secteur,*", "et l'espace *Examens et concours.*"], "iepp"),
 ("Une question ? Touchez Aide : l'assistant vous répond tout de suite, jour et nuit.",
  ["Une question ? Touchez « *Aide* » :", "l'assistant répond *tout de suite,*", "*jour et nuit.*"], "aide"),
 ("Invitez vos collègues avec votre lien de parrainage, et rejoignez la communauté Fichéo sur WhatsApp.",
  ["Invitez vos collègues avec", "votre *lien de parrainage,*", "et rejoignez la *communauté Fichéo*", "sur *WhatsApp.*"], "parrainage"),
 ("Essayez Fichéo gratuitement pendant quatorze jours. Et dix-huit jours si un collègue vous invite !",
  ["Essayez Fichéo *gratuitement*", "pendant *14 jours.*", "Et *18 jours* si un collègue vous invite !"], "essai"),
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
  <div class="abs grand-q" style="top:560px;--d:0.2s">Fiches de leçon<br>+ <span>IA</span></div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:240px;top:1130px;--d:1.2s">📝</div>
  <div class="abs coeur" style="left:730px;top:1100px;--d:1.6s">💡</div>
  <div class="abs coeur" style="left:740px;top:1350px;--d:2.0s">🖨️</div>''',
 "niveaux": '''
  <div class="abs chip plein pop" style="left:250px;top:700px;font-size:58px;--d:0.2s">Du CP1 au CM2</div>
  <div class="abs chip pop" style="left:120px;top:900px;font-size:40px;--d:0.8s">CM1 · CM2 : toutes les matières ✓</div>
  <div class="abs chip pop" style="left:120px;top:1030px;font-size:40px;--d:3.0s">CP · CE : sciences, EDHC, AEC, EPS… ✓</div>
  <div class="abs chip pop" style="left:120px;top:1160px;font-size:40px;--d:5.2s">Français et maths : PNAPAS</div>
  <div class="abs perso" style="left:800px;top:1250px;width:190px;height:361px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "date": '''
  <div class="abs chip plein pop" style="left:290px;top:760px;font-size:64px;--d:0.4s">7 janvier</div>
  <div class="abs chip pop" style="left:200px;top:960px;font-size:38px;--d:2.4s">Fiches de leçon + IA</div>
  <div class="abs chip pop" style="left:360px;top:1090px;font-size:38px;--d:4.0s">Au mois</div>
  <div class="abs perso" style="left:700px;top:1250px;width:240px;height:456px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "verrou": badge(1, "Débloquer") + tel("cap-verrou.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:905px;width:396px;height:150px;--d:0.3s"></div>
  <div class="abs cadre" style="left:110px;top:1070px;width:396px;height:62px;--d:0.9s"></div>
  <div class="abs tap" style="left:300px;top:1068px;--d:1.3s"></div>''' + FICTIF,
 "offres": badge(2, "Choisir") + tel("cap-offres.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:915px;width:396px;height:184px;--d:0.5s"></div>
  <div class="abs tap" style="left:140px;top:990px;--d:1.0s"></div>
  <div class="abs chip plein pop" style="left:560px;top:1180px;font-size:32px;--d:1.2s">Fiches de leçon + IA ✓</div>''' + FICTIF,
 "payer": badge(3, "Payer") + tel("cap-payer.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:1105px;width:396px;height:88px;--d:0.5s"></div>
  <div class="abs cadre" style="left:110px;top:1284px;width:396px;height:62px;--d:3.6s"></div>
  <div class="abs tap" style="left:300px;top:1280px;--d:4.2s"></div>
  <div class="abs chip plein pop" style="left:560px;top:860px;font-size:30px;--d:0.8s">Mobile money · carte</div>
  <div class="abs chip pop" style="left:560px;top:1400px;font-size:30px;--d:5.4s">Sans prélèvement auto</div>''' + FICTIF,
 "libre": badge(4, "30 jours") + tel("cap-libre.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:903px;width:360px;height:62px;--d:0.8s"></div>''' + tel("cap-ia.png", 90, 660, 6.8) + '''
  <div class="abs chip plein pop" style="left:560px;top:800px;font-size:30px;--d:1.6s">Fiches du mois ✓</div>
  <div class="abs chip pop" style="left:560px;top:960px;font-size:28px;--d:3.6s">± 7 jours de marge</div>
  <div class="abs chip plein pop" style="left:580px;top:1100px;font-size:32px;--d:7.4s">Aide par l'IA ✓</div>
  <div class="abs rond pop" style="left:600px;top:1240px;--d:9.6s"><div><b>5</b><span>par jour</span></div></div>''' + FICTIF,
 "unite": badge(5, "À l’unité") + tel("cap-offres.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:1108px;width:396px;height:152px;--d:1.5s"></div>
  <div class="abs chip plein pop" style="left:560px;top:1180px;font-size:32px;--d:1.9s">1 fiche de leçon</div>''' + FICTIF,
 "essai": badge(6, "Essai gratuit") + tel("cap-essai.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:903px;width:396px;height:62px;--d:0.8s"></div>
  <div class="abs chip plein pop" style="left:560px;top:1060px;font-size:32px;--d:1.6s">1 fiche par matière</div>''' + FICTIF,
 "fondateurs": '''
  <div class="abs chip plein pop" style="left:150px;top:620px;font-size:42px;--d:0.3s">Abonné avant le 7 janvier ?</div>
  <div class="abs chip pop" style="left:190px;top:820px;font-size:38px;--d:3.6s">Fiches de leçon ✓ IA ✓</div>
  <div class="abs chip plein pop" style="left:280px;top:990px;font-size:44px;--d:4.8s">jusqu’au 31 août</div>
  <div class="abs perso" style="left:390px;top:1150px;width:260px;height:494px;--d:0.8s"><svg><use href="#perso"/></svg></div>''',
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

# Scènes de cette vidéo (captures reprises des autres vidéos, données fictives ; téléphone en 90,660)
def chip(x, y, txt, d, plein=True, fs=34): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def chips(liste, d0, pas, x=560, y0=860, dy=120, fs=32):
    return "".join(chip(x, y0 + i * dy, t, d0 + i * pas, i == 0, fs) for i, t in enumerate(liste))
SCENES = {
 "intro": '''
  <div class="abs grand-q" style="top:480px;--d:0.2s">Tout ce que<br>fait <span>Fichéo</span></div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:220px;top:1110px;--d:1.0s">📝</div>
  <div class="abs coeur" style="left:740px;top:1090px;--d:1.6s">🏫</div>
  <div class="abs coeur" style="left:750px;top:1340px;--d:2.2s">🖨️</div>''',
 "pnapas": badge(1, "Enseignants") + tel("../ce-que-fait-ficheo/cap-aser.png", 90, 660, 0.15) + chips(["Fiches PNAPAS", "Test ASER", "Plans de session", "Fiches de réflexion"], 1.0, 1.3) + FICTIF,
 "lecons": badge(2, "Fiches de leçon") + tel("../fiches-lecon/cap-fiche-tel.png", 90, 660, 0.15) + tel("../aide-ia/cap-rempli.png", 90, 660, 4.2) + chip(560, 880, "APC · CP1 au CM2", 1.0, fs=30) + chip(560, 1010, "Presque seules", 2.4, False) + chip(560, 1180, "Aide par l’IA ✓", 4.6) + FICTIF,
 "classe": badge(3, "Ma classe") + tel("../ce-que-fait-ficheo/cap-eleves.png", 90, 660, 0.15) + tel("../registre-appel/cap-appel.png", 90, 660, 4.8) + chips(["Saisie une fois", "Liste des élèves", "Registre d’appel", "Répartition mensuelle", "Groupes d’EPS", "Tableau récap", "Certificat"], 1.0, 1.0, y0=760, dy=105, fs=28) + FICTIF,
 "notes": badge(4, "Notes") + tel("../aida-compositions/cap-resultats.png", 90, 660, 0.15) + tel("../bulletins/cap-bul-tel.png", 90, 660, 5.0) + chips(["Toutes seules", "Moyennes · rangs", "Fiches de résultats", "Bilan de fin d’année", "Bulletins", "Export Excel"], 1.0, 1.2, y0=780, dy=110, fs=28) + FICTIF,
 "partout": '''
  <div class="abs chip plein pop" style="left:150px;top:560px;font-size:50px;--d:0.3s">📶 Même sans connexion</div>
  <div class="abs chip pop" style="left:170px;top:760px;font-size:46px;--d:2.0s">📱 Sur votre téléphone</div>
  <div class="abs chip pop" style="left:220px;top:940px;font-size:42px;--d:3.4s">comme une application</div>
  <div class="abs perso" style="left:400px;top:1120px;width:260px;height:494px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "directeur": badge(5, "Directeurs") + tel("../code-ecole/cap-verifiee.png", 90, 660, 0.15) + tel("../directeurs/cap-tableau-ecran.png", 90, 660, 4.0) + chips(["Code de l’école", "Tableau de bord", "Effectifs · moyennes", "Admis · ASER", "Fiches de l’école"], 1.0, 1.9, fs=28) + FICTIF,
 "conseiller": badge(6, "Conseillers") + tel("../espace-conseiller/cap-secteur.png", 90, 660, 0.15) + tel("../conseillers/cap-bulletin-ecran.png", 90, 660, 4.0) + chips(["Écoles du secteur", "Bulletins de visite", "Sur le téléphone"], 1.0, 2.2) + FICTIF,
 "iepp": badge(7, "Inspections") + tel("../examens/cap-iepp.png", 90, 660, 0.15) + chips(["Circonscription", "Secteur par secteur", "Examens et concours"], 1.0, 1.8) + FICTIF,
 "aide": badge(8, "Aide") + tel("../assistant-ia/cap-reponse.png", 90, 660, 0.15) + chips(["Assistant IA", "Tout de suite", "Jour et nuit"], 0.6, 0.9) + '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple de réponse</div>',
 "parrainage": badge(9, "Ensemble") + tel("../parrainage/cap-inviter.png", 90, 660, 0.15) + chips(["Lien de parrainage", "Communauté", "WhatsApp ✓"], 0.8, 1.2) + FICTIF,
 "essai": '''
  <div class="abs chip plein pop" style="left:230px;top:470px;font-size:48px;--d:0.2s">Essai gratuit</div>
  <div class="abs compteur pop" style="left:150px;top:640px;--d:1.4s">14<small>jours</small></div>
  <div class="abs compteur pop" style="left:600px;top:640px;--d:3.4s">18<small>jours</small></div>''' + chip(560, 1010, "si un collègue vous invite", 3.8, False, 30) + '''
  <div class="abs perso" style="left:400px;top:1150px;width:250px;height:475px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "action": SCENES["action"], "fin": SCENES["fin"],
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHÉO · TOUT EN UN")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Tout ce que fait Fichéo ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
