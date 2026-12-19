# Fabrique video.html (« Ce que Fichéo fait pour vous ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
# Relevés sur voix-off.mp3 (reçue le 19/12/2026) : pauses (silencedetect) et nombre de syllabes de chaque paragraphe.
DEBUTS = [(0.0, 2.45), (2.91, 10.61), (11.33, 19.02), (19.48, 24.19), (24.79, 31.75), (32.55, 39.86), (40.43, 48.6),
          (48.92, 51.12), (51.69, 56.48), (56.9, 61.93), (62.39, 73.2), (73.56, 77.83)]
# Sous-titres placés à la main quand le partage au nombre de lettres tombe mal (numéro lu lentement) : index du paragraphe → temps
FIXES = {10: [(62.39, 65.55), (65.97, 67.6), (67.6, 72.0), (72.02, 73.2)], 11: [(73.56, 75.93), (76.14, 77.4)]}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Enseignants, voici ce que Fichéo fait pour vous.",
  ["Enseignants, voici ce que *Fichéo* fait *pour vous.*"], "intro"),
 ("Un : votre classe, saisie une seule fois. Vos élèves sont repris sur toutes vos fiches, toute l'année.",
  ["1 : votre classe, saisie *une seule fois.*", "Vos élèves sont repris sur toutes vos fiches, toute l'année."], "classe"),
 ("Deux : les notes. Vous tapez seulement les notes ; Fichéo calcule les totaux, les moyennes, les rangs et les appréciations.",
  ["2 : les notes. Vous tapez *seulement les notes.*", "Fichéo calcule les totaux, les moyennes,", "les *rangs* et les appréciations."], "notes"),
 ("La fiche de résultats, le bilan annuel et les bulletins de notes sont prêts.",
  ["La *fiche de résultats,* le *bilan annuel*", "et les *bulletins de notes* sont prêts."], "fiches-notes"),
 ("Trois : vos fiches PNAPAS. Test ASER, plan de session, fiche de réflexion et répartition mensuelle.",
  ["3 : vos *fiches PNAPAS.*", "Test ASER, plan de session, fiche de réflexion", "et répartition mensuelle."], "pnapas"),
 ("Quatre : le registre d'appel. L'appel du matin et de l'après-midi, d'un simple toucher ; Fichéo remplit la fiche du mois.",
  ["4 : le *registre d'appel.*", "L'appel du matin et de l'après-midi, d'un simple toucher :", "Fichéo remplit la *fiche du mois.*"], "appel"),
 ("Cinq : les documents de la classe. Liste de classe, tableau récapitulatif, certificat de scolarité et groupes d'EPS.",
  ["5 : les *documents de la classe.*", "Liste de classe, tableau récapitulatif,", "certificat de scolarité et groupes d'EPS."], "documents"),
 ("Six : tout s'imprime en un geste, ou s'enregistre en PDF.",
  ["6 : tout s'imprime *en un geste,*", "ou s'enregistre en PDF."], "imprimer"),
 ("Sept : Fichéo marche même sans connexion. Tout est enregistré sur votre téléphone.",
  ["7 : Fichéo marche même *sans connexion.*", "Tout est enregistré sur votre téléphone."], "sans-reseau"),
 ("Moins de calculs, moins de recopie… et plus de temps pour vos élèves.",
  ["Moins de calculs, moins de recopie…", "et *plus de temps* pour vos élèves."], "temps"),
 ("Essayez Fichéo gratuitement pendant 14 jours. Écrivez « FICHÉO » sur WhatsApp au plus deux cent vingt-cinq, zéro cinq, soixante-cinq, dix, soixante et onze, cinquante-cinq : on vous envoie le lien.",
  ["Essayez Fichéo *gratuitement* pendant 14 jours.", "Écrivez « *FICHÉO* » sur WhatsApp", "au +225 05 65 10 71 55 :", "on vous envoie le lien."], "action"),
 ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin"),
]

