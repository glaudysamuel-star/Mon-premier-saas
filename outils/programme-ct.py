#!/usr/bin/env python3
# Outil hors ligne (non utilisé par le site). Entrées : textes des PDF « Programme et guides » CP1 à CM2 (apprendre.auf.org),
# extraits par « pdftotext -layout », nommés CP1.txt … CM2.txt ; les numéros de ligne de SEGMENTS valent pour ces textes.
# Associe chaque semaine des progressions de Fichéo (public/app/progressions.js) à la compétence et au thème
# du programme éducatif officiel (textes extraits des PDF par pdftotext -layout).
import re, json, sys, unicodedata

PROG_DIR = sys.argv[1]
APP = sys.argv[2]  # public/app/progressions.js
SEGMENTS = {  # première ligne « PROGRAMME » de chaque discipline (fichiers .txt)
    "CP1": [("aec", 271), ("edhc", 1801), ("eps", 3153), ("fr", 3788), ("maths", 7153)],
    "CP2": [("aec", 270), ("edhc", 1663), ("eps", 2988), ("fr", 3555), ("maths", 6985)],
    "CE1": [("aec", 300), ("edhc", 1216), ("eps", 2260), ("fr", 2688), ("maths", 6108), ("hg", 7166), ("sciences", 7997)],
    "CE2": [("aec", 294), ("edhc", 1195), ("eps", 2243), ("fr", 2747), ("maths", 6234), ("hg", 7457), ("sciences", 8315)],
    "CM1": [("aec", 285), ("edhc", 1323), ("eps", 2488), ("fr", 3172), ("hg", 6829), ("maths", 7693), ("sciences", 9228)],
    "CM2": [("aec", 294), ("edhc", 1473), ("eps", 2737), ("fr", 3539), ("hg", 7325), ("maths", 8285), ("sciences", 9920)],
}
FR = {"eo": 1, "lecture": 2, "ecriture": 2, "ee": 3, "et1": 4, "et2": 4, "poesie": 1}
STOP = set("le la les l un une des de du d et a au aux en par pour sur dans avec ses son sa leur leurs ce cette ces est on se s qui que poeme suite evaluation remediation seance seances lecon".split())

def norm(t):
    t = unicodedata.normalize("NFD", t.replace("{", "à")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]", " ", t)
def mots(t): return {m for m in norm(t).split() if len(m) > 2 and m not in STOP}
def propre(t):
    t = t.replace("{", "à").replace("’", "’")
    t = re.sub(r"\s+", " ", t).strip(" :.-;")
    return t

R_COMP = re.compile(r"^\s*COMP[EÉ]TENCE\s*(\d)\s*[:.]?\s*(.*)$", re.I)
R_THEME = re.compile(r"^\s*TH[EÈ]ME\s*:?\s*(\d*)\s*[:.]?\s*(.*)$", re.I)
R_LECON = re.compile(r"^\s*LE[CÇ]ON\s*(\d*)\s*[:.]?\s*(.*)$", re.I)
STRUCT = re.compile(r"^\s*(TH[EÈ]ME|LE[CÇ]ON|EXEMPLE|HABILET|COMP[EÉ]TENCE|EXPRESSION|LECTURE|POESIE|●)", re.I)

