# Montage du tutoriel « fiche de résultats » (vertical 1080 × 1920, sous-titres incrustés, sans voix) :
#   carton de titre → application filmée (bandeau de sous-titre en haut) → image de fin (publicite/statut.html, slogan actuel).
# Bande son : marimba doux, un son à chaque toucher, une frappe légère à chaque note tapée, des clochettes quand la fiche apparaît.
# Utilisation :
#   node tutoriel-notes.js DOSSIER          (enregistre DOSSIER/frames/*.jpg et DOSSIER/marques.json, avec `wrangler dev` lancé)
#   node tutoriel-cartons.js DOSSIER        (DOSSIER/titre.png et DOSSIER/sous-titre-NN.png)
#   python3 tutoriel.py DOSSIER [VOIX.mp3]  → videos/tutoriel-fiche-resultats.mp4 (avec la voix off si VOIX.mp3 est donné)
# Voix off : texte dans VOIX-TUTORIEL.md (MiniMax « Female Anchor » du 15/12/2026, 55,7 s). Chaque phrase est posée sur son sous-titre (PLACEMENT).
import numpy as np, wave, json, subprocess, sys, os

DIR = sys.argv[1]
SORTIE = "videos/tutoriel-fiche-resultats-voix.mp4" if len(sys.argv) > 2 else "videos/tutoriel-fiche-resultats.mp4"
SR, FPS = 44100, 30
TITRE, FIN_DUREE, FONDU = 3.2, 5.0, 0.5
FIN_IMAGE = os.path.join(sys.argv[1], "fin.jpg")   # fait par tutoriel-cartons.js (visuel statut.html avec le slogan actuel)

m = json.load(open(os.path.join(DIR, "marques.json")))
T0 = m["T0"]
DEBUT = next(x["t"] for x in m["marques"] if x["k"] == "debut")
FIN = next(x["t"] for x in m["marques"] if x["k"] == "fin")
APP = FIN - DEBUT                                    # durée de l'application filmée
M = [{**x, "t": x["t"] - DEBUT} for x in m["marques"]]

# ---------- Images de l'application → vidéo à 30 images/s ----------
images = [(f["f"], f["t"] - T0 - DEBUT) for f in m["frames"]]
liste = os.path.join(DIR, "_images.txt")
with open(liste, "w") as o:   # chaque image reste affichée jusqu'à la suivante
    gardees = []
    for i, (f, t) in enumerate(images):
        suiv = images[i + 1][1] if i + 1 < len(images) else APP
        if suiv <= 0 or t >= APP: continue
        gardees.append((f, min(suiv, APP) - max(t, 0)))
    for f, d in gardees: o.write(f"file '{os.path.abspath(os.path.join(DIR, f))}'\nduration {max(d, 0.001):.4f}\n")
    o.write(f"file '{os.path.abspath(os.path.join(DIR, gardees[-1][0]))}'\n")
app = os.path.join(DIR, "_app.mp4")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", liste,
                "-vf", f"scale=1080:1600,fps={FPS},format=yuv420p", "-t", f"{APP:.3f}", "-c:v", "libx264", "-crf", "14", app], check=True)

# ---------- Bande son ----------
DECALE = TITRE - FONDU                               # l'application commence après le carton de titre
FIN_T = DECALE + APP - FONDU                          # début de l'image de fin
VOIX = sys.argv[2] if len(sys.argv) > 2 else None
def quand(debut_texte):   # moment (dans la vidéo) où apparaît le sous-titre qui commence par ce texte
    return DECALE + next(x["t"] for x in M if x["k"] == "texte" and x["texte"].startswith(debut_texte))
