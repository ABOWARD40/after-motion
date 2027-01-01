#!/usr/bin/env python3
"""Lee los paquetes del dueño, tira lo roto, quita duplicados y deja el catálogo."""
import hashlib, json, os, re, subprocess, zipfile
from collections import defaultdict

A4 = "/tmp/packs/a4/قوالب"
PACKS = "/tmp/packs/p6/Templates"
LIBS = "/tmp/packs/p6/Libraries"
PROMPTS = "/tmp/packs/ae/مكتبة-برومبتات-الموشن"
OUT = "/workspace/ui/public/mine"
SCORE = {"high": 3, "medium": 2, "low": 1}

def norm(text):
    text = (text or "").lower()
    text = re.sub(r"[^a-z0-9\u0600-\u06ff]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()

def content_key(project):
    items = project.get("items") or []
    blob = json.dumps([( (i.get("title") or {}).get("text"), ((i.get("title") or {}).get("graphic") or {}).get("code", "")[:400]) for i in items[:3]], ensure_ascii=False)
    return hashlib.sha1(blob.encode()).hexdigest()[:16]

candidates = []

for root, dirs, files in os.walk(A4):
    if "template.primecut" not in files:
        continue
    meta = json.load(open(os.path.join(root, "metadata.json"), encoding="utf-8"))
    project = json.load(open(os.path.join(root, "template.primecut"), encoding="utf-8"))
    thumb = os.path.join(root, "thumbnail.jpg")
    candidates.append({
        "pack": "a4",
        "slug": meta.get("slug") or os.path.basename(root),
        "pm": "",
        "title_ar": meta.get("title_ar") or "",
        "title_en": meta.get("title_en") or "",
        "category_ar": (meta.get("categories_ar") or ["غير مصنف"])[0],
        "category": (meta.get("categories") or ["Uncategorized"])[0],
        "score": SCORE.get(str(meta.get("fidelity")), 0),
        "prompt": meta.get("prompt") or "",
        "fields": bool(meta.get("editable_controls")),
        "thumb": thumb if os.path.exists(thumb) else "",
        "project": project,
    })

for name in sorted(os.listdir(PACKS)):
    if not name.endswith(".primecutpack"):
        continue
    pm = name.split("_")[1] if name.startswith("PM_") else ""
    title = name[len("PM_0000_"):-len(".primecutpack")].replace("_", " ")
    with zipfile.ZipFile(os.path.join(PACKS, name)) as z:
        project = json.loads(z.read("proyecto.primecut"))
    candidates.append({
        "pack": "pack",
        "slug": "",
        "pm": pm,
        "title_ar": "",
        "title_en": project.get("name") or title,
        "category_ar": "قوالب",
        "category": "Templates",
        "score": 1,
        "prompt": "",
        "fields": "ajusteTexto" in json.dumps(project),
        "thumb": "",
        "project": project,
    })

for name in sorted(os.listdir(LIBS)):
    if not name.endswith(".primecutlib"):
        continue
    with zipfile.ZipFile(os.path.join(LIBS, name)) as z:
        data = json.loads(z.read("biblioteca.json"))
    for item in data.get("proyectos") or []:
        file = item.get("data") or item
        if not isinstance(file, dict) or file.get("version") != 1:
            continue
        candidates.append({
            "pack": "lib",
            "slug": str(item.get("id") or ""),
            "pm": "",
            "title_ar": "",
            "title_en": item.get("name") or item.get("id") or "",
            "category_ar": "قوالب",
            "category": "Templates",
            "score": 1,
            "prompt": "",
            "fields": "ajusteTexto" in json.dumps(file),
            "thumb": "",
            "project": file,
        })

# Validación de forma: el motor exige version 1, clips e items.
valid = []
broken = []
for item in candidates:
    project = item["project"]
    ok = isinstance(project, dict) and project.get("version") == 1 and isinstance(project.get("clips"), list) and project["clips"]
    if ok:
        valid.append(item)
    else:
        broken.append(item["title_en"] or item["slug"])

parent = list(range(len(valid)))

def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i

def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra

index = defaultdict(list)
for i, item in enumerate(valid):
    keys = []
    if item["slug"]:
        keys.append("slug:" + norm(item["slug"]).replace("mi ", ""))
    if item["pm"]:
        keys.append("pm:" + item["pm"])
    if item["title_en"]:
        keys.append("title:" + norm(item["title_en"]))
    if item["title_ar"]:
        keys.append("ar:" + norm(item["title_ar"]))
    if item["prompt"]:
        keys.append("prompt:" + hashlib.sha1(norm(item["prompt"]).encode()).hexdigest()[:12])
    keys.append("body:" + content_key(item["project"]))
    for key in keys:
        index[key].append(i)

for ids in index.values():
    for other in ids[1:]:
        union(ids[0], other)

groups = defaultdict(list)
for i in range(len(valid)):
    groups[find(i)].append(valid[i])

def rank(item):
    return (
        item["score"],
        1 if item["fields"] else 0,
        1 if item["title_ar"] else 0,
        1 if item["thumb"] else 0,
        1 if item["pack"] == "a4" else 0,
    )

survivors = [max(group, key=rank) for group in groups.values()]
duplicates = len(valid) - len(survivors)

os.makedirs(os.path.join(OUT, "projects"), exist_ok=True)
os.makedirs(os.path.join(OUT, "thumbs"), exist_ok=True)
catalog = []
by_cat = defaultdict(int)
for n, item in enumerate(sorted(survivors, key=lambda x: (x["category_ar"], x["title_ar"] or x["title_en"]))):
    ident = f"mine-{n:04d}"
    path = os.path.join(OUT, "projects", ident + ".json")
    json.dump(item["project"], open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    thumb_name = ""
    if item["thumb"]:
        thumb_name = ident + ".webp"
        subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", item["thumb"], "-vf", "scale=320:-1", os.path.join(OUT, "thumbs", thumb_name)])
    catalog.append({
        "id": ident,
        "name": item["title_ar"] or item["title_en"],
        "nameEn": item["title_en"],
        "note": item["category_ar"],
        "category": item["category_ar"],
        "slug": item["slug"],
        "poster": f"mine/thumbs/{thumb_name}" if thumb_name else "",
        "file": f"mine/projects/{ident}.json",
        "ratio": item["project"].get("format") or "16:9",
    })
    by_cat[item["category_ar"]] += 1

json.dump(catalog, open(os.path.join(OUT, "catalog.json"), "w", encoding="utf-8"), ensure_ascii=False)

# Prompts: todos los txt, saltando los que ya tienen plantilla superviviente.
kept_slugs = {item["slug"] for item in survivors if item["slug"]}
prompts = []
skipped = 0
for root, dirs, files in os.walk(PROMPTS):
    for name in files:
        if not name.endswith(".txt") or name == "README.txt":
            continue
        text = open(os.path.join(root, name), encoding="utf-8").read().strip()
        slug = name[:-4].split("--", 1)[0]
        if slug in kept_slugs:
            skipped += 1
            continue
        category = os.path.basename(root)
        prompts.append({"id": slug, "category": category, "text": text[:4000]})
json.dump(prompts, open(os.path.join(OUT, "prompts.json"), "w", encoding="utf-8"), ensure_ascii=False)

report = {
    "candidates": len(candidates),
    "broken": len(broken),
    "duplicates_removed": duplicates,
    "added": len(catalog),
    "by_category": dict(by_cat),
    "prompts_kept": len(prompts),
    "prompts_skipped_existing_template": skipped,
    "packs": {
        "a4": sum(1 for c in candidates if c["pack"] == "a4"),
        "pack": sum(1 for c in candidates if c["pack"] == "pack"),
        "lib": sum(1 for c in candidates if c["pack"] == "lib"),
    },
}
json.dump(report, open("/tmp/mine-report.json", "w"), ensure_ascii=False, indent=2)
print(json.dumps(report, ensure_ascii=False, indent=2))
