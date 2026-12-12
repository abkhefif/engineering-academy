# Génère dist/cards.json à partir du glossaire et des parcours. Lancer : python3 content/cards_src.py
# Une carte par terme ; le « set » est la catégorie du parcours qui contient la notion du terme.
import json, pathlib, unicodedata, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
gl = json.load(open(ROOT / "dist" / "glossary.json", encoding="utf-8"))["terms"]
co = json.load(open(ROOT / "dist" / "courses.json", encoding="utf-8"))["courses"]
SET_STYLE = {  # couleur et symbole par set (le visuel final est du ressort de Codex)
  "cpp": ("#7c5cff", "memory"), "conc": ("#ff7a45", "threads"), "dds": ("#1fa2ff", "network"), "net": ("#14b8a6", "bits"),
  "web": ("#f59e0b", "browser"), "sim": ("#22c55e", "radar"), "algo": ("#e11d48", "chart"), "arch": ("#64748b", "blueprint")}
def cid(term):
    s = unicodedata.normalize("NFD", term); s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", s))
unit_set = {u["id"]: c for c in co for u in c["units"]}
sets, cards = [], []
for c in co:
    color, symbol = SET_STYLE.get(c["id"], ("#888888", "card"))
    members = [g for g in gl if unit_set.get(g["unit"], {}).get("id") == c["id"]]
    sets.append({"id": c["id"], "title": c["title"], "color": color, "symbol": symbol, "size": len(members)})
    for n, g in enumerate(members, 1):
        cards.append({"id": cid(g["term"]), "term": g["term"], "short": g["short"], "detail": g["detail"], "confusion": g["confusion"],
                      "set": c["id"], "number": n, "unit": g["unit"], "related": g["related"]})
ids = [c["id"] for c in cards]
assert len(ids) == len(set(ids)), "identifiants de cartes en double"
json.dump({"schemaVersion": 1, "sets": sets, "cards": cards}, open(ROOT / "dist" / "cards.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"{len(cards)} cartes, {len(sets)} sets : " + ", ".join(f"{s['id']} {s['size']}" for s in sets))
