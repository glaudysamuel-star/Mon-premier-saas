# Pose la voix off (voix-off.mp3, reçue le 27/12/2026, vidéo « Votre première fiche ») sur la vidéo depuis 0 s ; musique et effets baissés sous la voix.
# Utilisation : python3 mixer.py → ficheo-premiere-fiche.mp4 (il faut image.mp4 et bande-son.wav)
import subprocess
DUREE = 37
f = ["[0:a]apad[voix]", "[1:a]volume=0.28,apad[fond]",
     f"[voix][fond]amix=inputs=2:normalize=0,atrim=0:{DUREE},afade=t=out:st={DUREE - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5[son]"]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "voix-off.mp3", "-i", "bande-son.wav", "-i", "image.mp4",
  "-filter_complex", ";".join(f), "-map", "2:v", "-map", "[son]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
  "-t", str(DUREE), "ficheo-premiere-fiche.mp4"], check=True)
print("ok ficheo-premiere-fiche.mp4")
