"""Build the French verbs import files from Lefff (french-verbs-lefff 3.4.0).

Usage: python build.py <lefff.json> <transitive.json> <out-dir>
(the repo keeps the output in data/dataset/)

Outputs:
  french_verbs.jsonl   one verb per line, nested structure (source of truth)
  verbs.csv            one row per verb (metadata)
  conjugations.csv     one row per conjugated form (long format)
  issues.csv           records flagged for the later cleanup pass
"""
import csv, json, sys, os

src, transitive_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
raw = json.load(open(src, encoding="utf-8"))
transitive = set(json.load(open(transitive_path, encoding="utf-8")))

# From french-verbs 5.4.0 (always conjugated with être), plus advenir and éclore
ETRE = {"advenir", "aller", "apparaître", "arriver", "décéder", "devenir", "échoir", "éclore", "entrer",
        "intervenir", "mourir", "naitre", "naître", "partir", "parvenir", "provenir", "redevenir",
        "repartir", "rester", "resurvenir", "retomber", "revenir", "survenir", "tomber", "venir"}
# Take être when intransitive, avoir when they have a direct object
BOTH = {"monter", "remonter", "descendre", "redescendre", "sortir", "ressortir", "rentrer",
        "retourner", "passer", "repasser"}

# Not verbs: Lefff tags these presentatives and stray tokens as verbs
JUNK = {"uw", "uwSe", "voici", "voilà", "revoici", "revoilà"}
# Misspelled duplicates of a verb Lefff also has (débarasser: débarrasser). Each one has no
# Wiktionnaire entry while the correct spelling does.
MISSPELLED = {
    "baîller", "baîllonner", "coincider", "compacifier", "conjuger", "débarasser", "désaisir",
    "désarmorcer", "dessaisonaliser", "draîner", "emmitouffler", "enchasser", "entâcher", "essoufler",
    "exarcerber", "exhalter", "grâcier", "grangrener", "hypotéquer", "reclamer", "recompenser",
    "réditer", "rééxaminer", "revéler", "téléscoper", "tintinabuler",
}
# Transitive verbs missing from the transitive list (it gates the passive voice)
TRANSITIVE = {
    "lire", "offrir",
    "accroître", "aluminiser", "avorter", "bipper", "blasphémer", "boxer", "brillantiner", "briquer",
    "castagner", "catalyser", "cémenter", "cendrer", "chaparder", "chiquer", "coacher", "complexer",
    "computer", "contrer", "couillonner", "courrieler", "creuser", "cuisiner", "débuguer", "déboussoler",
    "décérébrer", "décongeler", "décorer", "dégueulasser", "dépiter", "déresponsabiliser", "désendetter",
    "destructurer", "déviriliser", "diligenter", "distordre", "dynamiser", "échographier", "écoeurer",
    "écumer", "embrasser", "enrhumer", "entrapercevoir", "entrecroiser", "excaver", "excepter",
    "exemplifier", "feinter", "fiabiliser", "filialiser", "financer", "flamber", "flasher", "fondre",
    "fusionner", "gaspiller", "globaliser", "héliporter", "humidifier", "imiter", "instrumenter", "langer",
    "laper", "marginaliser", "maximiser", "mécaniser", "microfilmer", "multiplexer", "museler",
    "occidentaliser", "pâturer", "penser", "perforer", "phagocyter", "picorer", "piétiner", "pirater",
    "placardiser", "pleurer", "postposer", "ramifier", "réaménager", "réanimer", "redémarrer", "rediriger",
    "rééquilibrer", "réessayer", "ressayer", "retraiter", "retransmettre", "revivre", "révulser", "router",
    "saouler", "siffler", "solariser", "sulfurer", "superviser", "surinvestir", "suriner", "télédiriger",
    "tester", "tisonner", "truander", "twitter", "urbaniser", "vasectomiser", "verbaliser", "vilipender",
}
# Lefff merges two homonyms into one entry and mixes their conjugations. Keep the
# common meaning, conjugated like a model verb: verb -> (model, model stem, stem)
FROM_MODEL = {
    "ressortir": ("sortir", "s", "ress"),     # go out again (not "ressortir à", 2nd group)
    "saillir": ("cueillir", "cueill", "saill"),  # stick out (not "gush", 2nd group)
}
# No direct object in modern French. The transitive list counts a verb if any sense,
# however rare or archaic, takes one. saillir: the kept meaning takes no object.
INTRANSITIVE = {
    "saillir",
    # intransitive, or an indirect object only (nuire à, consister en)
    "accéder", "appartenir", "consister", "dormir", "hésiter", "mentir", "nuire", "persister",
    "plaire", "remédier", "ressembler", "résulter", "rire", "succéder", "survivre", "tousser",
    # impersonal
    "ensuivre", "falloir",
    # pronominal only (s'abstenir, se souvenir)
    "abstenir", "agenouiller", "écrier", "emparer", "enfuir", "enquérir", "évanouir", "extasier",
    "fier", "insurger", "réfugier", "souvenir", "targuer",
}

