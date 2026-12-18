# Pose la voix off (voix-off.mp3, reçue le 18/12/2026, nouvelle version) sur la vidéo, telle quelle, depuis 0 s : les scènes de video.html
# ont été calées sur ses paragraphes (débuts relevés sur les pauses : 0 · 10,2 · 16,7 · 22,2 · 32,1 · 39,5 · 48,0 · 55,6 · 66,8 s).
# Musique et effets baissés sous la voix. Utilisation : python3 mixer.py → ficheo-bulletins.mp4 (il faut image.mp4 et bande-son.wav)
import subprocess
DUREE = 78
f = ["[0:a]apad[voix]", "[1:a]volume=0.28,apad[fond]",
     f"[voix][fond]amix=inputs=2:normalize=0,atrim=0:{DUREE},afade=t=out:st={DUREE - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5[son]"]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "voix-off.mp3", "-i", "bande-son.wav", "-i", "image.mp4",
  "-filter_complex", ";".join(f), "-map", "2:v", "-map", "[son]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
  "-t", str(DUREE), "ficheo-bulletins.mp4"], check=True)
print("ok ficheo-bulletins.mp4")
