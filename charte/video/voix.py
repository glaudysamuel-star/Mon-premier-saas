# Voix off : découpe le vocal en phrases, les place sur la vidéo, baisse la musique pendant la voix.
# Utilisation : DUREE=26.5 python3 sons.py && python3 voix.py VOCAL.m4a  → bande-son-voix.wav
# Le vocal est d'abord nettoyé (ffmpeg : coupe-bas, réduction de bruit), puis découpé là où il y a de la parole.
import sys, subprocess, wave, numpy as np

SR = 44100
DUREE = 26.5
# Blocs de parole du vocal (secondes) → instant où les placer dans la vidéo
# (repérés par le niveau sonore ; le bloc 3,41–4,56 s est un tapotement, ignoré)
PLACEMENT = [
    ((5.06, 7.22), 0.6),     # « Encore une soirée à remplir vos fiches ? »
    ((8.47, 9.86), 5.9),     # « Et si c'était plus simple ? »
    ((11.08, 16.66), 8.7),   # « Avec Fichéo, le plan de session, … sur le téléphone. »
    ((17.94, 18.86), 15.0),  # « Vous remplissez, »
    ((19.41, 22.66), 16.22), # « vous imprimez… c'est prêt. »
    ((23.23, 24.97), 19.9),  # « Fichéo. »  (au moment où le logo apparaît)
    ((25.93, 26.41), 21.95), # « Vos fiches PNAPAS, prêtes en minutes. » (1/2)
    ((26.66, 29.01), 22.6),  #                                         (2/2)
]
MARGE = 0.08  # garde un peu d'air avant et après chaque bloc

def lire(nom):
    w = wave.open(nom); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(axis=1)
    return x
def ecrire(nom, x):
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    st = np.stack([x, x], axis=1)
    with wave.open(nom, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())

subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", sys.argv[1], "-ac", "1", "-ar", str(SR), "-af",
  "highpass=f=80,afftdn=nf=-45,lowpass=f=12000,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,equalizer=f=3000:t=q:w=1:g=2",
  "voix-propre.wav"], check=True)
v = lire("voix-propre.wav")
voix = np.zeros(int(DUREE * SR))
for (a, b), t in PLACEMENT:
    bloc = v[int((a - MARGE) * SR): int((b + MARGE) * SR)].copy()
    f = int(0.015 * SR); bloc[:f] *= np.linspace(0, 1, f); bloc[-f:] *= np.linspace(1, 0, f)
    i = int((t - MARGE) * SR); voix[i:i + len(bloc)] += bloc[: len(voix) - i]

mus, fx = lire("musique.wav"), lire("effets.wav")
# Baisse de la musique quand la voix parle (enveloppe lissée, descente rapide, remontée douce)
niveau = np.abs(voix); k = int(0.05 * SR); niveau = np.convolve(niveau, np.ones(k) / k, mode="same")
parle = (niveau > 0.01).astype(float)
duck = np.empty_like(parle); g = 0.0
att, rel = 1 - np.exp(-1 / (0.05 * SR)), 1 - np.exp(-1 / (0.4 * SR))
for i, p in enumerate(parle):
    g += (p - g) * (att if p > g else rel); duck[i] = g
mix = mus / np.abs(mus).max() * 0.40 * (1 - 0.65 * duck) + fx / np.abs(fx).max() * 0.55 * (1 - 0.35 * duck) + voix / np.abs(voix).max() * 1.0
ecrire("bande-son-voix.wav", mix)
ecrire("voix-seule.wav", voix)
print("ok")
