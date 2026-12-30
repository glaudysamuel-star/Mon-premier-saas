# Fabrique video.html (vidéo « Vos matières sont déjà prêtes ») : paragraphes de la voix off, sous-titres et scènes au même endroit.
# Même modèle que ../neuf-pays/. Sans voix : temps estimés. Avec la voix : DEBUTS = début et fin de chaque paragraphe
# (python3 ../aligner.py voix-off.mp3 VOIX.md), puis python3 gen.py. FB=1 → video-facebook.html (sans « lien dans la bio »).
# Fait vérifié dans public/app/notes.js (matieresParDefaut) le 30/12/2026 : hors Côte d'Ivoire, une classe reçoit d'office les matières
# ivoiriennes de son niveau (note maximale, moyenne sur 10 ou 20) ; « Mes matières » permet de renommer, retirer, ajouter.
import json, os
FB = os.environ.get("FB") == "1"
# Débuts et fins relevés sur la voix reçue le 30/12/2026 (aligner.py puis pauses)
DEBUTS = [(0.0, 6.25), (6.66, 11.04), (11.58, 17.59), (18.12, 25.16), (25.73, 32.28), (32.83, 44.98), (45.48, 53.42)]
FIXES = {6: [(45.48, 48.16), (48.56, 50.4), (50.4, 52.54), (52.84, 53.42)]}
if FB:  # voix-off-facebook.mp3 : la phrase « Pour faire l'essai… dans la bio » (48,30 à 52,75 s) est coupée
    DEBUTS = DEBUTS[:-1] + [(45.48, 48.97)]
    FIXES[6] = [(45.48, 48.16), (48.39, 48.97)]

P = [  # (texte lu par la voix, [sous-titres ; *mot* = surligné], scène)
 ("Enseignants du Sénégal, du Mali, du Burkina et d'ailleurs : vos matières sont déjà prêtes !",
  ["Enseignants du *Sénégal,*", "du *Mali,* du *Burkina*", "et d'ailleurs :", "vos matières sont *déjà prêtes !*"], "titre"),
 ("Avant, il fallait écrire toutes vos matières avant la première note. C'est fini.",
  ["Avant, il fallait *tout écrire*", "avant la première note.", "*C'est fini.*"], "avant"),
 ("Ouvrez Notes et moyennes : vos matières sont là, avec leur note maximale. Vous saisissez vos notes tout de suite.",
  ["Ouvrez *Notes et moyennes :*", "vos matières *sont là,*", "avec leur *note maximale.*", "Vous saisissez vos notes *tout de suite.*"], "pretes"),
 ("Une matière s'appelle autrement chez vous ? Renommez-la. Il en manque une ? Ajoutez-la, en un geste.",
  ["Une matière s'appelle autrement ?", "*Renommez-la.*", "Il en manque une ?", "*Ajoutez-la,* en un geste."], "modifier"),
 ("Fichéo calcule les totaux, les moyennes et les rangs, puis imprime les bulletins avec l'en-tête de votre pays.",
  ["Fichéo calcule *les totaux,*", "*les moyennes* et *les rangs,*", "puis imprime *les bulletins*", "avec l'en-tête *de votre pays.*"], "bulletin"),
 ("Et Fichéo se construit avec vous ! Dans Notes et moyennes, touchez « Écrire sur WhatsApp ». Envoyez la photo d'une fiche que vous utilisez, le nom de vos matières ou toute autre idée : nous l'ajouterons.",
  ["Et Fichéo se construit *avec vous !*", "Dans Notes et moyennes, touchez", "*« Écrire sur WhatsApp ».*", "Envoyez *la photo d'une fiche,*", "*le nom de vos matières*", "ou toute autre idée :", "*nous l'ajouterons.*"], "ecrire"),
 ("Fichéo, toute l'école dans un seul outil. Pour faire l'essai gratuit de quatorze jours, il suffit de cliquer sur le lien dans la bio. Et abonnez-vous !",
  ["Fichéo, toute l’école dans un *seul outil.*", "*Essai gratuit de 14 jours* :", "cliquez sur *le lien dans la bio.*", "Et *abonnez-vous !*"], "fin"),
]
if FB:
    P[-1] = ("Fichéo, toute l'école dans un seul outil. Et abonnez-vous !", ["Fichéo, toute l’école dans un *seul outil.*", "Et *abonnez-vous !*"], "fin")

# Drapeaux dessinés ici (viewBox 3 × 2), couleurs officielles
def etoile(cx, cy, r, c):
    import math
    pts = " ".join(f"{cx + r * (1 if i % 2 == 0 else .4) * math.sin(i * math.pi / 5):.3f},{cy - r * (1 if i % 2 == 0 else .4) * math.cos(i * math.pi / 5):.3f}" for i in range(10))
    return f'<polygon points="{pts}" fill="{c}"/>'
