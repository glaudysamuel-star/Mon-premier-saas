# Pose la voix off (voix-off.mp3, reçue le 17/12/2026) sur la vidéo, telle quelle, depuis 0 s : les scènes de video.html
# ont été calées sur ses paragraphes (débuts relevés sur les pauses : 1,2 · 11,7 · 15,2 · 19,8 · 29,1 · 42,0 · 51,4 · 63,6 s).
# Musique et effets baissés sous la voix. Utilisation : python3 mixer.py → ficheo-plan-session-lecture.mp4 (il faut image.mp4 et bande-son.wav)
import subprocess
DUREE = 70
f = ["[0:a]apad[voix]", "[1:a]volume=0.28,apad[fond]",
     f"[voix][fond]amix=inputs=2:normalize=0,atrim=0:{DUREE},afade=t=out:st={DUREE - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5[son]"]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "voix-off.mp3", "-i", "bande-son.wav", "-i", "image.mp4",
  "-filter_complex", ";".join(f), "-map", "2:v", "-map", "[son]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
  "-t", str(DUREE), "ficheo-plan-session-lecture.mp4"], check=True)
print("ok ficheo-plan-session-lecture.mp4")
