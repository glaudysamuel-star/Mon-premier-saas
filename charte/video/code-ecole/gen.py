# Fabrique video.html (tutoriel « Le code de votre école » : directeurs) : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
DEBUTS = [(0.0, 5.27), (5.69, 12.68), (13.12, 19.24), (19.67, 25.40), (25.99, 33.95), (34.41, 44.32), (44.77, 50.59), (51.05, 55.39), (56.04, 66.86), (67.30, 71.30)]  # voix MiniMax reçue le 21/12/2026 (72,5 s)
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Directeurs d'école : à quoi sert le code de votre école ? Et pourquoi votre tableau de bord est-il encore fermé ?",
  ["Directeurs : à quoi sert", "le *code de votre école* ?", "Et pourquoi votre *tableau de bord*", "est-il *encore fermé* ?"], "intro"),
 ("Dans Mon école, vous trouvez le code de votre école. Touchez « Envoyer le lien sur WhatsApp » et partagez-le à vos enseignants.",
  ["Dans « *Mon école* », vous trouvez", "le *code de votre école.*", "Touchez « *Envoyer le lien sur WhatsApp* »", "et partagez-le à *vos enseignants.*"], "code"),
 ("Chaque enseignant ouvre le lien sur son propre téléphone, avec son propre compte, puis touche « Demander à rejoindre cette école ».",
  ["Chaque enseignant ouvre le lien", "sur *son propre téléphone,*", "puis touche « *Demander à rejoindre* »."], "rejoindre"),
 ("Vous recevez sa demande dans Mon école. Vérifiez que c'est bien un enseignant de votre école, puis touchez « Accepter ».",
  ["Vous recevez sa *demande* dans « Mon école ».", "C'est bien *un de vos enseignants* ?", "Touchez « *Accepter* »."], "accepter"),
 ("Tant que l'école n'est pas vérifiée, le tableau de bord reste fermé. C'est une protection : seul le vrai directeur doit voir les chiffres de l'école.",
  ["Tant que l'école n'est *pas vérifiée,*", "le tableau de bord *reste fermé.*", "C'est une *protection* :", "seul le *vrai directeur* voit les chiffres."], "attente"),
 ("Votre école est vérifiée dès que deux enseignants l'ont rejointe, chacun avec son propre numéro WhatsApp. Ou bien, l'équipe Fichéo vérifie que vous êtes le directeur : écrivez-nous sur WhatsApp.",
  ["Votre école est vérifiée dès que", "*2 enseignants* l'ont rejointe,", "chacun avec *son propre numéro.*", "Ou bien, *l'équipe Fichéo* vérifie", "que vous êtes *le directeur.*"], "deux"),
 ("École vérifiée : votre tableau de bord s'ouvre. Effectifs, moyennes, admis et ASER de vos classes.",
  ["*École vérifiée* :", "votre *tableau de bord s'ouvre.*", "Effectifs, moyennes, admis, ASER."], "verifiee"),
 ("Rassurez vos enseignants : vous voyez seulement des chiffres. Jamais les noms ni les notes de leurs élèves.",
  ["Rassurez vos enseignants :", "vous voyez *seulement des chiffres.*", "*Jamais les noms* ni les notes des élèves."], "rassurer"),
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

# Scènes de ce tutoriel (les captures : node captures.js ; téléphone en 90,660 : vidéo = 102 + x × 1,156 ; 672 + y × 1,156)
def chip(x, y, txt, d, plein=True, fs=34): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
SCENES = {
 "intro": '''
  <div class="abs grand-q" style="top:500px;--d:0.2s">Le <span>code</span><br>de votre école</div>
  <div class="abs perso" style="left:390px;top:1000px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:230px;top:1120px;--d:1.2s">🔑</div>
  <div class="abs coeur" style="left:740px;top:1100px;--d:2.4s">🏫</div>
  <div class="abs coeur" style="left:750px;top:1350px;--d:4.0s">🔒</div>''',
 "code": badge(1, "Partager") + tel("cap-code.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:128px;top:1110px;width:362px;height:94px;--d:0.8s"></div>
  <div class="abs cadre" style="left:128px;top:1204px;width:362px;height:66px;--d:3.6s"></div>
  <div class="abs tap" style="left:300px;top:1212px;--d:4.2s"></div>''' + chip(560, 980, "Code de l’école", 1.0) + chip(560, 1250, "WhatsApp ✓", 4.4, False) + FICTIF,
 "rejoindre": badge(2, "L’enseignant") + tel("cap-rejoindre.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:128px;top:1149px;width:362px;height:66px;--d:2.6s"></div>
  <div class="abs tap" style="left:300px;top:1157px;--d:3.1s"></div>''' + chip(560, 860, "Son téléphone", 0.9, False) + chip(560, 980, "Son compte", 1.8, False) + tel("cap-envoye.png", 90, 660, 4.3) + chip(560, 1150, "Demande envoyée ✓", 4.8, fs=30) + FICTIF,
 "accepter": badge(3, "Accepter") + tel("cap-demande.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:369px;top:1152px;width:123px;height:58px;--d:2.4s"></div>
  <div class="abs tap" style="left:405px;top:1158px;--d:3.0s"></div>''' + chip(560, 860, "Un de vos enseignants ?", 1.0, False, 30) + chip(560, 1240, "Accepter ✓", 3.2) + FICTIF,
 "attente": badge(4, "Pourquoi fermé ?") + tel("cap-code.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:770px;width:400px;height:133px;--d:0.6s"></div>
  <div class="abs coeur" style="left:640px;top:820px;--d:1.4s">🔒</div>''' + chip(560, 1000, "Protection", 4.0) + chip(560, 1130, "Seul le vrai directeur", 5.6, False, 30) + FICTIF,
 "deux": '''
  <div class="abs chip plein pop" style="left:200px;top:470px;font-size:46px;--d:0.2s">Votre école est vérifiée si :</div>
  <div class="abs compteur pop" style="left:120px;top:640px;--d:1.0s">2<small>enseignants</small></div>''' + chip(520, 700, "ont rejoint l’école", 1.8, False, 36) + chip(520, 830, "1 numéro WhatsApp chacun", 3.2, False, 30) + chip(400, 1030, "OU", 4.9, fs=52) + chip(150, 1190, "L’équipe Fichéo vérifie", 5.6, fs=40) + chip(250, 1320, "que vous êtes le directeur", 6.8, False, 36) + '''
  <div class="abs perso" style="left:800px;top:1300px;width:180px;height:342px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "verifiee": badge(5, "Vérifiée") + tel("cap-verifiee.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:925px;width:400px;height:77px;--d:0.5s"></div>
  <div class="abs cadre" style="left:110px;top:1008px;width:400px;height:139px;--d:2.0s"></div>
  <div class="abs tap" style="left:300px;top:1050px;--d:2.6s"></div>''' + chip(560, 880, "Ouvert ✓", 1.0) + chip(560, 1180, "Effectifs · moyennes", 3.2, False, 28) + chip(560, 1290, "Admis · ASER", 4.0, False, 28) + FICTIF,
 "rassurer": '''
  <div class="abs chip plein pop" style="left:170px;top:560px;font-size:46px;--d:0.3s">Le directeur voit :</div>''' + chip(180, 720, "✓ des chiffres", 1.0, False, 48) + chip(180, 880, "✗ les noms des élèves", 2.4, False, 48) + chip(180, 1040, "✗ leurs notes", 3.2, False, 48) + '''
  <div class="abs perso" style="left:420px;top:1200px;width:220px;height:418px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · DIRECTEURS")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Le code de votre école ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
