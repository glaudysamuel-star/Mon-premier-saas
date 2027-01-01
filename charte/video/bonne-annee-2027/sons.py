# Bande son de la vidéo « Bonne année 2027 », fabriquée ici (aucun fichier extérieur, donc aucun droit d'auteur) :
#   - tic du compte à rebours (0 ; 0,8 ; 1,6 s), puis musique joyeuse en do majeur à 112 battements par minute ;
#   - feux d'artifice : sifflement de la fusée puis explosion et crépitements, aux instants lus dans video.html (data-feux) ;
#   - cloches à l'écran de fin. Utilisation : python3 sons.py → bande-son.wav (DUREE=… pour une autre durée).
import numpy as np, wave, os, re

SR = 44100
DUREE = float(os.environ.get("DUREE", "28"))
VOIX, DEBUT_VOIX, FIN_SCENE = "voix-off.mp3", 2.5, 21.6  # voix off reçue le 01/01/2027, calée à 2,5 s ; écran de fin à 21,6 s
rng = np.random.default_rng(2027)
BPM = 112; TEMPS = 60 / BPM; MESURE = 4 * TEMPS
DEPART = 2.4  # la musique part avec le premier feu

def vide(): return np.zeros(int(DUREE * SR) + SR)
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, min(n, int(a * SR))); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return e
def poser(piste, son, debut, gain=1.0):
    i = int(debut * SR)
    if i >= len(piste) or i < 0: return
    j = min(len(piste), i + len(son)); piste[i:j] += son[: j - i] * gain
def passe_bas(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def nappe(notes, d):
    t = t_(d); s = np.zeros(len(t))
    for n in notes:
        for det in (-0.1, 0.1): s += np.sin(2 * np.pi * hz(n) * 2 ** (det / 12) * t)
    return s / (len(notes) * 2) * np.minimum(1, np.minimum(t / 0.4, (d - t) / 0.5))
def pince(n, d=0.7):
    t = t_(d); f = hz(n)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 18)) * env(len(t), 0.003, 0.22)
def basse(n, d):
    t = t_(d); return (np.sin(2 * np.pi * hz(n) * t) + 0.2 * np.sin(4 * np.pi * hz(n) * t)) * env(len(t), 0.01, 0.4)
def grosse():
    t = t_(0.3); f = 120 * np.exp(-t * 20) + 45; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.1)
def claque():
    x = rng.uniform(-1, 1, int(0.15 * SR)); x = x - passe_bas(x, 6); return x * env(len(x), 0.001, 0.04) * 0.6
def charley():
    x = rng.uniform(-1, 1, int(0.06 * SR)); x = x - passe_bas(x, 4); return x * env(len(x), 0.001, 0.012) * 0.5
def cloche(f, d=2.2):
    t = t_(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * env(len(t), 0.002, 0.7)
def tic():
    t = t_(0.12); return np.sin(2 * np.pi * 1500 * t) * env(len(t), 0.001, 0.02)
def sifflement(d=0.55):
    t = t_(d); f = np.linspace(700, 2200, len(t)); s = np.sin(2 * np.pi * np.cumsum(f) / SR)
    bruit = passe_bas(rng.uniform(-1, 1, len(t)), 8)
    return (0.5 * s + 0.5 * bruit) * np.linspace(0.1, 1, len(t)) * 0.5
def explosion():
    n = int(1.6 * SR); x = rng.uniform(-1, 1, n); x = passe_bas(passe_bas(x, 40), 20); x /= np.abs(x).max()
    x *= env(n, 0.004, 0.35)
    for _ in range(40):  # crépitements
        k = int(rng.uniform(0.15, 1.5) * SR); c = rng.uniform(-1, 1, int(0.012 * SR)) * env(int(0.012 * SR), 0.0005, 0.003)
        x[k:k + len(c)] += c * rng.uniform(0.2, 0.6)
    return x

# ---------- Musique : Do – La m – Fa – Sol, arpèges et battement ----------
ACC = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
musique = vide(); fin = DUREE - 0.8; m = 0; debut = DEPART
while debut < fin:
    acc = ACC[m % 4]; d = min(MESURE, fin - debut + 1)
    poser(musique, nappe([n - 12 for n in acc] + [acc[0]], d + 0.3), debut, 0.2)
    poser(musique, basse(acc[0] - 24, MESURE * 0.9), debut, 0.3)
    for k, i in enumerate([0, 1, 2, 1, 2, 0, 2, 1]):
        poser(musique, pince(acc[i] + 12), debut + k * MESURE / 8, 0.15)
    if debut < DUREE - 4.5:
        for b in range(4):
            tb = debut + b * TEMPS
            poser(musique, grosse() if b in (0, 2) else claque(), tb, 0.35 if b in (0, 2) else 0.2)
            poser(musique, charley(), tb + TEMPS / 2, 0.16)
    m += 1; debut += MESURE
poser(musique, nappe([48, 55, 60, 64, 67], 4.5), DUREE - 4.5, 0.25)

# ---------- Effets ----------
effets = vide()
for c in (0, 0.8, 1.6): poser(effets, tic(), c + 0.05, 0.35)
html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "video.html"), encoding="utf-8").read()
for f in map(float, re.search(r'data-feux="([^"]+)"', html).group(1).split(",")):
    poser(effets, sifflement(), f - 0.55, 0.18); poser(effets, explosion(), f, 0.55)
poser(effets, cloche(784), FIN_SCENE + 0.1, 0.25); poser(effets, cloche(1046.5), FIN_SCENE + 1.3, 0.2); poser(effets, cloche(1318.5), FIN_SCENE + 2.8, 0.18)

def ecrire(nom, x):
    x = x[: int(DUREE * SR)]; fondu = int(1.2 * SR); x[-fondu:] *= np.linspace(1, 0, fondu)
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    st = np.repeat((x * 32767).astype(np.int16)[:, None], 2, axis=1)
    with wave.open(nom, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())

if __name__ == "__main__":
    if os.path.exists(VOIX):  # avec la voix : musique baissée pendant qu'elle parle
        import subprocess
        brut = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", VOIX, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
        v = np.frombuffer(brut, np.int16).astype(float) / 32768; v /= np.abs(v).max()
        voix = vide(); poser(voix, v, DEBUT_VOIX)
        niveau = passe_bas(np.abs(voix), int(0.3 * SR)); baisse = 1 - 0.6 * np.clip(niveau / (niveau.max() * 0.25), 0, 1)
        ecrire("bande-son.wav", musique * 0.75 * baisse + effets * 0.55 + voix * 1.6)
    else: ecrire("bande-son.wav", musique * 0.75 + effets)
    print("ok", DUREE, "s")