# Lefff code -> (mood, tense)
TENSES = {
    "P": ("indicatif", "present"), "I": ("indicatif", "imparfait"),
    "J": ("indicatif", "passe_simple"), "F": ("indicatif", "futur_simple"),
    "S": ("subjonctif", "present"), "T": ("subjonctif", "imparfait"),
    "C": ("conditionnel", "present"), "Y": ("imperatif", "present"),
}

def group_of(inf, g):
    if inf == "aller":
        return 3
    if inf.endswith("er"):
        return 1
    if inf.endswith(("ir", "ïr")) and g and g.endswith(("issant", "ïssant")):  # haïr, amuïr
        return 2
    return 3

def nz(x):
    return None if x in (None, "NA", "") else x

def from_model(model, old, new):
    """Every form of the model verb with its stem swapped (sortir -> ressortir)."""
    def swap(x):
        if x in (None, "NA", ""):
            return x
        assert x.startswith(old), (model, x)
        return new + x[len(old):]
    return {code: [swap(x) for x in forms] for code, forms in raw[model].items()}

for inf, model in FROM_MODEL.items():
    raw[inf] = from_model(*model)

records, issues = [], []
for inf in sorted(raw.keys() - JUNK - MISSPELLED):
    v = raw[inf]
    g = nz((v.get("G") or [None])[0])
    k = v.get("K") or []
    rec = {
        "infinitive": inf,
        "group": group_of(inf, g),
        "auxiliary": "être" if inf in ETRE else "avoir/être" if inf in BOTH else "avoir",
        "transitive": (inf in transitive or inf in TRANSITIVE) and inf not in INTRANSITIVE,
        "participles": {
            "present": g,
            "past": dict(zip(["ms", "mp", "fs", "fp"], [nz(x) for x in (k + [None] * 4)[:4]])),
        },
        "tenses": {},
        "source": "lefff-3.4.0",
    }
    for code, (mood, tense) in TENSES.items():
        forms = v.get(code)
        rec["tenses"].setdefault(mood, {})[tense] = [nz(x) for x in forms] if forms else None
    missing = [f"{m}.{t}" for m, ts in rec["tenses"].items() for t, f in ts.items() if f is None]
    if not g: missing.append("participles.present")
    if not k: missing.append("participles.past")
    if missing or not inf.isalpha() and "-" not in inf and "'" not in inf:
        issues.append({"infinitive": inf, "problem": "missing: " + ", ".join(missing) if missing else "odd infinitive"})
    records.append(rec)

with open(f"{out}/french_verbs.jsonl", "w", encoding="utf-8") as f:
    for r in records:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")

with open(f"{out}/verbs.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["infinitive", "group", "auxiliary", "transitive", "participle_present",
                "participle_past_ms", "participle_past_mp", "participle_past_fs", "participle_past_fp", "source"])
    for r in records:
        p = r["participles"]
        w.writerow([r["infinitive"], r["group"], r["auxiliary"], str(r["transitive"]).lower(), p["present"] or "",
                    *[p["past"][x] or "" for x in ("ms", "mp", "fs", "fp")], r["source"]])

n = 0
with open(f"{out}/conjugations.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["infinitive", "mood", "tense", "person", "form"])
    for r in records:
        for mood, ts in r["tenses"].items():
            for tense, forms in ts.items():
                for i, form in enumerate(forms or []):
                    if form:
                        w.writerow([r["infinitive"], mood, tense, i + 1, form]); n += 1

with open(f"{out}/issues.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["infinitive", "problem"]); w.writeheader(); w.writerows(issues)

print(len(records), "verbs;", n, "forms;", len(issues), "flagged")
from collections import Counter
print(Counter(r["group"] for r in records), Counter(r["auxiliary"] for r in records),
      sum(r["transitive"] for r in records), "transitive")
