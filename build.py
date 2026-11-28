# Run this after adding/changing anything in repos/<RepoName>/ then upload the repo again.
import json, os, re
from urllib.parse import quote
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "repos")
IMG = ["png", "ico", "svg", "jpg", "jpeg", "webp", "gif"]
HIDDEN = {"notes.md", "meta.json", "index.json"}
nat = lambda x: [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", x)]
out = {}
for d in sorted(os.listdir(R)):
    p = os.path.join(R, d)
    if not os.path.isdir(p): continue
    i = {"icon": None, "notes": "", "meta": {}, "files": [], "screens": []}
    sd = os.path.join(p, "screens")
    if os.path.isdir(sd):
        for f in sorted(os.listdir(sd), key=nat):
            if f.rsplit(".", 1)[-1].lower() in IMG:
                i["screens"].append(f"repos/{d}/screens/{quote(f)}?v={int(os.path.getmtime(os.path.join(sd, f)))}")
    for e in IMG:
        if os.path.isfile(os.path.join(p, "icon." + e)):
            i["icon"] = f"repos/{d}/icon.{e}?v={int(os.path.getmtime(os.path.join(p, 'icon.' + e)))}"; break
    for n, k in (("notes.md", "notes"), ("meta.json", "meta")):
        try:
            t = open(os.path.join(p, n), encoding="utf-8").read()
            i[k] = json.loads(t) if k == "meta" else t
        except Exception: pass
    for f in sorted(os.listdir(p)):
        fp = os.path.join(p, f)
        if os.path.isfile(fp) and f.lower() not in HIDDEN and not f.lower().startswith("icon."):
            i["files"].append({"name": f, "url": f"repos/{d}/{quote(f)}", "size": os.path.getsize(fp)})
    out[d] = i
json.dump(out, open(os.path.join(R, "index.json"), "w", encoding="utf-8"), indent=1)
print("Wrote repos/index.json for", len(out), "folders")
