#!/usr/bin/env python3
"""
Build script — produces a single self-contained `index.html` from `src/`.

  python3 build.py

Sources:
  src/index.template.html   markup (placeholders: {{IMG_*}}, {{FONT_VAZIR}})
  src/style.css             styles
  src/main.js               behaviour
  fonts/Vazirmatn[wght].woff2  fallback font (inlined as data URI)
  img/*.png                 logos (inlined as data URIs)

Peyda font files are referenced as external `fonts/Peyda-<weight>.woff2`
(see fonts/README.txt) so you can drop your licensed files in place.
"""
import base64, pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"

def data_uri(path: pathlib.Path) -> str:
    mime = {".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2"}[path.suffix.lower()]
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()

html = (SRC / "index.template.html").read_text(encoding="utf-8")
# Only reference licensed Peyda weights actually supplied by the customer.
html = re.sub(r'@font-face\{font-family:"Peyda";src:url\("fonts/(Peyda-\d+\.woff2)"\)[^}]*\}',
              lambda m: m.group(0) if (ROOT / "fonts" / m.group(1)).is_file() else "", html)
css = (SRC / "style.css").read_text(encoding="utf-8")
js = (SRC / "details.js").read_text(encoding="utf-8") + "\n" + (SRC / "main.js").read_text(encoding="utf-8") + "\n" + (SRC / "drilldown.js").read_text(encoding="utf-8") + "\n" + (SRC / "search.js").read_text(encoding="utf-8")

html = html.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + css + "\n</style>")
html = html.replace('<script src="js/main.js"></script>', "<script>\n" + js + "\n</script>")

assets = {
    "{{IMG_NOOR}}": ROOT / "img/noor-logo.png",
    "{{IMG_SEPEH_EMBLEM}}": ROOT / "img/sepeh-emblem.png",
    "{{IMG_SEPEH_FULL}}": ROOT / "img/sepeh-full.png",
    "{{FONT_VAZIR}}": ROOT / "fonts/Vazirmatn[wght].woff2",
}
for token, path in assets.items():
    html = html.replace(token, data_uri(path))

leftover = re.findall(r"\{\{[A-Z_]+\}\}", html)
if leftover:
    raise SystemExit(f"Unreplaced placeholders: {set(leftover)}")

out = ROOT / "index.html"
out.write_text(html, encoding="utf-8")
print(f"built {out} ({out.stat().st_size/1024:.0f} KB)")
