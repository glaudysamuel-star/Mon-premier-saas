# Pose la voix off (voix-off.mp3) sur la vidéo : chaque paragraphe commence au début de sa scène.
# Repères des paragraphes dans l'audio (secondes), relevés sur les pauses de l'enregistrement du 15/12/2026.
# Utilisation : python3 mixer.py → ficheo-conseillers.mp4 (il faut image.mp4 et bande-son.wav, voir LISEZMOI.md)
import subprocess
PARAGRAPHES = [(0, 8.24), (8.65, 11.73), (12.11, 20.30), (20.72, 30.21), (30.62, 40.92), (41.37, 53.89),
               (54.33, 65.46), (65.77, 75.13), (75.56, 84.03), (84.45, 88.01), (88.43, 95.49), (95.86, 103.05)]
SCENES = [0, 7.5, 12.5, 19.5, 31.5, 43.5, 57.5, 69.5, 78.5, 90.5, 96, 104]
poses, fin = [], 0
for (a, b), s in zip(PARAGRAPHES, SCENES):
    t = max(s + 0.25, fin + 0.25)          # jamais par-dessus le paragraphe précédent
    poses.append(t); fin = t + (b - a)
DUREE = round(max(111, fin + 1.2), 2)
print("paragraphes posés à", [round(x, 2) for x in poses], "· fin de la voix", round(fin, 2), "· vidéo", DUREE, "s")
f = []
for i, ((a, b), t) in enumerate(zip(PARAGRAPHES, poses)):
    ms = int(t * 1000)
    f.append(f"[0:a]atrim={max(0, a - 0.05)}:{b + 0.12},asetpts=PTS-STARTPTS,afade=t=out:st={b - a}:d=0.12,adelay={ms}|{ms}[v{i}]")
f.append("".join(f"[v{i}]" for i in range(len(poses))) + f"amix=inputs={len(poses)}:normalize=0,apad[voix]")
f.append("[1:a]volume=0.28,apad[fond]")   # musique et effets sous la voix
f.append(f"[voix][fond]amix=inputs=2:normalize=0,atrim=0:{DUREE},afade=t=out:st={DUREE - 1.2}:d=1.2,loudnorm=I=-14:TP=-1.5[son]")
f.append(f"[2:v]tpad=stop_mode=clone:stop_duration={DUREE - 111 + 0.1}[img]")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "voix-off.mp3", "-i", "bande-son.wav", "-i", "image.mp4",
  "-filter_complex", ";".join(f), "-map", "[img]", "-map", "[son]", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-t", str(DUREE), "ficheo-conseillers.mp4"], check=True)
print("ok ficheo-conseillers.mp4")
