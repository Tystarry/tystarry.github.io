"""Prepare a static website from the TY web bundle. Requires only Python 3."""
from pathlib import Path
import base64
import json
import shutil

out = Path("dist")
out.mkdir(exist_ok=True)
for name in ("index.html", "studio.css", "studio.js", "board.js", "tools.js",
             "diagnostic.js", "icons.js", "library.js", "light.js", "catalog.js",
             "LICENSE-icons.txt", ".nojekyll"):
    shutil.copyfile(name, out / name)

(out / "media").mkdir(exist_ok=True)
(out / "baked").mkdir(exist_ok=True)
catalog = Path("catalog.js").read_text(encoding="utf-8")
assets = json.loads(catalog.split(" = ", 1)[1].strip().rstrip(";"))
for asset in assets:
    number = int(asset["id"])
    for tag in ("", "s"):
        target = Path("media") / f"{number}{tag}.webp"
        data = base64.b64decode(Path(str(target) + ".b64").read_bytes(), validate=True)
        if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
            raise ValueError(f"Unexpected WebP data for {number}")
        (out / target).write_bytes(data)
    if asset["type"] == "hdri":
        table = Path("baked") / f"{number}.js"
        shutil.copyfile(table, out / table)
print(f"TY ready. {len(assets)} assets, {len(assets)*2} previews.")
