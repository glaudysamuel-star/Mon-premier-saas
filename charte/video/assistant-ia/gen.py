# Fabrique video.html (tutoriel « L'assistant Fichéo : poser une question ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Sans voix : temps estimés sur la longueur du texte (14,5 caractères par seconde, pause de 0,55 s).
# Avec la voix : remplir DEBUTS (début et fin de chaque paragraphe, relevés avec silencedetect), puis python3 gen.py.
import json
DEBUTS = [(0.0, 4.13), (4.61, 7.65), (8.08, 10.07), (10.69, 17.41), (17.77, 22.93), (23.39, 27.57), (28.05, 32.82), (33.30, 35.93), (36.37, 48.65), (49.12, 52.10)]  # voix MiniMax reçue le 20/12/2026 (52,3 s)
FIXES = {}

P = [  # (texte lu par la voix, [sous-titres de 2 lignes au plus ; *mot* = surligné], scène)
 ("Une question sur Fichéo ? L'assistant vous répond tout de suite, jour et nuit.",
  ["Une question sur Fichéo ?", "L'*assistant* vous répond *tout de suite,*", "*jour et nuit.*"], "intro"),
 ("Sur chaque écran, touchez le bouton Aide, en bas à droite.",
  ["Sur chaque écran, touchez le bouton", "« *Aide* », en bas à droite."], "bouton"),
 ("Touchez une question toute prête, ou écrivez la vôtre.",
  ["Touchez une *question toute prête,*", "ou *écrivez la vôtre.*"], "vide"),
 ("Par exemple : comment imprimer une fiche depuis mon téléphone ? Puis touchez Envoyer.",
  ["Par exemple : *comment imprimer une fiche*", "*depuis mon téléphone ?*", "Puis touchez « *Envoyer* »."], "question"),
 ("L'assistant répond en quelques secondes, en français simple. Vous pouvez continuer la conversation.",
  ["L'assistant répond *en quelques secondes,*", "*en français simple.*", "Vous pouvez *continuer la conversation.*"], "reponse"),
 ("Vingt questions par jour, pour tous les comptes, même pendant l'essai gratuit.",
  ["*20 questions par jour,*", "pour *tous les comptes,*", "même pendant l'*essai gratuit.*"], "limite"),
 ("Pour un paiement ou un problème de compte, touchez Parler à l'équipe sur WhatsApp.",
  ["Pour un *paiement* ou un *problème de compte,*", "touchez « *Parler à l'équipe sur WhatsApp* »."], "equipe"),
 ("L'assistant est aussi dans Mon compte : Poser une question.",
  ["L'assistant est aussi dans *Mon compte* :", "« *Poser une question* »."], "compte"),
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
  <div class="abs grand-q" style="top:520px;--d:0.2s">Une <span>question</span> ?</div>
  <div class="abs perso" style="left:390px;top:980px;width:280px;height:532px;--d:0.6s"><svg><use href="#perso"/></svg></div>
  <div class="abs coeur" style="left:230px;top:1100px;--d:1.2s">💬</div>
  <div class="abs coeur" style="left:740px;top:1080px;--d:2.0s">⚡</div>
  <div class="abs coeur" style="left:750px;top:1330px;--d:2.8s">🌙</div>''',
 "bouton": badge(1, "Aide") + tel("cap-accueil.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:390px;top:1448px;width:118px;height:66px;--d:0.8s"></div>
  <div class="abs tap" style="left:430px;top:1460px;--d:1.4s"></div>''' + chip(560, 900, "Sur chaque écran", 1.0) + chip(560, 1040, "En bas à droite", 2.0, False) + FICTIF,
 "vide": badge(2, "Choisir") + tel("cap-vide.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:128px;top:1036px;width:318px;height:250px;--d:0.6s"></div>''' + chip(560, 980, "Question toute prête", 0.9, fs=30) + chip(560, 1120, "ou la vôtre", 2.2, False) + FICTIF,
 "question": badge(3, "Envoyer") + tel("cap-question.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:1300px;width:400px;height:92px;--d:0.6s"></div>
  <div class="abs cadre" style="left:385px;top:1402px;width:114px;height:56px;--d:5.4s"></div>
  <div class="abs tap" style="left:420px;top:1410px;--d:5.9s"></div>''' + FICTIF,
 "reponse": badge(4, "Réponse") + tel("cap-reponse.png", 90, 660, 0.15) + chip(560, 900, "En quelques secondes", 1.0, fs=30) + chip(560, 1040, "En français simple", 2.2, False, 30) + chip(560, 1180, "On continue ?", 4.0, False, 30) + '<div class="abs fictif in" style="left:100px;top:1540px;--d:0.6s">Exemple de réponse</div>',
 "limite": '''
  <div class="abs compteur pop" style="left:300px;top:560px;--d:0.3s">20<small>questions par jour</small></div>''' + chip(250, 980, "Tous les comptes ✓", 1.6, fs=44) + chip(220, 1120, "Même en essai gratuit ✓", 2.8, False, 44) + '''
  <div class="abs perso" style="left:430px;top:1260px;width:200px;height:380px;--d:0.6s"><svg><use href="#perso"/></svg></div>''',
 "equipe": badge(5, "L’équipe") + tel("cap-bas.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:108px;top:1328px;width:404px;height:64px;--d:2.2s"></div>
  <div class="abs tap" style="left:290px;top:1335px;--d:2.8s"></div>''' + chip(560, 900, "Paiement", 0.8, False) + chip(560, 1020, "Compte", 1.4, False) + chip(560, 1160, "WhatsApp ✓", 2.6) + FICTIF,
 "compte": badge(6, "Mon compte") + tel("cap-compte.png", 90, 660, 0.15) + '''
  <div class="abs cadre" style="left:110px;top:990px;width:398px;height:160px;--d:1.4s"></div>''' + chip(560, 1000, "Poser une question", 1.8, fs=30) + FICTIF,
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
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "TUTORIEL · L’ASSISTANT FICHÉO")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Tutoriel « L\'assistant Fichéo ». FABRIQUÉE par gen.py : ne pas modifier à la main. Même modèle que ../comment-ca-marche/.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
# Sous-titres : pas de chevauchement entre deux morceaux qui se suivent (l'un s'efface avant que l'autre apparaisse)
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok video.html", FIN, "s ; scènes :", bornes[:-1])
