# Vidéo de vente « Une seule saisie pour toutes les compositions » (méthode AIDA)

- `ficheo-aida-compositions.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 59,5 s, **sans voix pour l'instant** (musique et effets) ; texte de la voix dans `VOIX.md`.
- Même modèle que `../aida/`. Message : l'enseignant n'a plus à recopier l'école, la classe et les noms des élèves sur la fiche de résultats à chaque composition. La classe est saisie une seule fois ; Fichéo gère les évaluations 1 à 4 (notes, totaux, moyennes, rang, fiches de résultats avec statistiques, encadrées et zoomées, surtout les pourcentages de réussite) et le bilan annuel (admis / refusé).
- Méthode AIDA : **Attention** (feuille blanche, 32 noms à recopier, à chaque composition) → **Intérêt** (la classe une seule fois, les noms déjà là, les calculs, la fiche de résultats) → **Désir** (bilan annuel, une seule saisie pour toute l'année, du temps pour soi) → **Action** (14 jours gratuits, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- Aucun prix (règle des vidéos). Données fictives (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants, Divo 3), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png` (compte dev:8, classe supprimée à la fin)
2. `DUREE=59.5 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 59.5 image.mp4` (`node rendu.js 59.5 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-aida-compositions.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), caler `SOUS` et les scènes de `video.html` et les effets de `sons.py`, refaire 2 et 3, puis `python3 mixer.py` (régler `DUREE`).
