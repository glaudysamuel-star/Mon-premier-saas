# Montage du tutoriel « fiche de résultats » (vertical 1080 × 1920, sous-titres incrustés, sans voix) :
#   carton de titre → application filmée (bandeau de sous-titre en haut) → image de fin (publicite/statut.html, slogan actuel).
# Bande son : marimba doux, un son à chaque toucher, une frappe légère à chaque note tapée, des clochettes quand la fiche apparaît.
# Utilisation :
#   node tutoriel-notes.js DOSSIER          (enregistre DOSSIER/frames/*.jpg et DOSSIER/marques.json, avec `wrangler dev` lancé)
#   node tutoriel-cartons.js DOSSIER        (DOSSIER/titre.png et DOSSIER/sous-titre-NN.png)
#   python3 tutoriel.py DOSSIER             → videos/tutoriel-fiche-resultats.mp4
import numpy as np, wave, json, subprocess, sys, os

DIR = sys.argv[1]
SORTIE = "videos/tutoriel-fiche-resultats.mp4"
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
DUREE = DECALE + APP - FONDU + FIN_DUREE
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
FIN_T = DECALE + APP - FONDU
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
