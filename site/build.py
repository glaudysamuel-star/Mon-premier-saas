#!/usr/bin/env python3
"""Fichéo — fabrique les pages publiques (public/*.html) à partir de site/pages/*.html.

Chaque fichier de site/pages commence par des lignes « clé: valeur », puis une ligne « --- »,
puis le contenu HTML de la page (entre l'en-tête et le pied de page communs).
Clés : title, description, path (adresse de sortie), robots (facultatif), jsonld (facultatif).

L'adresse email de contact n'est pas écrite dans les pages : elle vient du réglage
« email de contact » (variable CONTACT_EMAIL, puis l'admin) et s'affiche via /site.js
dans les éléments <span data-cfg="email">.

Lancer :  python3 site/build.py
"""
import html, json, pathlib, datetime
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ROOT / "site" / "pages"
OUT = ROOT / "public"

SITE_URL = "https://ficheo.glaudysamuel.workers.dev"   # à changer le jour où un nom de domaine est acheté
WHATSAPP = "2250565107155"                              # support, format international (+225)
WHATSAPP_AFFICHE = "05 65 10 71 55"
TODAY = datetime.date.today()

def wa(texte="Bonjour Fichéo, j'ai une question."):
    return f"https://wa.me/{WHATSAPP}?text={quote(texte)}"

EMAIL_SPAN = '<span data-cfg="email">(adresse affichée ici dès qu\'elle est renseignée ; en attendant, écrivez-nous sur WhatsApp)</span>'

JSONLD = {
    "app": {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Fichéo",
        "applicationCategory": "EducationalApplication",
        "operatingSystem": "Android, Windows, iOS (navigateur web)",
        "inLanguage": "fr-CI",
        "description": "Moins de paperasse, plus de temps pour vos élèves : notes et moyennes calculées, fiches de résultats, test ASER, plan de session et fiche de réflexion.",
        "url": SITE_URL + "/",
        "offers": [
            {"@type": "Offer", "name": "Année scolaire", "price": "2500", "priceCurrency": "XOF"},
            {"@type": "Offer", "name": "Fiches toutes prêtes (trimestre)", "price": "2500", "priceCurrency": "XOF"},
        ],
        "publisher": {"@type": "Organization", "name": "Fichéo", "url": SITE_URL + "/"},
    },
}

HEAD = """<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{url}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#243B7A">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Fichéo">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{site}/og.png?v=2">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Fichéo : toute l’école dans un seul outil">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/logo/ficheo-favicon.svg">
<link rel="apple-touch-icon" href="/logo/ficheo-apple-touch-180.png">
<link rel="preload" href="/polices/source-sans-3-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/polices/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/polices/marque.css">
<link rel="stylesheet" href="/site.css">
{jsonld}</head>
<body>
<a class="skip" href="#contenu">Aller au contenu</a>
<header><div class="wrap">
<a class="marque" href="/" aria-label="Fichéo, accueil"><img class="logo" src="/logo/ficheo-logo-couleur.svg" alt="Fichéo" width="127" height="36"></a>
<nav aria-label="Menu principal"><a class="hide" href="/#fiches">Les modules</a><a class="hide" href="/tarifs">Tarifs</a><a class="hide" href="/faq">FAQ</a><a class="btn btn-ghost btn-sm" href="/app/">Se connecter</a></nav>
</div></header>
<main id="contenu">
"""

FOOT = """</main>
<footer><div class="wrap">
<div class="cols">
<div><img src="/logo/ficheo-logo-couleur.svg" alt="Fichéo" width="113" height="32"><p style="margin:10px 0 0;max-width:26em">Moins de paperasse, plus de temps pour vos élèves. Fait en Côte d'Ivoire 🇨🇮</p>
<p style="margin:14px 0 0"><a class="btn btn-sm wa" href="{wa}" rel="noopener" data-lead="whatsapp">WhatsApp : {wa_affiche}</a></p></div>
<div><h4>Fichéo</h4><ul><li><a href="/#fiches">Les modules</a></li><li><a href="/tarifs">Tarifs</a></li><li><a href="/faq">Questions fréquentes</a></li><li><a href="/installer">Installer Fichéo</a></li><li><a href="/contact">Contact</a></li><li><a href="/app/">Se connecter</a></li></ul></div>
<div><h4>Informations légales</h4><ul><li><a href="/mentions-legales">Mentions légales</a></li><li><a href="/cgu">Conditions d'utilisation</a></li><li><a href="/cgv">Conditions de vente</a></li><li><a href="/confidentialite">Confidentialité</a></li><li><a href="/cookies">Cookies</a></li></ul></div>
</div>
<p class="legal">© {year} Fichéo. Fichéo est un service indépendant : ce n'est pas une application officielle du ministère de l'Éducation nationale. Les fiches reproduisent la mise en page des canevas PNAPAS et des modèles utilisés dans les écoles.</p>
</div></footer>
<script src="/site.js" defer></script>
</body>
</html>
"""

