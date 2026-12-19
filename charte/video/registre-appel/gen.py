# Fabrique video.html (tutoriel « Le registre d'appel ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
DEBUTS = None  # à remplir quand la voix arrive
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Le registre d'appel dans Fichéo : l'appel de votre classe en quelques secondes.",
  ["Le *registre d'appel* dans Fichéo :", "l'appel de votre classe *en quelques secondes.*"], "intro"),
 ("Dans Ma classe, touchez Présences.",
  ["Dans *Ma classe,* touchez *Présences.*"], "classe"),
 ("Au départ, tous les élèves sont présents. Pour un absent, touchez Matin ou Après-midi, à côté de son nom.",
  ["Au départ, *tous les élèves sont présents.*", "Pour un absent, touchez *Matin* ou *Après-midi,*", "à côté de son nom."], "toucher"),
 ("Fichéo compte aussitôt les absents du matin et de l'après-midi. Tout est enregistré sur votre téléphone, même sans connexion.",
  ["Fichéo compte aussitôt les absents", "du *matin* et de l'*après-midi.*", "Tout est enregistré sur votre téléphone,", "même *sans connexion.*"], "compte"),
 ("Pour le mois, Fichéo calcule les présences possibles, les absences et le pourcentage de présence : pour la classe, les filles et les garçons.",
  ["Pour le mois, Fichéo calcule les *présences possibles,*", "les *absences* et le *pourcentage* de présence :", "pour la classe, les filles et les garçons."], "mois"),
 ("Notez le motif d'une absence, par exemple maladie : il s'imprime sur la fiche, à côté de l'élève.",
  ["Notez le *motif* d'une absence, par exemple maladie :", "il s'imprime sur la fiche, à côté de l'élève."], "motif"),
 ("Le mercredi et le samedi, pas de classe : c'est déjà réglé. Pour un jour férié ou un congé, choisissez Pas de classe dans Ce jour.",
  ["Le mercredi et le samedi, pas de classe :", "c'est *déjà réglé.*", "Pour un *jour férié* ou un *congé,*", "choisissez « Pas de classe » dans « Ce jour »."], "jours"),
 ("À la fin du mois, la fiche est déjà remplie, sur le modèle du registre d'appel : un tiret pour une absence le matin, une barre pour l'après-midi, une croix pour toute la journée.",
  ["À la fin du mois, la fiche est *déjà remplie,*", "sur le modèle du *registre d'appel* :", "un *tiret* pour le matin, une *barre* pour l'après-midi,", "une *croix* pour toute la journée."], "fiche"),
 ("Touchez Imprimer, ou enregistrez-la en PDF, en A4 paysage.",
  ["Touchez *Imprimer,* ou enregistrez-la en *PDF,*", "en A4 paysage."], "imprimer"),
 ("Faire l'appel et voir les chiffres, c'est gratuit. L'impression de la fiche va avec votre essai ou votre abonnement.",
  ["Faire l'appel et voir les chiffres, *c'est gratuit.*", "L'impression de la fiche va avec", "votre essai ou votre abonnement."], "gratuit"),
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
  <div class="abs grand-q" style="top:600px;--d:0.2s">Le <span>registre</span><br>d’appel</div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:240px;top:1130px;--d:1.2s">📋</div>
  <div class="abs coeur" style="left:730px;top:1100px;--d:1.6s">✅</div>
  <div class="abs coeur" style="left:740px;top:1350px;--d:2.0s">🖨️</div>''',
 "classe": badge(1, "Ouvrir") + tel("cap-classe.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:100px;top:897px;width:400px;height:195px;--d:0.9s"></div>
  <div class="abs tap" style="left:420px;top:950px;--d:1.4s"></div>
  <div class="abs chip plein pop" style="left:580px;top:960px;font-size:36px;--d:1.6s">Ma classe → Présences</div>''' + FICTIF,
 "toucher": badge(2, "Faire l’appel") + tel("cap-appel-vide.png", 90, 660, 0.15) + tel("cap-appel.png", 90, 660, 4.4) + '''
  <div class="abs chip pop" style="left:570px;top:800px;font-size:32px;--d:0.8s">Tous présents au départ ✓</div>
  <div class="abs tap" style="left:304px;top:1258px;--d:3.6s"></div>
  <div class="abs tap" style="left:397px;top:1328px;--d:4.6s"></div>
  <div class="abs chip plein pop" style="left:600px;top:1290px;font-size:34px;--d:3.8s">1 toucher = absent</div>''' + FICTIF,
 "compte": badge(2, "Faire l’appel") + tel("cap-appel-haut.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:108px;top:972px;width:310px;height:66px;--d:0.8s"></div>
  <div class="abs rond pop" style="left:600px;top:760px;width:410px;height:410px;--d:1.4s"><div><b style="font-size:120px">2 + 2</b><span>absents</span></div></div>
  <div class="abs enregistre pop" style="left:560px;top:1300px;--d:4.6s"><i></i>Enregistré</div>''' + FICTIF,
 "mois": badge(3, "Les chiffres du mois") + tel("cap-mois.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:100px;top:842px;width:420px;height:145px;--d:1.2s"></div>
  <div class="abs cadre" style="left:100px;top:990px;width:420px;height:150px;--d:5.0s"></div>
  <div class="abs rond pop" style="left:600px;top:780px;width:410px;height:410px;--d:4.2s"><div><b style="font-size:150px">%</b><span>de présence</span></div></div>
  <div class="abs chip pop" style="left:580px;top:1270px;font-size:30px;--d:6.4s">Classe · filles · garçons</div>''' + FICTIF,
 "motif": badge(4, "Le motif") + tel("cap-motif.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:118px;top:872px;width:372px;height:74px;--d:1.0s"></div>
  <div class="abs cadre" style="left:118px;top:1078px;width:372px;height:80px;--d:1.8s"></div>
  <div class="abs chip plein pop" style="left:580px;top:960px;font-size:32px;--d:3.4s">Imprimé sur la fiche ✓</div>''' + FICTIF,
 "jours": badge(5, "Jours sans classe") + tel("cap-jours.png", 50, 660, 0.15, "gg") + tel("cap-ferie.png", 590, 660, 4.6, "gd") + '''
  <div class="abs cadre" style="left:84px;top:1078px;width:372px;height:78px;--d:1.4s"></div>
  <div class="abs cadre" style="left:84px;top:1272px;width:372px;height:78px;--d:2.2s"></div>
  <div class="abs cadre" style="left:624px;top:1012px;width:372px;height:78px;--d:6.6s"></div>
  <div class="abs chip plein pop" style="left:150px;top:1538px;font-size:34px;--d:5.4s">Jour férié · congé</div>''',
 "fiche": badge(6, "La fiche du mois") + '''
  <div class="abs a4 pop" style="left:60px;top:660px;width:960px;--d:0.2s"><img src="cap-fiche-a4.png" alt=""></div>
  <div class="abs chip pop" style="left:70px;top:1470px;font-size:34px;--d:4.6s">– matin</div>
  <div class="abs chip pop" style="left:330px;top:1470px;font-size:34px;--d:6.2s">| après-midi</div>
  <div class="abs chip plein pop" style="left:700px;top:1470px;font-size:34px;--d:7.8s">+ journée</div>
  <div class="abs fictif in" style="left:70px;top:1590px;--d:0.6s">Exemple fictif</div>''',
 "imprimer": badge(7, "Imprimer") + tel("cap-fiche-tel.png", 320, 660, 0.15) + '''
  <div class="abs cadre" style="left:332px;top:984px;width:380px;height:76px;--d:0.6s"></div>
  <div class="abs tap" style="left:475px;top:977px;--d:1.0s"></div>
  <div class="abs chip plein pop" style="left:730px;top:1200px;--d:2.0s">PDF ✓</div>
  <div class="abs chip pop" style="left:60px;top:1350px;font-size:32px;--d:2.8s">A4 paysage</div>''',
 "gratuit": '''
  <div class="abs chip plein pop" style="left:110px;top:650px;font-size:46px;--d:0.3s">Appel + chiffres : gratuit ✓</div>
  <div class="abs chip pop" style="left:150px;top:820px;font-size:34px;--d:3.4s">Impression : essai ou abonnement</div>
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
FIN = round(T[-1][1] + 0.6, 2)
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · REGISTRE D’APPEL")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Le registre d’appel ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