def badge(n, txt): return f'<div class="abs badge" style="--d:0.05s"><b>{n}</b>{txt}</div>'
SCENES = {
 "intro": '''
  <div class="abs grand-q" style="top:640px;--d:0.2s">Ce que <span>Fichéo</span><br>fait pour vous</div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:250px;top:1150px;--d:1.2s">📋</div>
  <div class="abs coeur" style="left:720px;top:1100px;--d:1.6s">🧮</div>
  <div class="abs coeur" style="left:740px;top:1350px;--d:2.0s">🖨️</div>''',
 "classe": badge(1, "Votre classe") + '''
  <div class="abs tel in" style="left:90px;top:660px;--d:0.15s"><div class="ecran"><img src="cap-eleves.png" alt=""></div></div>
  <div class="abs cadre" style="left:100px;top:735px;width:420px;height:90px;--d:1.4s"></div>
  <div class="abs rond pop" style="left:580px;top:760px;width:430px;height:430px;--d:1.8s"><div><b style="font-size:150px">1</b><span>seule fois</span></div></div>
  <div class="abs chip pop" style="left:590px;top:1260px;font-size:32px;--d:3.6s">Toutes vos fiches ✓</div>
  <div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>''',
 "notes": badge(2, "Les notes") + '''
  <div class="abs tel gg" style="left:50px;top:660px;--d:0.15s"><div class="ecran"><img src="cap-saisie.png" alt=""></div></div>
  <div class="abs tel gd" style="left:590px;top:660px;--d:3.2s"><div class="ecran"><img src="cap-resultats.png" alt=""></div></div>
  <div class="abs cadre" style="left:598px;top:1140px;width:430px;height:140px;--d:4.4s"></div>
  <div class="abs chip plein pop" style="left:120px;top:1420px;font-size:34px;--d:1.4s">Tapez les notes</div>
  <div class="abs chip pop" style="left:620px;top:1420px;font-size:34px;--d:5.2s">Calculé tout seul ✓</div>
  <div class="abs fictif in" style="left:60px;top:1540px;--d:0.6s">Exemple fictif</div>''',
 "fiches-notes": badge(2, "Les notes") + '''
  <div class="abs a4 gg" style="left:50px;top:660px;width:420px;--d:0.1s"><img src="cap-fiche-1.png" alt=""></div>
  <div class="abs a4 pop" style="left:340px;top:820px;width:400px;--d:1.6s"><img src="cap-fiche-bilan.png" alt=""></div>
  <div class="abs a4 gd" style="left:620px;top:700px;width:410px;--d:3.0s"><img src="cap-bulletin.png" alt=""></div>
  <div class="abs chip plein pop" style="left:200px;top:1480px;font-size:34px;--d:3.8s">Prêts à imprimer ✓</div>''',
 "pnapas": badge(3, "Fiches PNAPAS") + '''
  <div class="abs tel gg" style="left:40px;top:660px;--d:0.15s"><div class="ecran"><img src="cap-aser.png" alt=""></div></div>
  <div class="abs a4 gd" style="left:530px;top:660px;width:500px;--d:1.8s"><img src="cap-plan.png" alt=""></div>
  <div class="abs a4 gd" style="left:600px;top:1000px;width:360px;--d:2.8s"><img src="cap-reflexion-a4.png" alt=""></div>
  <div class="abs chip plein pop" style="left:540px;top:1510px;font-size:30px;--d:4.2s">+ répartition mensuelle</div>
  <div class="abs fictif in" style="left:50px;top:1540px;--d:0.6s">Exemple fictif</div>''',
 "appel": badge(4, "Registre d’appel") + '''
  <div class="abs tel in" style="left:90px;top:660px;--d:0.15s"><div class="ecran"><img src="cap-presences.png" alt=""></div></div>
  <div class="abs cadre" style="left:330px;top:1160px;width:200px;height:250px;--d:2.0s"></div>
  <div class="abs tap" style="left:370px;top:1230px;--d:2.4s"></div>
  <div class="abs rond pop" style="left:600px;top:800px;width:410px;height:410px;--d:4.2s"><div><b style="font-size:110px">✓</b><span>fiche du mois</span></div></div>
  <div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple fictif</div>''',
 "documents": badge(5, "Documents de la classe") + '''
  <div class="abs a4 gg" style="left:50px;top:660px;width:440px;--d:0.4s"><img src="cap-liste.png" alt=""></div>
  <div class="abs a4 pop" style="left:330px;top:760px;width:420px;--d:1.6s"><img src="cap-recap.png" alt=""></div>
  <div class="abs tel gd" style="left:600px;top:680px;width:440px;--d:3.6s"><div class="ecran"><img src="cap-eps.png" alt=""></div></div>
  <div class="abs chip pop" style="left:60px;top:1450px;font-size:30px;--d:2.6s">Certificat de scolarité</div>
  <div class="abs fictif in" style="left:60px;top:1560px;--d:0.6s">Exemple fictif</div>''',
 "imprimer": badge(6, "Imprimer") + '''
  <div class="abs tel in" style="left:320px;top:660px;--d:0.15s"><div class="ecran"><img src="cap-fiche-tel.png" alt=""></div></div>
  <div class="abs cadre" style="left:330px;top:900px;width:380px;height:72px;--d:1.2s"></div>
  <div class="abs tap" style="left:470px;top:890px;--d:1.6s"></div>
  <div class="abs chip plein pop" style="left:640px;top:1380px;--d:2.6s">PDF ✓</div>''',
 "sans-reseau": badge(7, "Sans connexion") + '''
  <div class="abs reseau pop" style="left:440px;top:700px;--d:0.3s">📶</div>
  <div class="abs enregistre pop" style="left:290px;top:1000px;--d:2.4s"><i></i>Enregistré</div>
  <div class="abs perso" style="left:400px;top:1150px;width:220px;height:418px;--d:0.8s"><svg><use href="#perso"/></svg></div>''',
 "temps": '''
  <div class="abs chip pop" style="left:180px;top:640px;border-color:var(--rouge);--d:0.2s">− de calculs</div>
  <div class="abs chip pop" style="left:560px;top:640px;border-color:var(--rouge);--d:1.2s">− de recopie</div>
  <div class="abs chip plein pop" style="left:250px;top:800px;font-size:44px;--d:2.4s">+ de temps pour vos élèves</div>
  <div class="abs perso" style="left:390px;top:980px;width:290px;height:551px;--d:0.4s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:250px;top:1100px;--d:2.8s">❤️</div>
  <div class="abs coeur" style="left:740px;top:1180px;--d:3.2s">❤️</div>''',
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "CE QUE FICHÉO FAIT POUR VOUS")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Ce que Fichéo fait pour vous » (7 points). FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
