# Fabrique la bande son de la vidéo TikTok (aucun fichier extérieur, donc aucun droit d'auteur) :
#   - effets sonores calés sur l'animation de video.html (tic-tac, feuilles, envolée, touches, imprimante, « ding »…)
#   - une petite musique de marimba douce (do majeur, 100 battements par minute)
# Utilisation : python3 sons.py  → effets.wav, musique.wav, bande-son.wav (mélange)
import numpy as np, wave, os

SR = 44100
DUREE = float(os.environ.get("DUREE", "23.5"))  # 26.5 pour la version avec voix off
rng = np.random.default_rng(7)  # même son à chaque fabrication

def vide(d=DUREE): return np.zeros(int(d * SR))
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return e
def poser(piste, son, debut, gain=1.0):
    i = int(debut * SR); j = min(len(piste), i + len(son)); piste[i:j] += son[: j - i] * gain
def passe_bas(x, k):  # filtre simple (moyenne glissante)
    return np.convolve(x, np.ones(k) / k, mode="same")
def passe_haut(x, k): return x - passe_bas(x, k)

def bruit(d): return rng.uniform(-1, 1, int(d * SR))
def clic(f=2200, d=0.03):
    t = t_(d); return np.sin(2 * np.pi * f * t) * env(len(t), 0.001, 0.006)
def tic(aigu=True): return clic(3000 if aigu else 2200, 0.04) * 0.5 + passe_haut(bruit(0.04), 8) * env(int(0.04 * SR), 0.001, 0.004) * 0.3
def feuille():  # papier qui se pose
    d = 0.18; x = passe_bas(passe_bas(bruit(d), 14), 14); x /= np.abs(x).max(); return x * env(int(d * SR), 0.002, 0.04) * 0.6
def souffle(d=0.9, de=400, a=2500):  # « whoosh » : bruit filtré qui monte puis s'éteint
    n = int(d * SR); x = bruit(d); fen = np.sin(np.linspace(0, np.pi, n)) ** 2
    lisse = passe_bas(passe_bas(x, 24), 24) * 0.7 + passe_bas(passe_bas(x, 70), 70) * 0.3
    lisse /= max(1e-9, np.abs(lisse).max())
    return lisse * fen * 0.8
def pop(f0=500, f1=900, d=0.12):
    t = t_(d); f = np.linspace(f0, f1, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(len(t), 0.002, 0.03)
def cloche(f, d=1.2, g=1.0):  # « ding » doux
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 10)
    return s * env(len(t), 0.002, 0.45) * g
def touche():  # doigt sur l'écran
    return clic(1500, 0.06) * 0.6 + pop(900, 1300, 0.06) * 0.5
def imprimante(d=1.8):
    t = t_(d); moteur = np.sign(np.sin(2 * np.pi * 95 * t)) * 0.25 + np.sin(2 * np.pi * 190 * t) * 0.3
    rythme = 0.6 + 0.4 * (np.sin(2 * np.pi * 12 * t) > 0)
    x = passe_bas(passe_bas(moteur * rythme + passe_bas(bruit(d), 30) * 2, 14), 14)
    e = np.ones(len(t)); n = int(0.08 * SR); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n)
    return x * e * 0.5
def scintille(d=0.9):
    out = np.zeros(int(d * SR))
    for k in range(10):
        poser(out, cloche(1800 + 260 * (k % 5), 0.3, 0.25), k * 0.06)
    return out

# ---------- Effets, calés sur video.html ----------
fx = vide()
t, pas, k = 0.2, 0.5, 0  # tic-tac qui accélère avec l'horloge
while t < 4.9:
    poser(fx, tic(k % 2 == 0), t, 0.35); k += 1; pas = max(0.17, pas * 0.9); t += pas
for d in (0.6, 1.2, 1.8, 2.4, 3.0): poser(fx, feuille(), d + 0.45, 0.8)       # feuilles qui tombent
for k in range(5): poser(fx, feuille() * 0.5, 3.6 + k * 0.25, 0.5)            # pile qui tremble
poser(fx, souffle(1.2), 4.95, 0.6)                                              # feuilles qui s'envolent
poser(fx, souffle(0.8), 5.6, 0.5)                                               # téléphone qui arrive
poser(fx, pop(400, 800, 0.15), 6.35, 0.6); poser(fx, cloche(1318, 1.0, 0.35), 6.45)  # icône de l'app
poser(fx, souffle(0.6), 8.25, 0.5)                                              # passage au fond clair
for d in (8.9, 9.3, 9.7): poser(fx, pop(700, 1100, 0.09), d + 0.05, 0.45)       # étiquettes
for d in (9.6, 10.5, 11.4, 12.3): poser(fx, touche(), d + 0.02, 0.7)            # niveaux touchés
poser(fx, pop(600, 1000, 0.12), 13.65, 0.5)                                     # bouton « Voir la fiche »
poser(fx, souffle(0.6), 14.6, 0.4)                                              # sortie du téléphone
poser(fx, imprimante(1.9), 15.5, 0.8)                                           # impression
poser(fx, souffle(0.5), 17.5, 0.5)                                            # coche qui se dessine
poser(fx, cloche(1046.5, 1.4, 0.6), 18.1); poser(fx, cloche(1568, 1.4, 0.4), 18.16)  # « ding » de réussite
poser(fx, scintille(), 18.15, 0.8)                                              # confettis
poser(fx, souffle(0.7), 19.3, 0.4)                                              # passage au logo
for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)): poser(fx, cloche(f, 2.2, 0.45), 19.85 + i * 0.07)  # accord du logo
poser(fx, pop(500, 800, 0.1), 21.25, 0.35)                                      # adresse

# ---------- Musique : marimba doux, do – sol – la mineur – fa ----------
def marimba(f, d=0.7):
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18)
    return s * env(len(t), 0.003, 0.18)
NOTE = lambda n: 440 * 2 ** ((n - 69) / 12)
accords = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]
mus = vide(); croche = 60 / 100 / 2
debut_mus = 0.0; n = 0; t = debut_mus
while t < DUREE - 1:
    mesure = int((t - debut_mus) / (croche * 8)) % 4; a = accords[mesure]
    motif = [a[0] + 12, a[1] + 12, a[2] + 12, a[1] + 12, a[0] + 24, a[2] + 12, a[1] + 12, a[2] + 12]
    f = NOTE(motif[n % 8])
    poser(mus, marimba(f), t, 0.18 if n % 2 == 0 else 0.13)
    if n % 8 == 0: poser(mus, marimba(NOTE(a[0] - 12), 1.6), t, 0.22)          # basse
    n += 1; t += croche
mus *= np.clip(t_(DUREE) / 1.0, 0, 1)                                          # entrée douce
mus *= np.where(t_(DUREE) > 3.0, 1.0, 0.55)                                    # plus discrète au début (soirée)
fin = int((DUREE - 1.5) * SR); mus[fin:] *= np.linspace(1, 0, len(mus) - fin)  # fondu final

def ecrire(nom, x):
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    st = np.stack([x, x], axis=1)
    with wave.open(nom, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())

ecrire("effets.wav", fx)
ecrire("musique.wav", mus)
m = mus / np.abs(mus).max() * 0.45 + fx / np.abs(fx).max() * 0.8
ecrire("bande-son.wav", m)
print("ok")
