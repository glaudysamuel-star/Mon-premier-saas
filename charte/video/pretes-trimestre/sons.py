# Bande son de la vidéo « Fiches toutes prêtes au trimestre », fabriquée ici (aucun fichier extérieur, donc aucun droit d'auteur) :
#   - musique douce et entraînante : nappe d'accords, arpèges, basse, battement léger à partir de la scène 3 (96 battements par minute)
#   - effets lus directement dans video.html : souffle à chaque changement de scène (--t), « pop » quand un élément apparaît (--d),
#     clochette pour les grands ronds (jours gagnés), cloche à la fin. Recaler video.html suffit : les effets suivent.
# Utilisation : python3 sons.py → musique.wav, effets.wav, bande-son.wav (mélange). DUREE=… pour une autre durée.
import numpy as np, wave, os, re

SR = 44100
DUREE = float(os.environ.get("DUREE", "44"))
VOIX, DEBUT_VOIX = "voix-off.mp3", 0.4  # voix off reçue le 01/01/2027 (41,8 s), calée à 0,4 s ; scènes calées sur ses phrases
rng = np.random.default_rng(11)
BPM = 96; TEMPS = 60 / BPM; MESURE = 4 * TEMPS

def vide(): return np.zeros(int(DUREE * SR) + SR)
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, min(n, int(a * SR))); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return e
def poser(piste, son, debut, gain=1.0):
    i = int(debut * SR)
    if i >= len(piste): return
    j = min(len(piste), i + len(son)); piste[i:j] += son[: j - i] * gain
def passe_bas(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def hz(note): return 440 * 2 ** ((note - 69) / 12)

def nappe(notes, d):  # accord tenu, doux (attaque et fin lentes)
    t = t_(d); s = np.zeros(len(t))
    for n in notes:
        for det in (-0.12, 0.12):
            f = hz(n) * 2 ** (det / 12)
            s += np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    n = len(t); e = np.minimum(1, np.minimum(t / 0.6, (d - t) / 0.6))
    return s / (len(notes) * 2) * e
def pince(n, d=0.9):  # note pincée (marimba / piano léger)
    t = t_(d); f = hz(n)
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 18)
    return s * env(len(t), 0.003, 0.28)
def basse(n, d):
    t = t_(d); f = hz(n); s = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)
    return s * env(len(t), 0.01, 0.5)
def grosse():
    t = t_(0.35); f = 110 * np.exp(-t * 18) + 45; ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(len(t), 0.002, 0.12)
def charley():
    d = 0.08; x = rng.uniform(-1, 1, int(d * SR)); x = x - passe_bas(x, 4)
    return x * env(len(x), 0.001, 0.015) * 0.5
def souffle(d=0.8):
    n = int(d * SR); x = rng.uniform(-1, 1, n)
    x = passe_bas(passe_bas(x, 30), 30); x /= np.abs(x).max()
    return x * np.sin(np.linspace(0, np.pi, n)) ** 2
def pop(f0=520, f1=980, d=0.1):
    t = t_(d); f = np.linspace(f0, f1, len(t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.03)
def cloche(f, d=2.0):
    t = t_(d); s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    return s * env(len(t), 0.002, 0.6)

# ---------- Musique ----------
# Grille : la mineur au début (le problème), puis do majeur lumineux (la solution) : Do – Sol – La m – Fa
SOMBRE = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]          # La m, Fa, Sol, Mi
CLAIR = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]           # Do, Sol, La m, Fa
musique = vide()
fin_musique = DUREE - 1.0
m = 0; debut = 0.0
while debut < fin_musique:
    clair = True  # tutoriel : ambiance claire du début à la fin
    acc = (CLAIR if clair else SOMBRE)[m % 4]
    d = min(MESURE, fin_musique - debut + 1.5)
    poser(musique, nappe([n - 12 for n in acc] + [acc[0]], d + 0.3), debut, 0.22)
    poser(musique, basse(acc[0] - 24, MESURE * 0.95), debut, 0.30 if clair else 0.2)
    motif = [0, 1, 2, 1, 2, 0, 1, 2] if clair else [0, 2, 1, 2]
    pas = MESURE / len(motif)
    for k, i in enumerate(motif):
        tk = debut + k * pas
        if tk < fin_musique: poser(musique, pince(acc[i] + (12 if clair else 0)), tk, 0.16 if clair else 0.12)
    if 6 <= debut < DUREE - 7:  # battement léger pendant les scènes « avantages »
        for b in range(4):
            tb = debut + b * TEMPS
            if b in (0, 2): poser(musique, grosse(), tb, 0.35)
            poser(musique, charley(), tb + TEMPS / 2, 0.18)
    m += 1; debut += MESURE
poser(musique, nappe([48, 55, 60, 64, 67], 6.5), DUREE - 7.0, 0.25)  # accord final tenu

# ---------- Effets (lus dans video.html) ----------
effets = vide()
html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "video.html"), encoding="utf-8").read()
scenes = re.split(r'<div class="scene" style="--t:', html)[1:]
for sc in scenes:
    t0 = float(re.match(r"([\d.]+)s", sc).group(1))
    corps = sc.split("<!--")[0]
    if t0 > 0: poser(effets, souffle(), t0 - 0.35, 0.2)
    if t0 > DUREE - 6:  # fin : cloches
        poser(effets, cloche(784), t0 + 0.13, 0.25); poser(effets, cloche(1174.7), t0 + 2.3, 0.2); continue
    for classes, d in re.findall(r'class="abs ([^"]*)"[^>]*--d:([\d.]+)s', corps):
        tp = t0 + float(d)
        if "rond" in classes: poser(effets, cloche(1046.5, 1.2), tp, 0.16); poser(effets, pop(), tp, 0.2)
        elif "tap" in classes: poser(effets, pop(900, 500, 0.08), tp, 0.3)
        elif "barre-rouge" in classes: poser(effets, pop(900, 300, 0.25), tp, 0.3)
        elif any(c in classes for c in ("pop", "cadre", "gg", "gd", "etape")): poser(effets, pop(), tp, 0.18)

def ecrire(nom, x):
    x = x[: int(DUREE * SR)]
    fondu = int(1.5 * SR); x[-fondu:] *= np.linspace(1, 0, fondu)
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    st = np.repeat((x * 32767).astype(np.int16)[:, None], 2, axis=1)
    with wave.open(nom, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())

if __name__ == "__main__":
    ecrire("musique.wav", musique.copy()); ecrire("effets.wav", effets.copy())
    if os.path.exists(VOIX):  # avec la voix : musique baissée pendant qu'elle parle
        import subprocess
        brut = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", VOIX, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
        v = np.frombuffer(brut, np.int16).astype(float) / 32768; v /= np.abs(v).max()
        voix = vide(); poser(voix, v, DEBUT_VOIX)
        niveau = passe_bas(np.abs(voix), int(0.3 * SR)); baisse = 1 - 0.6 * np.clip(niveau / (niveau.max() * 0.25), 0, 1)
        ecrire("bande-son.wav", musique * 0.75 * baisse + effets * 0.55 + voix * 1.6)
    else: ecrire("bande-son.wav", musique * 0.8 + effets)
    print("ok", DUREE, "s")
