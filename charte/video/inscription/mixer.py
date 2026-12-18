# Pose la voix off (voix-off.mp3, reçue le 17/12/2026) sur la vidéo, telle quelle, depuis 0 s : les scènes de video.html
# ont été calées sur ses paragraphes (débuts relevés sur les pauses : 0 · 10,4 · 16,3 · 22,5 · 33,4 · 45,0 · 66,5 · 71,4 · 82,2 · 90,8 · 99,0 s).
# Musique et effets baissés sous la voix. Utilisation : python3 mixer.py → ficheo-inscription.mp4 (il faut image.mp4 et bande-son.wav)
import subprocess
DUREE = 107
f = ["[0:a]apad[voix]", "[1:a]volume=0.28,apad[fond]",
     f"[voix][fond]amix=inputs=2:normalize=0,atrim=0:{DUREE},afade=t=out:st={DUREE - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5[son]"]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "voix-off.mp3", "-i", "bande-son.wav", "-i", "image.mp4",
  "-filter_complex", ";".join(f), "-map", "2:v", "-map", "[son]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
  "-t", str(DUREE), "ficheo-inscription.mp4"], check=True)
print("ok ficheo-inscription.mp4")