def v3(a, b, c): return f'<rect width="1" height="2" fill="{a}"/><rect x="1" width="1" height="2" fill="{b}"/><rect x="2" width="1" height="2" fill="{c}"/>'
def h3(a, b, c): return f'<rect width="3" height=".667" fill="{a}"/><rect y=".667" width="3" height=".667" fill="{b}"/><rect y="1.333" width="3" height=".667" fill="{c}"/>'
DRAPEAUX = {
 "Côte d’Ivoire": v3("#F77F00", "#FFFFFF", "#009E60"),
 "Burkina Faso": '<rect width="3" height="1" fill="#EF2B2D"/><rect y="1" width="3" height="1" fill="#009E49"/>' + etoile(1.5, 1, .33, "#FCD116"),
 "Bénin": '<rect width="3" height="2" fill="#E8112D"/><rect width="3" height="1" fill="#FCD116"/><rect width="1.2" height="2" fill="#008751"/>',
 "Gabon": h3("#009E60", "#FCD116", "#3A75C4"),
 "Mali": v3("#14B53A", "#FCD116", "#CE1126"),
 "Sénégal": v3("#00853F", "#FDEF42", "#E31B23") + etoile(1.5, 1, .3, "#00853F"),
 "Cameroun": v3("#007A5E", "#CE1126", "#FCD116") + etoile(1.5, 1, .3, "#FCD116"),
 "Togo": "".join(f'<rect y="{i * .4}" width="3" height=".4" fill="{"#006A4E" if i % 2 == 0 else "#FFCE00"}"/>' for i in range(5)) + '<rect width="1.2" height="1.2" fill="#D21034"/>' + etoile(.6, .6, .36, "#FFFFFF"),
 "Niger": h3("#E05206", "#FFFFFF", "#0DB02B") + '<circle cx="1.5" cy="1" r=".24" fill="#E05206"/>',
}
def drapeau(nom, x, y, w, d, nomme=True):
    t = f'<div class="nomdr">{nom}</div>' if nomme else ""
    return f'<div class="abs dr pop" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><svg viewBox="0 0 3 2" style="width:{w}px;height:{round(w * 2 / 3)}px">{DRAPEAUX[nom]}</svg>{t}</div>'
