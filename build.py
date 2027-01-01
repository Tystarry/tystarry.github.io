"""Assemble the public TY workspace. Only listed assets enter the Pages artifact."""
from pathlib import Path
import base64
import hashlib
import json
import re
import shutil

out = Path("dist")
out.mkdir(exist_ok=True)
(out / "media").mkdir(exist_ok=True)
(out / "baked").mkdir(exist_ok=True)

index = Path("index.html").read_text(encoding="utf-8")
files = ('studio.css', 'archive.css', 'quiet.css', 'float.css', 'ty-freehand.css', 'icons.js', 'catalog.js', 'tools.js', 'diagnostic.js', 'library.js', 'light.js', 'board.js', 'guard.js', 'archive.js', 'research.js', 'atelier.js', 'canvas.js', 'float.js', 'studio.js', 'ty-companion.js', 'ty-yarn.js', 'rights.css', 'rights.js')
for name in files:
    version = hashlib.sha256(Path(name).read_bytes()).hexdigest()[:12]
    if f'"/{name}?v={version}"' not in index:
        raise ValueError(f"Update the version for {name} in index.html to {version}")
    shutil.copyfile(name, out / name)
for name in ("index.html", "LICENSE-icons.txt", ".nojekyll"):
    shutil.copyfile(name, out / name)

catalog = Path("catalog.js").read_text(encoding="utf-8")
assets = json.loads(catalog.split(" = ", 1)[1].strip().rstrip(";"))
seen = set()
for asset in assets:
    number = int(asset["id"])
    if asset.get("archive", {}).get("publicRelease") is False or asset.get("archive", {}).get("release"):
        raise ValueError(f"Unreviewed source for {number}")
    if number < 0 or number in seen or number == 224:
        raise ValueError(f"Unexpected id {number}")
    seen.add(number)
    if any(k in asset for k in ("sourceFile", "custom", "localRef", "originalURL")):
        raise ValueError(f"Unexpected local data in {number}")
    if asset.get("webPreview") and asset["url"] != f"/media/{number}.webp":
        raise ValueError(f"Unexpected preview URL for {number}")
    for tag in ("", "s"):
        target = Path("media") / f"{number}{tag}.webp"
        data = base64.b64decode(Path(str(target) + ".b64").read_bytes(), validate=True)
        if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
            raise ValueError(f"Unexpected WebP data for {number}")
        if not tag and asset.get("webPreview"):
            if len(data) != asset["size"] or hashlib.sha256(data).hexdigest() != asset["hash"]:
                raise ValueError(f"Invalid WebP preview for {number}")
        (out / target).write_bytes(data)
    if asset["type"] == "hdri":
        table = Path("baked") / f"{number}.js"
        shutil.copyfile(table, out / table)
total = sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
print(f"TY ready. {len(assets)} assets, {len(assets)*2} previews, {total} bytes.")


