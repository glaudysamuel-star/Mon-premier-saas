# Remplace l’écran du téléphone d’une photo par une capture de Fichéo (déformation en perspective, coins arrondis).
# Utilisation : python3 incruste.py CAPTURE.png SORTIE.jpg  (la photo source « src.png » est à côté ; ses 4 coins d’écran sont dans « coins »)
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
photo = Image.open("src.png").convert("RGB")
ecran = Image.open(sys.argv[1]).convert("RGB")
W = 1170; H = round(W * 566 / 258)
SB = 78  # barre d'état Android
contenu = ecran.resize((W, H - SB), Image.LANCZOS)
img = Image.new("RGB", (W, H), (247, 248, 252)); img.paste(contenu, (0, SB))
d = ImageDraw.Draw(img); f = ImageFont.truetype("/home/user/Mon-premier-saas/charte/video/pjs.ttf", 40)
d.text((70, 18), "4:04", font=f, fill=(22, 27, 51))
# icônes : réseau, wifi simplifiés, batterie
x0 = W - 250
for k in range(4): d.rectangle((x0 + k * 14, 50 - k * 8, x0 + k * 14 + 8, 56), fill=(22, 27, 51))
d.rounded_rectangle((W - 170, 26, W - 110, 56), 6, outline=(22, 27, 51), width=4); d.rectangle((W - 165, 31, W - 128, 51), fill=(22, 27, 51)); d.rectangle((W - 108, 35, W - 102, 47), fill=(22, 27, 51))
d.text((W - 95, 18), "85", font=ImageFont.truetype("/home/user/Mon-premier-saas/charte/video/pjs.ttf", 34), fill=(22, 27, 51))
masque = Image.new("L", (W, H), 0); ImageDraw.Draw(masque).rounded_rectangle((0, 0, W - 1, H - 1), 70, fill=255)

S = 3  # suréchantillonnage
coins = [(830.5, 500), (1090, 496), (1088.5, 1064), (833, 1062.5)]  # haut-gauche, haut-droit, bas-droit, bas-gauche (dans la photo)
dst = [(x * S, y * S) for x, y in coins]; src = [(0, 0), (W, 0), (W, H), (0, H)]
A = []; B = []
for (X, Y), (u, v) in zip(dst, src):
    A += [[X, Y, 1, 0, 0, 0, -u * X, -u * Y], [0, 0, 0, X, Y, 1, -v * X, -v * Y]]; B += [u, v]
c = np.linalg.solve(np.array(A, float), np.array(B, float))
taille = (photo.width * S, photo.height * S)
calque = img.transform(taille, Image.PERSPECTIVE, tuple(c), Image.BICUBIC).resize(photo.size, Image.LANCZOS)
m = masque.transform(taille, Image.PERSPECTIVE, tuple(c), Image.BILINEAR).resize(photo.size, Image.LANCZOS)
# léger reflet et contraste d'écran pour l'intégrer à la photo
a = np.asarray(calque).astype(float)
yy, xx = np.mgrid[0:photo.height, 0:photo.width]
reflet = np.clip(1 - ((xx - 820) + (yy - 480) * 0.6) / 500, 0, 1) * 0.10
a = a * 0.96 + 255 * reflet[..., None] * (1 - a / 255) * 0.6
calque = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
out = Image.composite(calque, photo, m)
out.save(sys.argv[2], quality=95)