def build():
    urls = []
    for f in sorted(PAGES.glob("*.html")):
        meta_txt, body = f.read_text(encoding="utf-8").split("\n---\n", 1)
        meta = {k.strip(): v.strip() for k, v in (l.split(":", 1) for l in meta_txt.strip().splitlines())}
        path = meta["path"]
        # Adresses courtes (/tarifs) : Cloudflare redirige /tarifs.html vers /tarifs, on évite ce détour
        url = SITE_URL + ("/" if path == "index.html" else "/" + path.removesuffix(".html"))
        jl = "".join('<script type="application/ld+json">' + json.dumps(JSONLD[n.strip()], ensure_ascii=False) + "</script>\n"
                     for n in filter(None, meta.get("jsonld", "").split(",")))
        robots = meta.get("robots", "index,follow")
        body = (body.replace("{{WA}}", wa()).replace("{{WA_AFFICHE}}", WHATSAPP_AFFICHE)
                    .replace("{{EMAIL}}", EMAIL_SPAN).replace("{{SITE}}", SITE_URL)
                    .replace("{{MAJ}}", TODAY.strftime("%d/%m/%Y")))
        page = (HEAD.format(title=html.escape(meta["title"]), description=html.escape(meta["description"]), url=url,
                            robots=robots, site=SITE_URL, jsonld=jl)
                + body + FOOT.format(wa=wa(), wa_affiche=WHATSAPP_AFFICHE, year=TODAY.year))
        (OUT / path).write_text(page, encoding="utf-8")
        if robots.startswith("index"):
            urls.append(url)
        print("  ", path)
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{u}</loc><lastmod>{TODAY.isoformat()}</lastmod></url>\n" for u in urls)
        + "</urlset>\n", encoding="utf-8")
    (OUT / "robots.txt").write_text(
        "User-agent: *\nDisallow: /app/\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: " + SITE_URL + "/sitemap.xml\n", encoding="utf-8")
    print("   sitemap.xml, robots.txt")

# Connaissances de l'assistant de support (src/support.js) : texte des pages FAQ, tarifs et installation,
# refait à chaque construction pour rester fidèle à ce que voient les visiteurs.
import re
def texte_page(nom):
    body = (PAGES / f"{nom}.html").read_text(encoding="utf-8").split("\n---\n", 1)[1]
    body = body.replace("{{WA_AFFICHE}}", "+225 " + WHATSAPP_AFFICHE).replace("{{WA}}", "WhatsApp").replace("{{EMAIL}}", "(email : voir le site)").replace("{{SITE}}", "").replace("{{MAJ}}", "")
    body = re.sub(r"<(script|style)\b.*?</\1>", "", body, flags=re.S)
    body = re.sub(r"<summary[^>]*>", "\nQuestion : ", body)
    body = re.sub(r"</summary>", "\nRéponse : ", body)
    body = re.sub(r"<(h[1-4])[^>]*>", "\n## ", body)
    body = re.sub(r"<li[^>]*>", "\n- ", body)
    body = re.sub(r"<(p|div|br|details|tr)\b[^>]*>", "\n", body)
    t = html.unescape(re.sub(r"<[^>]+>", "", body))
    t = re.sub(r"[ \t]+", " ", t)
    return re.sub(r"\n\s*\n+", "\n", t).strip()

def connaissances():
    parts = [f"### Page « {titre} »\n{texte_page(nom)}" for nom, titre in (("faq", "Questions fréquentes"), ("tarifs", "Tarifs"), ("installer", "Installer Fichéo"))]
    out = ("// FABRIQUÉ par site/build.py à partir de site/pages (faq, tarifs, installer) : ne pas modifier à la main.\n"
           "export const PAGES_SUPPORT = " + json.dumps("\n\n".join(parts), ensure_ascii=False) + ";\n")
    (ROOT / "src" / "support-pages.js").write_text(out, encoding="utf-8")
    print("   src/support-pages.js")

if __name__ == "__main__":
    build()
    connaissances()
