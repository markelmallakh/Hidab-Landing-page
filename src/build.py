"""Inline the brand SVGs into index.html. Run: python3 -I src/build.py (from the landing folder)."""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "assets" / "logo"


def strip(svg: str) -> str:
    svg = re.sub(r"<\?xml[^>]*>", "", svg)
    return re.sub(r"\s+xmlns:xlink=\"[^\"]+\"|\s+version=\"[^\"]+\"", "", svg).strip()


def letters() -> str:
    svg = (LOGO / "letters.svg").read_text()
    svg = re.sub(r'<path class="l" ([^>]*)/>', r'<g class="l"><path \1/></g>', svg)
    return svg.replace("<svg ", '<svg aria-hidden="true" focusable="false" ', 1)


def emblem() -> str:
    """Bars of the H emblem, taken from the Figma logo (node 2:504), ordered left to right."""
    return (LOGO / "emblem.svg").read_text().strip().replace("<svg ", '<svg aria-hidden="true" focusable="false" ', 1)


def horizontal() -> str:
    svg = strip((LOGO / "horizontal.svg").read_text())
    svg = re.sub(r"<g[^>]*>|</g>", "", svg)
    return svg.replace("<svg ", '<svg aria-hidden="true" focusable="false" ', 1)


def forms() -> str:
    return (LOGO / "forms.svg").read_text().replace("<svg ", '<svg aria-hidden="true" focusable="false" ', 1)


tpl = (ROOT / "src" / "index.template.html").read_text()
out = (tpl.replace("{{LETTERS}}", letters())
          .replace("{{LETTERS_FOOT}}", letters())
          .replace("{{EMBLEM}}", emblem())
          .replace("{{HORIZONTAL}}", horizontal())
          .replace("{{FORMS}}", forms()))
# cache-bust the stylesheet and script with a short hash of their contents, so a rebuild is never hidden by the browser cache
for name in ("styles.css", "main.js"):
    v = hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:8]
    out = out.replace(f'"{name}"', f'"{name}?v={v}"')
(ROOT / "index.html").write_text(out)
print("index.html written,", len(out), "bytes")
