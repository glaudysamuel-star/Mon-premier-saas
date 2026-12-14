# Bande son d'une vidéo de navigation : voix off (MiniMax) + musique marimba + un son à chaque toucher.
# Les moments des touchers viennent de marques-<video>.json (écrit pendant l'enregistrement de la vidéo).
# Utilisation : python3 montage.py VOIX.mp3 classe|aser2|plan2|reflex2|dictee|dicteeliste|installer|installeriphone [VOIX-ENSEIGNANTE.mp3]  → videos/navigation-…-voix.mp4 (vidéo + voix + musique + sons)
import numpy as np, wave, json, subprocess, sys, os

SR = 44100
nom = sys.argv[2]
voix_src, marques = sys.argv[1], json.load(open(f"marques-{nom}.json"))
# Si l'enregistrement contient une marque « debut », la vidéo finale commence là : toutes les marques sont décalées
DEBUT = next((x["t"] for x in marques["marques"] if x["k"] == "debut"), 0.0)
M = [{"k": x["k"], "t": x["t"] - DEBUT} for x in marques["marques"]]
marques["duree"] -= DEBUT
VOIX = {"pres": voix_src, "ens": sys.argv[3] if len(sys.argv) > 3 else None}   # présentatrice, et enseignante qui dicte (vidéo dictée)
def quand(k, n=0): return [x["t"] for x in M if x["k"] == k][n]
def apres(t0, k="tap", n=0): return [x["t"] for x in M if x["k"] == k and x["t"] >= t0][n]

# Image de fin de toutes les vidéos : le visuel vertical publicite/statut-whatsapp.jpg (photo, logo, slogan),
# avec un léger zoom avant. Elle reste FIN_DUREE secondes ; FONDU = fondu enchaîné depuis l'application.
FIN_IMAGE, FIN_DUREE, FONDU = "publicite/statut-whatsapp.jpg", 5.0, 0.5