ACCENTS = {"realisation": "réalisation", "cote d’ivoire": "Côte d’Ivoire", "côte d’ivoire": "Côte d’Ivoire", "coted’ivoire": "Côte d’Ivoire",
  "geometrie": "géométrie", "operations": "opérations", "reperes": "repères", "regles": "règles", "hygiene": "hygiène",
  "democratiques": "démocratiques", "republique": "République", "recit": "récit", "ecole": "école", "sante": "santé",
  "activites": "activités", "economiques": "économiques", "societes": "sociétés", "interieur": "intérieur", "differences": "différences",
  "pre-numeriques": "prénumériques", "etre": "être", "etres": "êtres", "electrique": "électrique", "equilibre": "équilibre",
  "developpement": "développement", "familiere": "familière", "evenements": "événements", "feminins": "féminins", "fetes": "fêtes",
  "societe": "société", "unites": "unités", "complements": "compléments", "present": "présent", "imperatif": "impératif",
  "determinants": "déterminants", "passe compose": "passé composé", "graphemes": "graphèmes", "composees": "composées",
  "europe": "Europe", "afrique": "Afrique", "nternational": "international", "lesoutils": "les outils", "geographie": "géographie",
  "prononciation": "prononciation", "a prononciation": "à prononciation", "a graphie": "à graphie", "a l’indicatif": "à l’indicatif",
  "de la colonisation a nos jours": "de la colonisation à nos jours", "(dih)": "(DIH)", "tic": "TIC"}
def phrasee(t):
    # « LA FAMILLE ET LE TRAVAIL » → « La famille et le travail » (texte officiel, casse adoucie, accents des majuscules rétablis)
    t = re.sub(r"^\s*[IVX]+\s*:\s*", "", t)
    t = re.split(r"\s+Cours\s*:|\s+date$", t)[0].strip()
    avant = t.split("(")[0]
    if avant == avant.upper(): t = avant[:1] + avant[1:].lower() + (("(" + t.split("(", 1)[1]) if "(" in t else "")
    for a, b in sorted(ACCENTS.items(), key=lambda x: -len(x[0])):
        t = re.sub(r"(?<![\wÀ-ÿ])" + re.escape(a) + r"(?![\wÀ-ÿ])", b, t, flags=re.I) if a.lower() == a else t
    t = t[:1].upper() + t[1:]
    return t.strip()

def phrase(lines, i, premier):
    t = premier
    j = i + 1
    while j < len(lines) and j < i + 4 and lines[j].strip() and not STRUCT.match(lines[j]) and not t.rstrip().endswith("."):
        t += " " + lines[j].strip(); j += 1
    return propre(t)

def entrees(lines, a, b):
    out, comp, ncomp, theme = [], "", 0, ""
    for i in range(a, b):
        l = lines[i]
        m = R_COMP.match(l)
        if m:
            txt = phrase(lines, i, m.group(2)).replace("iettres", "lettres")
            if re.match(r"traiter", txt, re.I):
                if txt == txt.upper(): txt = txt[:1] + txt[1:].lower()
                txt = txt[:1].upper() + txt[1:]
                ncomp, comp, theme = int(m.group(1)), "Compétence %s : %s" % (m.group(1), txt), ""
            elif int(m.group(1)) != ncomp: ncomp, comp, theme = int(m.group(1)), "", ""
            continue
        m = R_THEME.match(l)
        if m and m.group(2).strip() and not re.match(r"\s*life\s*skills?", m.group(2), re.I):
            t = re.split(r"\s{2,}TH[EÈ]ME|\s+Le[cç]on\s*\d", m.group(2), flags=re.I)[0]
            nx = lines[i + 1].strip() if i + 1 < len(lines) else ""
            if t.strip() == t.strip().upper() and nx and nx == nx.upper() and not STRUCT.match(nx) and len(nx) < 60 and re.search(r"[A-Z]", nx): t += " " + nx
            t = re.split(r"\s*NIVEAU\s*:", t, flags=re.I)[0]
            t = phrasee(propre(t))
            if len(t) < 8 or re.search(r"voir progression|&|^\d", t, re.I): continue
            theme = t; out.append((ncomp, comp, theme, theme, i)); continue
        m = R_LECON.match(l)
        if m:
            titre = m.group(2) + " " + (lines[i + 1].strip() if i + 1 < len(lines) and not STRUCT.match(lines[i + 1]) else "")
            out.append((ncomp, comp, theme, titre, i))
    return out

