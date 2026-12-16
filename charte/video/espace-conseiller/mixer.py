# Pose la voix off (voix-off.mp3, reçue le 16/12/2026) sur la vidéo, telle quelle, depuis 0 s : les scènes de video.html
# ont été calées sur ses paragraphes (débuts relevés sur les pauses : 1,8 · 14,2 · 23,6 · 31,4 · 40,9 · 48,0 · 57,8 · 71,8 s).
# Musique et effets baissés sous la voix. Utilisation : python3 mixer.py → ficheo-espace-conseiller.mp4 (il faut image.mp4 et bande-son.wav)
import subprocess
DUREE = 80
f = ["[0:a]apad[voix]", "[1:a]volume=0.28,apad[fond]",
     f"[voix][fond]amix=inputs=2:normalize=0,atrim=0:{DUREE},afade=t=out:st={DUREE - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5[son]"]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "voix-off.mp3", "-i", "bande-son.wav", "-i", "image.mp4",
  "-filter_complex", ";".join(f), "-map", "2:v", "-map", "[son]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
  "-t", str(DUREE), "ficheo-espace-conseiller.mp4"], check=True)
print("ok ficheo-espace-conseiller.mp4")