# (début, fin) de la phrase dans le fichier de voix, moment dans la vidéo (None : juste après la précédente)
PLACEMENT = [
    ((0.10, 3.10), 0.25),                                    # « Votre fiche de résultats, en quatre étapes, avec Fichéo. »  (carton de titre)
    ((3.36, 6.45), None),                                    # « Vos notes deviennent une fiche prête à imprimer. »
    ((6.74, 7.95), quand("Ouvrez") + 0.6),                   # « Un : ouvrez votre classe. »
    ((8.27, 10.04), quand("Touchez « Notes") + 0.2),         # « Touchez Notes et moyennes. »
    ((10.38, 12.43), quand("Choisissez")),                   # « Choisissez l'évaluation… »
    ((12.78, 14.37), quand("Mettez")),                       # « … et mettez la date. »
    ((14.67, 18.65), quand("Tapez les notes") + 0.1),        # « Deux : tapez les notes. La liste de vos quarante-cinq élèves est déjà là. »
    ((19.41, 20.76), quand("Un élève absent")),              # « Un élève absent ? Touchez Abs. »
    ((21.13, 22.81), quand("45 élèves")),                    # « Ici, la vidéo est accélérée. »
    ((23.12, 24.51), quand("Puis matière")),                 # « Faites de même pour chaque matière. »
    ((24.89, 27.28), quand("Le compteur")),                  # « Le compteur vous montre ce qui reste à saisir. »
    ((27.61, 29.72), quand("Tout est")),                     # « Tout est enregistré, même sans réseau. »
    ((29.99, 35.31), quand("Touchez « Résultats") + 0.2),    # « Trois : touchez Résultats. Total, moyenne, rang et appréciation sont calculés pour vous. »
    ((35.68, 38.95), quand("Les élèves sont classés") + 0.8), # « Vos élèves sont classés, avec les ex aequo et le taux de réussite. »
    ((39.27, 41.27), quand("La fiche de résultats")),        # « Quatre : votre fiche de résultats est prête. »
    ((41.67, 47.63), quand("Au modèle") + 0.2),              # « Elle suit le modèle de l'inspection : l'en-tête, les notes, … »
    ((47.98, 51.31), quand("Imprimez-la")),                  # « Imprimez-la, ou enregistrez-la en PDF pour l'envoyer. »
    ((51.62, 55.69), FIN_T + FONDU + 0.3),                   # « Fichéo. Moins de paperasse, plus de temps pour vos élèves. »  (image de fin)
]
MARGE = 0.06
EGALISEUR = "highpass=f=90,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1.2:g=3,equalizer=f=10000:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=5:release=120"
def lire(nom):
    w = wave.open(nom); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    return x.reshape(-1, 2).mean(axis=1) if w.getnchannels() == 2 else x
morceaux, fin_prec = [], 0.0
if VOIX:
    for (a, b), t in PLACEMENT:
        tmp = os.path.join(DIR, "_m.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(max(0, a - MARGE)), "-to", str(b + MARGE), "-i", VOIX,
                        "-ac", "1", "-ar", str(SR), "-af", EGALISEUR, tmp], check=True)
        x = lire(tmp); os.remove(tmp)
        f = int(0.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        if t is None: t = fin_prec + 0.2
        t = max(t, fin_prec + 0.15)   # jamais deux phrases l'une sur l'autre
        morceaux.append((t, x)); fin_prec = t + (b - a)
        print(f"{t:6.2f} s → {fin_prec:6.2f} s")
DUREE = max(FIN_T + FIN_DUREE, fin_prec + 1.3)
FIN_DUREE = DUREE - FIN_T
voix = np.zeros(int(DUREE * SR))
for t, x in morceaux:
    i = int((t - MARGE) * SR); voix[i:i + len(x)] += x[: len(voix) - i]
rng = np.random.default_rng(7)
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return e
def poser(piste, son, debut, gain=1.0):
    i = int(debut * SR); j = min(len(piste), i + len(son))
    if i < len(piste): piste[i:j] += son[: j - i] * gain
def passe_bas(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def bruit(d): return rng.uniform(-1, 1, int(d * SR))
def clic(f=2200, d=0.03): t = t_(d); return np.sin(2 * np.pi * f * t) * env(len(t), 0.001, 0.006)
def pop(f0=500, f1=900, d=0.12):
    t = t_(d); ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / SR; return np.sin(ph) * env(len(t), 0.002, 0.03)
def cloche(f, d=1.2, g=1.0):
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 10)
    return s * env(len(t), 0.002, 0.45) * g
def touche(): return clic(1500, 0.06) * 0.6 + pop(900, 1300, 0.06) * 0.5
def frappe():
    d = 0.03; x = passe_bas(bruit(d), 6); x /= np.abs(x).max(); return x * env(int(d * SR), 0.001, 0.006) * 0.5 + clic(rng.uniform(2600, 3200), d) * 0.3
def souffle(d=0.6):
    n = int(d * SR); x = passe_bas(passe_bas(bruit(d), 30), 30); x /= np.abs(x).max(); return x * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.6

fx = np.zeros(int(DUREE * SR))
for x in M:
    if not 0 <= x["t"] <= APP: continue
    if x["k"] == "tap": poser(fx, touche(), DECALE + x["t"] + 0.01, 0.75)
    if x["k"] == "cle": poser(fx, frappe(), DECALE + x["t"] - 0.08, 0.3)
    if x["k"] == "texte" and x["texte"].startswith("La fiche de résultats est prête"):
        for i, f in enumerate((783.99, 1046.5, 1318.5)): poser(fx, cloche(f, 1.0, 0.3), DECALE + x["t"] + 0.9 + i * 0.07)
    if x["k"] == "texte" and x["texte"].startswith("Touchez « Résultats »"):
        poser(fx, souffle(0.7), DECALE + x["t"] + 1.2, 0.25)
poser(fx, souffle(0.6), FIN_T, 0.35)
for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)): poser(fx, cloche(f, 2.0, 0.4), FIN_T + FONDU + 0.25 + i * 0.07)
for i, f in enumerate((523.25, 783.99)): poser(fx, cloche(f, 1.6, 0.25), 0.35 + i * 0.09)   # ouverture du titre

