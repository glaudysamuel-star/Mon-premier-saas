# Voix off : découpe le vocal en blocs de parole, rend la voix plus énergique, place chaque bloc sur la vidéo
# et baisse la musique pendant la voix.
# Utilisation : DUREE=26.5 python3 sons.py && python3 voix.py VOCAL  → bande-son-voix.wav
# Réglage par bloc : (début, fin) dans le vocal, instant dans la vidéo, vitesse, hauteur.
# Vitesse 1,06 = 6 % plus rapide ; hauteur 1,06 ≈ +1 demi-ton (timbre conservé : rubberband « formant=preserved »).
import sys, subprocess, wave, os, numpy as np

SR = 44100
DUREE = 26.5
# Vocal MiniMax du 14/12/2026 (21,5 s, 9 blocs repérés par le niveau sonore)
PLACEMENT = [
    ((0.17, 2.39), 0.6, 1.08, 1.09),    # « Encore une soirée à remplir vos fiches ? »  (la plus « plate » : plus remontée)
    ((2.89, 4.04), 5.9, 1.07, 1.08),    # « Et si c'était plus simple ? »
    ((4.54, 5.52), 8.7, 1.06, 1.06),    # « Avec Fichéo, »
    ((5.83, 11.02), None, 1.06, 1.06),  # « le plan de session, le test ASER et la fiche de réflexion… »  (None : suit le bloc précédent)
    ((11.50, 15.47), 15.0, 1.06, 1.06), # « Vous remplissez, vous imprimez… c'est prêt. »
    ((16.04, 16.81), 19.9, 1.05, 1.06), # « Fichéo. »  (au moment où le logo apparaît)
    ((17.12, 17.66), None, 1.05, 1.06), # « Vos fiches PNAPAS, prêtes en minutes. »
    ((18.38, 19.71), None, 1.05, 1.06),
    ((20.02, 21.21), None, 1.05, 1.06),
]
MARGE = 0.06
EGALISEUR = "highpass=f=90,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1.2:g=3,equalizer=f=10000:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=5:release=120"

def lire(nom):
    w = wave.open(nom); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(axis=1)
    return x
def ecrire(nom, x):
    x = x / max(1e-9, np.abs(x).max()) * 0.89
    st = np.stack([x, x], axis=1)
    with wave.open(nom, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())

voix = np.zeros(int(DUREE * SR)); fin_prec = 0.0; gap_prec = 0.0; b_prec = None
for k, ((a, b), t, vitesse, hauteur) in enumerate(PLACEMENT):
    nom = f"_bloc{k}.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(max(0, a - MARGE)), "-to", str(b + MARGE), "-i", sys.argv[1], "-ac", "1", "-ar", str(SR),
      "-af", f"rubberband=tempo={vitesse}:pitch={hauteur}:formant=preserved:transients=crisp,{EGALISEUR}", nom], check=True)
    bloc = lire(nom); os.remove(nom)
    f = int(0.012 * SR); bloc[:f] *= np.linspace(0, 1, f); bloc[-f:] *= np.linspace(1, 0, f)
    if t is None: t = fin_prec + (a - b_prec) / vitesse  # garde la pause naturelle (raccourcie comme la voix)
    i = int((t - MARGE) * SR); voix[i:i + len(bloc)] += bloc[: len(voix) - i]
    fin_prec = t - MARGE + len(bloc) / SR - MARGE; b_prec = b
    print(f"bloc {k + 1} : {t:5.2f} s → {fin_prec:5.2f} s")

mus, fx = lire("musique.wav"), lire("effets.wav")
niveau = np.convolve(np.abs(voix), np.ones(int(0.05 * SR)) / int(0.05 * SR), mode="same")
parle = (niveau > 0.01).astype(float)
duck = np.empty_like(parle); g = 0.0
att, rel = 1 - np.exp(-1 / (0.05 * SR)), 1 - np.exp(-1 / (0.4 * SR))
for i, p in enumerate(parle):
    g += (p - g) * (att if p > g else rel); duck[i] = g
mix = mus / np.abs(mus).max() * 0.40 * (1 - 0.65 * duck) + fx / np.abs(fx).max() * 0.55 * (1 - 0.35 * duck) + voix / np.abs(voix).max()
ecrire("bande-son-voix.wav", mix)
ecrire("voix-seule.wav", voix)
print("ok")
