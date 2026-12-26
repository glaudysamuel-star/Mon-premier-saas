# Aligne le texte de VOIX.md sur la voix off : voix de synthèse (espeak-ng) phrase par phrase, puis DTW sur les MFCC
# Utilisation : python3 ../aligner.py voix-off.mp3 VOIX.md  (il faut espeak-ng et librosa) → début et fin de chaque paragraphe dans la voix ; recaler ensuite sur les pauses (ffmpeg silencedetect)
import subprocess, sys, numpy as np, librosa, re
voix, texte = sys.argv[1], sys.argv[2]
paras = [p.strip() for p in open(texte, encoding="utf-8").read().split("\n\n") if p.strip() and not p.startswith("#") and not p.startswith("Ton ")]
SR = 16000; seg = []; bornes = []; t = 0
for p in paras:
    subprocess.run(["espeak-ng", "-v", "fr", "-s", "165", "-w", "/tmp/aligner-p.wav", p], check=True)
    y, _ = librosa.load("/tmp/aligner-p.wav", sr=SR); y, _ = librosa.effects.trim(y, top_db=35)
    bornes.append((t, t + len(y) / SR)); seg += [y, np.zeros(int(0.4 * SR))]; t += len(y) / SR + 0.4
synth = np.concatenate(seg); reel, _ = librosa.load(voix, sr=SR)
H = 160
f = lambda y: librosa.feature.mfcc(y=y, sr=SR, n_mfcc=20, hop_length=H)[1:]
A, B = f(synth), f(reel)
A = (A - A.mean(1, keepdims=True)) / (A.std(1, keepdims=True) + 1e-6); B = (B - B.mean(1, keepdims=True)) / (B.std(1, keepdims=True) + 1e-6)
D, wp = librosa.sequence.dtw(X=A, Y=B, metric="cosine", subseq=False); wp = wp[::-1]
def vers(ts):
    i = int(ts * SR / H); js = [j for a, j in wp if a == i] or [wp[min(range(len(wp)), key=lambda k: abs(wp[k][0] - i))][1]]
    return js[0] * H / SR
for p, (a, b) in zip(paras, bornes): print(f"{vers(a):6.2f} {vers(b):6.2f}  {p[:60]}")