def progressions(path):
    s = open(path, encoding="utf-8").read()
    res = {}
    for niv, corps in re.findall(r"\n  (CP1|CP2|CE1|CE2|CM1|CM2): \{(.*?)\n  \}", s, re.S):
        res[niv] = {}
        for k, txt in re.findall(r"\n    (\w+): `(.*?)`", corps, re.S):
            res[niv][k] = txt
    return res

def semaines(txt):
    out = []
    for ligne in txt.split("\n"):
        m = re.match(r"^(\d+)(?:-(\d+))?:\s*(.*)$", ligne.strip())
        if m: out.append((int(m.group(1)), int(m.group(2) or m.group(1)), m.group(3)))
    return out

prog = progressions(APP)
resultat, stats = {}, {}
for niv, segs in SEGMENTS.items():
    lines = open(f"{PROG_DIR}/{niv}.txt", encoding="utf-8").read().split("\n")
    bornes = segs + [("fin", len(lines))]
    ent = {segs[i][0]: entrees(lines, segs[i][1], bornes[i + 1][1]) for i in range(len(segs))}
    resultat[niv] = {}
    for k, txt in prog.get(niv, {}).items():
        if txt.startswith("@"): continue
        seg = "fr" if k in FR else k
        cand = [e for e in ent.get(seg, []) if e[1] and (seg != "fr" or e[0] == FR[k])]
        if not cand and seg == "fr": cand = [e for e in ent.get(seg, []) if e[1]]
        lignes, prec = [], None
        if k == "poesie":
            # Poésie : la compétence de l'oral ; le thème est celui que la progression officielle donne au poème
            c1 = next((e[1] for e in ent.get("fr", []) if e[0] == 1 and e[1]), "")
            for s1, s2, lec in semaines(txt):
                th = re.split(r"\s*:\s*po[eè]me", lec, flags=re.I)[0].strip()
                if c1 and th and th != lec.strip(): lignes.append(f"{s1}{'-' + str(s2) if s2 != s1 else ''}: {c1}|{th}"); prec = th
                elif c1 and prec and re.search(r"[ée]valuation", lec, re.I): lignes.append(f"{s1}{'-' + str(s2) if s2 != s1 else ''}: {c1}|{prec}")
            resultat[niv][k] = "\n".join(lignes); continue
        for s1, s2, lec in semaines(txt):
            mw = mots(lec)
            best, sc = None, 0
            for e in cand:
                ew = mots(e[3]) | mots(e[2])
                if not mw or not ew: continue
                v = len(mw & ew) / len(mw)
                if v > sc: best, sc = e, v
            if best and sc >= 0.5: prec = best
            elif re.search(r"[ée]valuation|rem[ée]diation|r[ée]vision", lec, re.I) and prec: best = prec
            else: best = None
            stats.setdefault((niv, k), [0, 0]); stats[(niv, k)][1] += 1
            if best:
                stats[(niv, k)][0] += 1
                lignes.append(f"{s1}{'-' + str(s2) if s2 != s1 else ''}: {best[1]}|{best[2]}")
            else:
                print(f"?? {niv} {k} {s1}: {lec}", file=sys.stderr)
        resultat[niv][k] = "\n".join(lignes)
for (niv, k), (a, n) in sorted(stats.items()): print(f"{niv} {k}: {a}/{n}", file=sys.stderr)
json.dump(resultat, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
compact = {}
for niv, ds in resultat.items():
    compact[niv] = {}
    for k, txt in ds.items():
        C, T, S = [], [], []
        for l in txt.split("\n"):
            if "|" not in l: continue
            sem, ct = l.split(": ", 1); c, t = ct.split("|", 1)
            if c not in C: C.append(c)
            if t and t not in T: T.append(t)
            S.append(f"{sem}:{C.index(c)}.{T.index(t) if t else ''}")
        if S: compact[niv][k] = {"c": C, "t": T, "s": ";".join(S)}
open(sys.argv[4], "w", encoding="utf-8").write(json.dumps(compact, ensure_ascii=False, separators=(",", ":")))