def tel(img, x, y, d, anim="in"): return f'<div class="abs tel {anim}" style="left:{x}px;top:{y}px;--d:{d}s"><div class="ecran"><img src="{img}" alt=""></div></div>'
FICTIF = '<div class="abs fictif in" style="left:0;right:0;text-align:center;top:1590px;--d:0.6s">Exemple fictif</div>'
def chip(x, y, txt, d, plein=True, fs=32): return f'<div class="abs chip{" plein" if plein else ""} pop" style="left:{x}px;top:{y}px;font-size:{fs}px;--d:{d}s">{txt}</div>'
def feuille(img, x, y, w, d): return f'<div class="abs feuille in" style="left:{x}px;top:{y}px;width:{w}px;--d:{d}s"><img src="{img}" alt=""></div>'
def PERSO(x, y, w, d): return f'<div class="abs perso" style="left:{x}px;top:{y}px;width:{w}px;height:{round(w * 1.9)}px;--d:{d}s"><svg><use href="#perso"/></svg></div>'
PAYS8 = [n for n in DRAPEAUX if n != "Côte d’Ivoire"]
FIN_ESSAI = "" if FB else '<div class="sous-fin in" style="--d:1.6s;font-size:46px;line-height:1.3;color:var(--encre)">Essai gratuit de 14 jours :<br><b>lien dans la bio</b></div>'
SCENES = {
 "titre": '<div class="abs grand-q" style="top:470px;--d:0.2s">Vos matières<br>sont <span>déjà prêtes</span></div>'
   + "".join(drapeau(n, 150 + (i % 4) * 205, 880 + (i // 4) * 190, 160, round(0.9 + i * 0.25, 2), False) for i, n in enumerate(PAYS8))
   + PERSO(430, 1260, 200, 0.6),
 "avant": '<div class="abs carte-cmp ko in" style="left:110px;top:560px;--d:0.2s"><b>Avant</b><span>Matière 1…</span><span>Matière 2…</span><span>Matière 3…</span><em>Tout écrire d’abord</em></div>'
   + '<div class="abs carte-cmp ok in" style="left:540px;top:900px;--d:2.6s"><b>Maintenant</b><span>Matières prêtes ✓</span><span>Notes tout de suite ✓</span><em>C’est fini !</em></div>',
 "pretes": tel("cap-pretes.png", 90, 640, 0.15) + chip(560, 760, "Déjà prêtes ✓", 0.8, fs=36) + chip(560, 900, "Note maximale ✓", 2.6, False, fs=30) + chip(560, 1040, "Notes tout de suite", 4.4, fs=30) + FICTIF,
 "modifier": tel("cap-modifier.png", 90, 640, 0.15) + chip(560, 780, "✏️ Renommer", 0.8, fs=36) + chip(560, 930, "➕ Ajouter", 3.2, fs=36) + chip(560, 1080, "Retirer, changer le maximum", 4.4, False, fs=26) + FICTIF,
 "bulletin": tel("cap-notes.png", 40, 540, 0.15) + feuille("cap-bulletin-feuille.png", 470, 620, 560, 3.2) + chip(80, 1430, "Totaux · Moyennes · Rangs ✓", 1.2, fs=34) + chip(300, 1535, "En-tête de votre pays", 4.4, False, fs=30),
 "ecrire": tel("cap-ecrire.png", 90, 640, 0.15) + chip(560, 760, "Écrivez à Fichéo", 1.6, fs=34) + chip(560, 900, "📄 Vos fiches", 6.2, False, fs=32) + chip(560, 1030, "📚 Vos matières", 8.4, False, fs=32) + chip(560, 1160, "💡 Vos idées", 10.2, False, fs=32) + FICTIF,
 "fin": '<div class="abs final"><img class="pop" src="../../../public/logo/ficheo-logo-couleur.svg" alt="Fichéo" style="--d:0.13s">'
   + '<div class="slogan in" style="--d:0.39s">Toute l’école<br>dans un seul outil</div>' + FIN_ESSAI
   + f'<div class="abonne pop" style="--d:{3.0 if FB else 7.9}s">🔔 Abonnez-vous !</div></div>',
}

# Temps de chaque paragraphe
if DEBUTS: T = DEBUTS
else:
    T = []; t = 0.3
    for voix, _, _ in P:
        d = len(voix) / 14.5; T.append((round(t, 2), round(t + d, 2))); t += d + 0.55
FIN = round(T[-1][1] + (1.6 if DEBUTS else 0.6), 2)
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
haut = haut.replace("</style>", """.feuille { background: #fff; padding: 14px; border-radius: 18px; box-shadow: 0 24px 50px rgba(22,27,51,.22); }
.feuille img { display: block; width: 100%; }
.fictif { font-size: 26px; }
.dr { text-align: center; }
.dr svg { display: block; border-radius: 12px; box-shadow: 0 12px 28px rgba(22,27,51,.20); }
.nomdr { margin-top: 14px; font-family: PJS; font-weight: 800; font-size: 34px; color: var(--encre); white-space: nowrap; }
.carte-cmp { width: 430px; padding: 30px 28px; border-radius: 30px; background: #fff; border: 6px solid; display: flex; flex-direction: column; gap: 14px; font-family: PJS; box-shadow: 0 16px 30px rgba(22,27,51,.12); }
.carte-cmp b { font-size: 42px; font-weight: 800; color: var(--encre); }
.carte-cmp span { font-size: 34px; font-weight: 700; color: var(--texte); }
.carte-cmp em { font-style: normal; font-size: 32px; font-weight: 800; padding: 10px 14px; border-radius: 16px; text-align: center; }
.carte-cmp.ok { border-color: #1F9D55; } .carte-cmp.ok em { background: #1F9D55; color: #fff; }
.carte-cmp.ko { border-color: var(--rouge); } .carte-cmp.ko em { background: var(--rouge); color: #fff; } .carte-cmp.ko span { text-decoration: line-through; opacity: .6; }
</style>""", 1)
haut = haut.replace("TUTORIEL · COMMENT MARCHE FICHÉO", "FICHÉO · VOS MATIÈRES SONT PRÊTES")
haut = haut.replace("Tutoriel « Comment marche Fichéo » (5 étapes). Rendu : node rendu.js (voir LISEZMOI.md). Même modèle que ../aida-parrainage/.",
                    "Vidéo « Vos matières sont déjà prêtes ». FABRIQUÉE par gen.py : ne pas modifier à la main.")
script = modele[modele.index("<script>"):]
script = script[:script.index("const SOUS")] + "const SOUS = " + json.dumps(sous, ensure_ascii=False) + f";\nconst FIN = {FIN};\n" + script[script.index("const racine"):]
script = script.replace("fadeIn .2s ${t - 0.15}s both, fadeOut .2s ${f - 0.05}s both", "fadeIn .15s ${t - 0.02}s both, fadeOut .15s ${f - 0.17}s both")
open("video-facebook.html" if FB else "video.html", "w", encoding="utf-8").write(haut + scenes + "\n\n" + script)
print("ok", "video-facebook.html" if FB else "video.html", FIN, "s ; scènes :", bornes[:-1])
