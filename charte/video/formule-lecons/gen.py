# Fabrique video.html (tutoriel « La formule Fiches de leçon + IA ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
# Voix reçue le 20/12/2026 (61,5 s) : débuts et fins relevés avec silencedetect (-35 dB, 0,2 s) ; les pauses internes tombent sur les virgules du texte
DEBUTS = [(0.05, 4.80), (5.28, 10.39), (10.85, 13.22), (13.69, 16.02), (16.51, 23.55), (24.04, 31.40), (31.96, 35.31), (35.80, 39.64), (40.21, 46.18), (46.64, 58.70), (58.93, 61.25)]
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Fiches de leçon plus IA : la formule pour vos fiches de leçon du CM1 et du CM2.",
  ["*Fiches de leçon + IA* :", "la formule pour vos fiches de leçon", "du *CM1* et du *CM2.*"], "intro"),
 ("À partir du 7 janvier, les fiches de leçon et l'aide par l'IA ont leur propre formule, au mois.",
  ["À partir du *7 janvier,*", "les fiches de leçon et l'aide par l'IA", "ont leur *propre formule,* au mois."], "date"),
 ("Sur une fiche de leçon, touchez Débloquer l'impression.",
  ["Sur une fiche de leçon,", "touchez « *Débloquer l'impression* »."], "verrou"),
 ("Choisissez Fiches de leçon plus IA.",
  ["Choisissez « *Fiches de leçon + IA* »."], "offres"),
 ("Payez avec Wave, Orange Money, MTN MoMo, Moov Money ou par carte. Pas de prélèvement automatique : vous renouvelez quand vous voulez.",
  ["Payez avec *Wave, Orange Money,*", "*MTN MoMo, Moov Money* ou par carte.", "*Pas de prélèvement automatique* :", "vous renouvelez quand vous voulez."], "payer"),
 ("Pendant trente jours, imprimez toutes vos fiches de leçon sans limite, et faites-les remplir par l'IA : cinq propositions par jour.",
  ["Pendant *30 jours,* imprimez toutes vos", "fiches de leçon *sans limite,*", "et faites-les remplir par l'IA :", "*cinq propositions* par jour."], "libre"),
 ("Besoin d'une seule fiche ? Prenez une fiche de leçon à l'unité.",
  ["Besoin d'une *seule fiche* ?", "Prenez une fiche de leçon *à l'unité.*"], "unite"),
 ("Pendant l'essai gratuit, imprimez une fiche de leçon par matière, pour essayer.",
  ["Pendant l'*essai gratuit,*", "imprimez *une fiche de leçon par matière,*", "pour essayer."], "essai"),
 ("Abonné à l'année avant le 7 janvier ? Vous gardez les fiches de leçon et l'IA jusqu'au 31 août.",
  ["Abonné à l'année *avant le 7 janvier* ?", "Vous *gardez* les fiches de leçon et l'IA", "jusqu'au *31 août.*"], "fondateurs"),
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
  <div class="abs cadre" style="left:110px;top:903px;width:360px;height:62px;--d:0.8s"></div>''' + tel("cap-ia.png", 90, 660, 3.7) + '''
  <div class="abs chip plein pop" style="left:580px;top:800px;font-size:32px;--d:1.2s">Sans limite ✓</div>
  <div class="abs chip plein pop" style="left:580px;top:960px;font-size:32px;--d:4.0s">Aide par l'IA ✓</div>
  <div class="abs rond pop" style="left:600px;top:1120px;--d:5.8s"><div><b>5</b><span>par jour</span></div></div>''' + FICTIF,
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · FICHES DE LEÇON + IA")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « Fiches de leçon + IA ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