if nom == "classe":
    # Voix « Female Anchor » du 14/12/2026 (19,9 s) : (début, fin) dans le fichier, moment dans la vidéo
    SORTIE, IMAGE_FIN = "videos/navigation-classe-voix.mp4", True
    PROLONGE = apres(quand("retour")) + 1.3   # on voit « Mes classes » avec les deux classes, puis l'image de fin
    DEBUT_FIN = PROLONGE - FONDU
    PLACEMENT = [
        ((0.15, 1.06), 0.4),                                  # « Une nouvelle classe ? »
        ((1.82, 2.86), apres(quand("nouvelle")) - 1.15),      # « Touchez “Nouvelle classe”. »  (finit juste avant le toucher)
        ((3.30, 4.68), apres(quand("nouvelle")) + 0.35),      # « Votre nom est déjà là. »
        ((5.32, 8.00), quand("ecrire") + 0.35),               # « Écrivez la classe, l'école et l'inspection. »
        ((8.38, 9.81), apres(quand("coller")) - 0.9),         # « Vous avez déjà la liste de vos élèves ? »
        ((10.22, 11.00), quand("colle")),                     # « Collez-la d'un seul coup. »
        ((11.46, 13.24), apres(quand("ajout")) + 0.35),       # « Fichéo reconnaît les garçons et les filles. »
        ((13.54, 15.60), quand("defile") + 0.25),             # « Votre classe est prête pour toutes vos fiches. »
        ((16.04, 16.58), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. »  (sur l'image de fin)
        ((17.42, 18.39), None),                               # « Vos fiches PNAPAS, »
        ((18.78, 19.74), None),                               # « prêtes en quelques minutes. »
    ]
elif nom == "dictee":
    # Présentatrice « Female Anchor » (17,0 s) et enseignante « Manibe » (9,6 s) du 14/12/2026
    SORTIE, IMAGE_FIN = "videos/dictee-vocale-voix.mp4", True
    PROLONGE = quand("loupe") + 3.8
    DEBUT_FIN = PROLONGE - FONDU
    PLACEMENT = [
        ((0.15, 2.74), quand("debut") + 0.3),                 # « Vous n'aimez pas écrire sur le téléphone ? Parlez ! »
        ((3.17, 5.92), quand("case0") - 0.2),                 # « Touchez une case, puis le micro de votre clavier. »
        ((0.14, 3.28), quand("dicte0") - 0.25, "ens"),        # enseignante : « Les élèves ont chanté la comptine… »
        ((6.38, 7.34), quand("fin0") + 0.15),                 # « Le texte s'écrit tout seul. »
        ((8.00, 9.80), quand("case1")),                       # « Case suivante : même geste. »
        ((3.69, 6.30), quand("dicte1") - 0.25, "ens"),        # enseignante : « Quelques élèves arrivent en retard… »
        ((6.73, 9.38), quand("dicte2") - 0.25, "ens"),        # enseignante : « Commencer la routine à l'heure… »
        ((10.25, 12.87), quand("zoom") + 0.3),                # « Et voilà : vos phrases sont déjà sur la fiche officielle. »
        ((13.34, 16.78), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. »
    ]
elif nom == "dicteeliste":
    # Présentatrice « Female Anchor » (22,0 s) et enseignante « Manibe » (9,8 s, les 5 noms) du 14/12/2026
    SORTIE, IMAGE_FIN = "videos/dictee-liste-voix.mp4", True
    PROLONGE = apres(quand("ajout")) + 3.5
    DEBUT_FIN = PROLONGE - FONDU
    PLACEMENT = [
        ((0.14, 3.99), quand("debut") + 0.3),                 # « Recopier la liste de vos élèves ? Pas besoin d'écrire. »
        ((4.43, 8.04), apres(quand("coller")) - 0.95),        # « Touchez “Coller une liste”, puis le micro. »
        ((8.71, 11.48), apres(quand("mic0")) + 0.35),         # « Dites le nom, puis fille ou garçon. »
        ((0.10, 1.55), quand("dicte0") - 0.2, "ens"),         # « Adjoua Grâce, fille. »
        ((12.02, 14.31), quand("fin0") + 0.2),                # « Touchez “Entrée” pour passer au suivant. »
        ((1.95, 3.90), quand("dicte1") - 0.2, "ens"),         # « Konan Brice, garçon. »
        ((4.30, 5.60), quand("dicte2") - 0.2, "ens"),         # « Diomandé Awa, fille. »
        ((6.00, 7.45), quand("dicte3") - 0.2, "ens"),         # « Kouamé Didier, garçon. »
        ((7.80, 9.65), quand("dicte4") - 0.2, "ens"),         # « Gnahoré Esther, fille. »
        ((14.72, 16.54), apres(quand("ajout")) + 0.3),        # « Fichéo reconnaît les filles et les garçons. »
        ((16.97, 17.86), apres(quand("ajout")) + 2.3),        # « Votre classe est prête. »
        ((18.32, 21.82), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. »
    ]
elif nom == "installer":
    # Voix « Female Anchor » du 14/12/2026 (20,2 s), version Android
    SORTIE, IMAGE_FIN = "videos/installer-android-voix.mp4", True
    PROLONGE = quand("app") + 2.4
    DEBUT_FIN = PROLONGE - FONDU
    PLACEMENT = [
        ((0.13, 3.30), quand("debut") + 0.3),                 # « Installez Fichéo sur votre téléphone, sans passer par le Play Store. »
        ((3.74, 7.84), apres(quand("bouton")) - 1.2),         # « Touchez “Installer Fichéo”, puis “Installer”. »
        ((8.20, 11.16), quand("icone") - 0.4),                # « L'icône Fichéo apparaît sur votre écran d'accueil. »
        ((12.56, 15.45), apres(quand("ouvre")) - 0.25),       # « Un seul toucher, et vos fiches s'ouvrent, même sans réseau. »
        ((15.89, 19.95), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. »
    ]
elif nom == "installeriphone":
    # Voix « Female Anchor » du 14/12/2026 (25,6 s), version iPhone. Chaque « Touchez … » finit au moment du toucher.
    SORTIE, IMAGE_FIN = "videos/installer-iphone-voix.mp4", True
    PROLONGE = quand("app") + 2.4
    DEBUT_FIN = PROLONGE - FONDU
    PLACEMENT = [
        ((0.15, 3.65), quand("debut") + 0.3),                 # « Sur iPhone, installez Fichéo en quelques secondes. »
        ((4.06, 7.75), apres(quand("bouton")) - 1.94),        # « Touchez “Installer Fichéo” : Fichéo vous montre les gestes. »
        ((8.14, 9.80), apres(quand("partager")) - 1.56),      # « Touchez Partager, »
        ((10.38, 11.94), apres(quand("surecran")) - 1.46),    # « puis “Sur l'écran d'accueil”. »
        ((12.36, 13.92), apres(quand("ajouter")) - 1.46),     # « Touchez “Ajouter”. »
        ((14.69, 16.91), quand("icone") - 0.3),               # « L'icône Fichéo est sur votre écran d'accueil. »
        ((17.36, 20.61), apres(quand("ouvre")) - 0.2),        # « Un seul toucher, et vos fiches s'ouvrent, même sans réseau. »
        ((21.04, 25.32), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. »
    ]
elif nom == "plan2":
    # Voix « Female Anchor » du 14/12/2026 (28,6 s), 7 phrases
    SORTIE, IMAGE_FIN = "videos/navigation-plan-voix.mp4", True
    PROLONGE = quand("p6") + 3.6
    DEBUT_FIN = PROLONGE - FONDU
    PLACEMENT = [
        ((0.15, 3.87), 0.6),                                  # « Votre plan de session de la semaine, directement sur votre téléphone. »
        ((4.33, 8.49), apres(quand("p2"))),                   # « Ouvrez la semaine : le niveau, les dates et les objectifs sont déjà là. »
        ((8.90, 14.75), quand("p3") + 0.1),                   # « Chaque jour, deux séances : objectifs, activités, stratégie, matériel et durée. »
        ((15.23, 18.66), quand("p4") + 0.1),                  # « Une remarque à ajouter ? Écrivez-la, tout est enregistré. »
        ((19.12, 20.27), quand("p5") + 0.1),                  # « Touchez “Fiche à imprimer”… »
        ((20.70, 23.87), quand("p6") + 0.15),                 # « … et votre plan apparaît sur le modèle officiel, prêt à imprimer. »
        ((24.33, 28.41), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. »
    ]
elif nom == "reflex2":
    # Voix « Female Anchor » du 14/12/2026 (28,1 s), 7 phrases
    SORTIE, IMAGE_FIN = "videos/navigation-reflexion-voix.mp4", True
    PROLONGE = quand("p6") + 3.95
    DEBUT_FIN = PROLONGE - FONDU
    PLACEMENT = [
        ((0.13, 2.47), 0.6),                                  # « Vendredi soir, place à la fiche de réflexion. »
        ((2.87, 6.98), apres(quand("p2"))),                   # « L'en-tête est déjà rempli : votre nom, votre classe, votre inspection. »
        ((7.39, 13.80), quand("p3") + 0.1),                   # « Pour chaque rubrique, trois cases : … et vos suggestions. »
        ((14.18, 17.63), quand("p4") + 0.1),                  # « Quelques mots suffisent. Tout est enregistré au fur et à mesure. »
        ((18.06, 20.03), quand("p5") + 0.2),                  # « Touchez “Fiche à imprimer”… »
        ((20.41, 24.09), quand("p6") + 0.15),                 # « … et votre fiche de réflexion apparaît sur le modèle officiel. »
        ((24.50, 27.96), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. »
    ]
elif nom == "aser2":
    # Voix « Female Anchor » du 14/12/2026 (28,0 s), 7 phrases
    SORTIE, IMAGE_FIN = "videos/navigation-aser-voix.mp4", True
    PROLONGE = quand("p6") + 2.3          # la vidéo de l'application s'arrête ici (dernière image prolongée si besoin)
    DEBUT_FIN = PROLONGE - FONDU          # début de l'image de fin dans le montage
    PLACEMENT = [
        ((0.15, 3.92), 0.6),                                  # « Le test ASER, sans papier ni calcul. »
        ((4.35, 5.29), quand("p2")),                          # « Choisissez la période, »  (on touche « Fin »)
        ((5.79, 6.89), apres(quand("p2"), n=1) - 1.0),        # « puis commencez le test. »
        ((7.36, 13.81), quand("p3") + 0.1),                   # « Pour chaque élève, touchez simplement le niveau atteint… »
        ((14.43, 15.33), quand("p4") + 0.05),                 # « Élève suivant… »
        ((15.90, 18.96), apres(quand("p4"), n=3) + 0.3),      # « et ainsi de suite, au rythme de la classe. »  (3e élève)
        ((19.29, 22.23), quand("p5") + 0.1),                  # « Fichéo compte tout seul les résultats, niveau par niveau. »
        ((22.86, 24.71), quand("p6") + 0.1),                  # « Et vous voyez tout de suite qui a progressé. »
        ((25.36, 27.84), DEBUT_FIN + FONDU + 0.3),            # « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. »
    ]
PAUSE_MAX = 0.5   # les pauses naturelles trop longues sont raccourcies
MARGE = 0.06
EGALISEUR = "highpass=f=90,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1.2:g=3,equalizer=f=10000:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=5:release=120"

def lire(nom):
    w = wave.open(nom); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    return x.reshape(-1, 2).mean(axis=1) if w.getnchannels() == 2 else x
def ecrire(nom, x):
    x = x / max(1e-9, np.abs(x).max()) * 0.89; st = np.stack([x, x], axis=1)
    with wave.open(nom, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())

# ---------- Voix ----------
morceaux, fin_prec, b_prec = [], 0.0, None
for (a, b), t, *qui in PLACEMENT:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(max(0, a - MARGE)), "-to", str(b + MARGE), "-i", VOIX[qui[0] if qui else "pres"],
                    "-ac", "1", "-ar", str(SR), "-af", EGALISEUR, "_m.wav"], check=True)
    x = lire("_m.wav"); os.remove("_m.wav")
    f = int(0.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    if t is None: t = fin_prec + min(a - b_prec, PAUSE_MAX)
    t = max(t, fin_prec + 0.15)  # jamais deux phrases l'une sur l'autre
    morceaux.append((t, x)); fin_prec = t + (b - a); b_prec = b
    print(f"{t:6.2f} s → {fin_prec:6.2f} s")
DUREE = max(DEBUT_FIN + FIN_DUREE, fin_prec + 1.5) if IMAGE_FIN else max(marques["duree"], fin_prec + 1.6)
voix = np.zeros(int(DUREE * SR))
for t, x in morceaux:
    i = int((t - MARGE) * SR); voix[i:i + len(x)] += x[: len(voix) - i]

# ---------- Sons ----------
rng = np.random.default_rng(7)
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return e
def poser(piste, son, debut, gain=1.0):
    i = int(debut * SR); j = min(len(piste), i + len(son)); piste[i:j] += son[: j - i] * gain
def passe_bas(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def bruit(d): return rng.uniform(-1, 1, int(d * SR))
def clic(f=2200, d=0.03): t = t_(d); return np.sin(2 * np.pi * f * t) * env(len(t), 0.001, 0.006)
def pop(f0=500, f1=900, d=0.12):
    t = t_(d); ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / SR; return np.sin(ph) * env(len(t), 0.002, 0.03)
def cloche(f, d=1.2, g=1.0):
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 10)
    return s * env(len(t), 0.002, 0.45) * g
def touche(): return clic(1500, 0.06) * 0.6 + pop(900, 1300, 0.06) * 0.5
def frappe():  # touche du clavier, très légère
    d = 0.03; x = passe_bas(bruit(d), 6); x /= np.abs(x).max(); return x * env(int(d * SR), 0.001, 0.006) * 0.5 + clic(rng.uniform(2600, 3200), d) * 0.3
def souffle(d=0.6):
    n = int(d * SR); x = passe_bas(passe_bas(bruit(d), 30), 30); x /= np.abs(x).max(); return x * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.6

fx = np.zeros(len(voix))
for x in M:
    if x["k"] == "tap": poser(fx, touche(), x["t"] + 0.01, 0.75)
    if x["k"] == "key": poser(fx, frappe(), x["t"] + 0.01, 0.22)
if nom == "classe":
    poser(fx, pop(500, 1000, 0.14), quand("colle") + 0.02, 0.55)                                    # la liste se colle
    for i, f in enumerate((783.99, 1046.5, 1318.5)): poser(fx, cloche(f, 1.0, 0.35), apres(quand("ajout")) + 0.25 + i * 0.07)  # élèves ajoutés
    poser(fx, souffle(0.7), quand("defile"), 0.25)
elif nom in ("dictee", "dicteeliste"):
    for x in M:
        if x["k"].startswith("mic"): poser(fx, pop(600, 1200, 0.1), x["t"] + 0.12, 0.45); poser(fx, cloche(1318.5, 0.5, 0.25), x["t"] + 0.2)   # le micro s'allume
        if x["k"].startswith("fin"): poser(fx, pop(1100, 700, 0.08), x["t"] + 0.45, 0.3)                                                    # le micro s'éteint
    if nom == "dicteeliste":
        for i, f in enumerate((783.99, 1046.5, 1318.5)): poser(fx, cloche(f, 1.0, 0.35), apres(quand("ajout")) + 0.25 + i * 0.07)  # élèves ajoutés
    else:
      poser(fx, souffle(0.8), quand("zoom"), 0.3)
      for i, f in enumerate((783.99, 1046.5, 1318.5)): poser(fx, cloche(f, 1.0, 0.3), quand("loupe") + 0.2 + i * 0.07)  # gros plan sur la ligne dictée
elif nom in ("installer", "installeriphone"):
    fait = apres(quand("installe")) if nom == "installer" else apres(quand("ajouter"))
    for i, f in enumerate((783.99, 1046.5, 1318.5)): poser(fx, cloche(f, 1.0, 0.3), fait + 0.3 + i * 0.07)  # application installée
    poser(fx, souffle(0.6), quand("accueil"), 0.3)                                                    # écran d'accueil
    poser(fx, pop(500, 1100, 0.14), quand("icone") + 0.15, 0.55)                                      # l'icône apparaît
elif nom in ("plan2", "reflex2"):
    for i, f in enumerate((783.99, 1046.5, 1318.5)): poser(fx, cloche(f, 1.0, 0.3), quand("p6") + 0.3 + i * 0.07)  # la fiche officielle apparaît
if nom == "aser2":
    poser(fx, souffle(0.7), quand("p5"), 0.25)                                                       # défilement des résultats
    for i, f in enumerate((783.99, 1046.5, 1318.5)): poser(fx, cloche(f, 1.0, 0.3), quand("p6") + 0.4 + i * 0.07)  # progression
if IMAGE_FIN:
    poser(fx, souffle(0.6), DEBUT_FIN, 0.35)                                                          # passage à l'image de fin
    for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)): poser(fx, cloche(f, 2.0, 0.4), DEBUT_FIN + FONDU + 0.25 + i * 0.07)

# ---------- Musique : marimba doux, do – sol – la mineur – fa (100 bpm) ----------
def marimba(f, d=0.7):
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18); return s * env(len(t), 0.003, 0.18)
NOTE = lambda n: 440 * 2 ** ((n - 69) / 12)
accords = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]
mus = np.zeros(len(voix)); croche = 60 / 100 / 2; n = 0; t = 0.0
while t < DUREE - 0.5:
    a = accords[int(t / (croche * 8)) % 4]
    motif = [a[0] + 12, a[1] + 12, a[2] + 12, a[1] + 12, a[0] + 24, a[2] + 12, a[1] + 12, a[2] + 12]
    poser(mus, marimba(NOTE(motif[n % 8])), t, 0.18 if n % 2 == 0 else 0.13)
    if n % 8 == 0: poser(mus, marimba(NOTE(a[0] - 12), 1.6), t, 0.22)
    n += 1; t += croche
mus *= np.clip(t_(DUREE)[: len(mus)] / 1.0, 0, 1)
fin = int((DUREE - 1.5) * SR); mus[fin:] *= np.linspace(1, 0, len(mus) - fin)

# ---------- Mélange : la musique baisse quand la voix parle ----------
niveau = np.convolve(np.abs(voix), np.ones(int(0.05 * SR)) / int(0.05 * SR), mode="same")
parle = (niveau > 0.01).astype(float); duck = np.empty_like(parle); g = 0.0
att, rel = 1 - np.exp(-1 / (0.05 * SR)), 1 - np.exp(-1 / (0.4 * SR))
for i, p in enumerate(parle):
    g += (p - g) * (att if p > g else rel); duck[i] = g
mix = mus / np.abs(mus).max() * 0.40 * (1 - 0.65 * duck) + fx / np.abs(fx).max() * 0.55 * (1 - 0.30 * duck) + voix / np.abs(voix).max()
ecrire("_bande-son.wav", mix)
video = f"videos/navigation-{nom}.mp4"   # enregistrement sans son de l'application
if IMAGE_FIN:
    prolonge = max(0, PROLONGE - marques["duree"])
    n_fin = int(round((DUREE - DEBUT_FIN) * 30)) + 2
    filtre = (f"[0:v]tpad=stop_mode=clone:stop_duration={prolonge + 0.1:.2f},trim=0:{PROLONGE:.3f},setpts=PTS-STARTPTS,fps=30,format=yuv420p[a];"
              f"[1:v]scale=2160:3840,zoompan=z='1+0.04*on/{n_fin}':d={n_fin}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30,format=yuv420p,setpts=PTS-STARTPTS[b];"
              f"[a][b]xfade=transition=fade:duration={FONDU}:offset={DEBUT_FIN:.3f}[v]")
    entrees = ["-ss", f"{DEBUT:.3f}", "-i", video, "-i", FIN_IMAGE]
else:
    filtre = f"[0:v]tpad=stop_mode=clone:stop_duration={max(0, DUREE - marques['duree']) + 0.1:.2f}[v]"
    entrees = ["-ss", f"{DEBUT:.3f}", "-i", video]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *entrees, "-i", "_bande-son.wav", "-filter_complex", filtre, "-map", "[v]", "-map", f"{entrees.count('-i')}:a",
                "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                "-t", f"{DUREE:.3f}", "-movflags", "+faststart", SORTIE], check=True)
os.remove("_bande-son.wav")
print(f"{SORTIE} : {DUREE:.2f} s")
