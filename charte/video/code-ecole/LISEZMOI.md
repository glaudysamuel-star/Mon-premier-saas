# Tutoriel « Le code de votre école » (directeurs d'école)

- `ficheo-code-ecole.mp4` : 1080 × 1920 (vertical, TikTok d'abord, puis WhatsApp et Facebook), 94 s, musique et effets, **sans voix pour l'instant** (texte de la voix off dans `VOIX.md`).
- Déroulé : titre → étape 1 (Mon école : code et « Envoyer le lien sur WhatsApp ») → étape 2 (l'enseignant ouvre le lien, « Demander à rejoindre cette école ») → étape 3 (le directeur accepte) → pourquoi le tableau de bord est fermé (école en attente de vérification) → les deux façons d'être vérifié (2 enseignants avec chacun leur numéro WhatsApp, ou l'équipe Fichéo) → école vérifiée, tableau de bord ouvert → ce que voit le directeur (des chiffres, jamais les noms ni les notes) → WhatsApp → fin (slogan, « Abonnez-vous ! »).
- Règle suivie : `src/ecoles.js` (`SEUIL_VERIFICATION = 2`, enseignants acceptés, inscrits, numéros WhatsApp différents entre eux et de celui du directeur ; « oui » ou « non » de l'admin l'emporte).
- Captures réelles de l'application, données fictives (EPP Les Flamboyants : KOUADIO Marie, BAMBA Issa, KONE Ali ; EPP Les Cocotiers : KONAN Paul, TRAORÉ Awa, DIARRA Fanta, YAO Koffi), marquées « Exemple fictif ». Aucun prix.

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `python3 gen.py` → `video.html` (avec la voix : remplir `DEBUTS` d'après `silencedetect`, puis relancer)
3. `DUREE=94.2 python3 sons.py` → `bande-son.wav`
4. `node rendu.js 94.2 image.mp4` (`node rendu.js 94.2 x 5,12,20` fait seulement des captures)
5. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-code-ecole.mp4`
   Avec la voix (`voix-off.mp3`) : régler `DUREE` dans `mixer.py`, puis `python3 mixer.py`.
