# Bande son du tutoriel « Débloquer votre espace conseiller », fabriquée ici (aucun fichier extérieur, donc aucun droit d'auteur) :
#   - musique douce et entraînante : nappe d'accords, arpèges, basse, battement léger à partir de la scène 3 (96 battements par minute)
#   - effets calés sur video.html : souffles aux changements de scène, petits « pop » quand une ligne apparaît, cloche à la fin
# Utilisation : python3 sons.py → musique.wav, effets.wav, bande-son.wav (mélange). DUREE=… pour une autre durée.
import numpy as np, wave, os

SR = 44100
DUREE = float(os.environ.get("DUREE", "80"))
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

# ---------- Effets (temps de video.html) ----------
effets = vide()
for tc in (14.0, 23.3, 31.2, 40.6, 47.8, 57.6, 71.5):
    poser(effets, souffle(), tc - 0.35, 0.22)
for tp in (1.6, 2.3): poser(effets, pop(), tp, 0.18)                                    # titre : les deux avantages
poser(effets, cloche(1046.5), 3.5, 0.16)                                               # « 3 étapes »
for tp in (16.3, 18.7): poser(effets, pop(), tp, 0.2)                                    # étape 1 : notes
poser(effets, souffle(2.0), 17.3, 0.08)                                                 # l'écran défile
poser(effets, souffle(2.0), 33.3, 0.08)                                                # l'écran défile (étape 2)
poser(effets, pop(900, 500, 0.08), 20.4, 0.3)                                          # le doigt touche « Impression »
poser(effets, cloche(1318.5), 23.8, 0.2); poser(effets, cloche(1568), 25.2, 0.16)       # cadeau de Noël
for tp in (25.9, 27.5): poser(effets, pop(), tp, 0.2)
for tp in (33.7, 36.9): poser(effets, pop(), tp, 0.2)                                   # étape 2 : notes
poser(effets, pop(900, 500, 0.08), 36.8, 0.3)                                          # le doigt touche « 12 mois »
for tp in (37.9, 38.2, 38.5, 38.8, 39.1): poser(effets, pop(800, 1200, 0.06), tp, 0.18)  # moyens de paiement
for tp in (43.1, 45.1): poser(effets, pop(), tp, 0.2)                                   # étape 3
poser(effets, cloche(1046.5), 44.0, 0.22)                                              # « c'est débloqué »
for tp in (50.2, 51.8, 53.4): poser(effets, pop(), tp, 0.2)                             # astuce IEPP
for tp in (58.9, 60.9, 62.3): poser(effets, pop(), tp, 0.2)                             # fiches des écoles
poser(effets, cloche(784), 71.8, 0.25); poser(effets, cloche(1174.7), 74.3, 0.2)       # fin

def ecrire(nom, x):
    x = x[: int(DUREE * SR)]
    fondu = int(1.5 * SR); x[-fondu:] *= np.linspace(1, 0, fondu)
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    st = np.repeat((x * 32767).astype(np.int16)[:, None], 2, axis=1)
    with wave.open(nom, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())

if __name__ == "__main__":
    ecrire("musique.wav", musique.copy()); ecrire("effets.wav", effets.copy())
    ecrire("bande-son.wav", musique * 0.8 + effets)
    print("ok", DUREE, "s")