def marimba(f, d=0.7):
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18); return s * env(len(t), 0.003, 0.18)
NOTE = lambda n: 440 * 2 ** ((n - 69) / 12)
accords = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]
mus = np.zeros(len(fx)); croche = 60 / 96 / 2; n = 0; t = 0.0
while t < DUREE - 0.5:
    a = accords[int(t / (croche * 8)) % 4]
    motif = [a[0] + 12, a[1] + 12, a[2] + 12, a[1] + 12, a[0] + 24, a[2] + 12, a[1] + 12, a[2] + 12]
    poser(mus, marimba(NOTE(motif[n % 8])), t, 0.18 if n % 2 == 0 else 0.13)
    if n % 8 == 0: poser(mus, marimba(NOTE(a[0] - 12), 1.6), t, 0.22)
    n += 1; t += croche
mus *= np.clip(t_(DUREE)[: len(mus)] / 1.0, 0, 1)
fin = int((DUREE - 1.5) * SR); mus[fin:] *= np.linspace(1, 0, len(mus) - fin)
# La musique et les sons baissent quand la voix parle
if VOIX:
    niveau = np.convolve(np.abs(voix), np.ones(int(0.05 * SR)) / int(0.05 * SR), mode="same")
    parle = (niveau > 0.01).astype(float); duck = np.empty_like(parle); g = 0.0
    att, rel = 1 - np.exp(-1 / (0.05 * SR)), 1 - np.exp(-1 / (0.4 * SR))
    for i, p in enumerate(parle):
        g += (p - g) * (att if p > g else rel); duck[i] = g
    mix = mus / np.abs(mus).max() * 0.40 * (1 - 0.65 * duck) + fx / np.abs(fx).max() * 0.55 * (1 - 0.30 * duck) + voix / np.abs(voix).max()
else:
    mix = mus / np.abs(mus).max() * 0.45 + fx / np.abs(fx).max() * 0.55
mix = mix / np.abs(mix).max() * 0.89
son = os.path.join(DIR, "_son.wav")
with wave.open(son, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.stack([mix, mix], axis=1) * 32767).astype(np.int16).tobytes())

# ---------- Image : titre → application + sous-titres → image de fin ----------
textes = [x for x in M if x["k"] == "texte"]
entrees = ["-loop", "1", "-t", f"{TITRE:.2f}", "-i", os.path.join(DIR, "titre.png"), "-i", app]
for i in range(len(textes)): entrees += ["-i", os.path.join(DIR, f"sous-titre-{i:02d}.png")]
entrees += ["-loop", "1", "-t", f"{FIN_DUREE + 0.5:.2f}", "-i", FIN_IMAGE, "-i", son]
n_fin = int(round(FIN_DUREE * FPS)) + 2
f = [f"[0:v]fps={FPS},format=yuv420p,setsar=1,settb=1/{FPS}[t]",
     f"[1:v]pad=1080:1920:0:320:color=0x243B7A,setsar=1[a0]"]
for i, x in enumerate(textes):
    debut = max(0, x["t"]); fin_ = textes[i + 1]["t"] if i + 1 < len(textes) else APP + 1
    f.append(f"[a{i}][{i + 2}:v]overlay=0:0:enable='between(t,{debut:.3f},{fin_:.3f})'[a{i + 1}]")
k = len(textes)
f.append(f"[a{k}]fps={FPS},format=yuv420p,settb=1/{FPS}[app]")
f.append(f"[{k + 2}:v]scale=2160:3840,zoompan=z='1+0.04*on/{n_fin}':d={n_fin}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps={FPS},format=yuv420p,setsar=1,settb=1/{FPS}[e]")
f.append(f"[t][app]xfade=transition=fade:duration={FONDU}:offset={TITRE - FONDU:.3f}[ta]")
f.append(f"[ta][e]xfade=transition=fade:duration={FONDU}:offset={FIN_T:.3f}[v]")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *entrees, "-filter_complex", ";".join(f), "-map", "[v]", "-map", f"{k + 3}:a",
                "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "160k",
                "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-t", f"{DUREE:.3f}", "-movflags", "+faststart", SORTIE], check=True)
for x in (liste, app, son): os.remove(x)
print(f"{SORTIE} : {DUREE:.2f} s")
