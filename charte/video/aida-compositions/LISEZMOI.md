# Vidéo de vente « Une seule saisie pour toutes les compositions » (méthode AIDA)

- `ficheo-aida-compositions.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 55,5 s, **avec voix off** (`voix-off.mp3`, reçue le 18/12/2026, texte dans `VOIX.md`) ; sous-titres et scènes calés phrase par phrase sur la voix, musique et effets baissés sous la voix.
- Même modèle que `../aida/`. Message : l'enseignant n'a plus à recopier l'école, la classe et les noms des élèves sur la fiche de résultats à chaque composition. La classe est saisie une seule fois ; Fichéo gère les évaluations 1 à 4 (notes, totaux, moyennes, rang, fiches de résultats avec statistiques, encadrées et zoomées, surtout les pourcentages de réussite) et le bilan annuel (admis / refusé).
- Méthode AIDA : **Attention** (feuille blanche, 32 noms à recopier, à chaque composition) → **Intérêt** (la classe une seule fois, les noms déjà là, les calculs, la fiche de résultats) → **Désir** (bilan annuel, une seule saisie pour toute l'année, du temps pour soi) → **Action** (14 jours gratuits, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- Aucun prix (règle des vidéos). Données fictives (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants, Divo 3), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png` (compte dev:8, classe supprimée à la fin)
2. `DUREE=55.5 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 55.5 image.mp4` (`node rendu.js 55.5 x 5,12,20` fait seulement des captures)
4. `python3 mixer.py` → `ficheo-aida-compositions.mp4` (voix, musique et effets).
   Pour une nouvelle voix : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), caler `SOUS` et les scènes de `video.html` et les effets de `sons.py`, refaire 2 et 3, puis 4 (régler `DUREE`).
