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


def add_faq_schema(page: str, lang: str) -> str:
    """FAQPage JSON-LD for search and answer engines, read from the FAQ rendered on this page."""
    import html as _html
    import json as _json
    items = re.findall(r'id="faq-q\d"[^>]*><span>(.*?)</span>.*?<div class="faq-a"[^>]*><div>(.*?)</div></div>', page, re.S)
    items = [(q, re.sub(r'<a class="faq-dir".*?</a>', "", ans).replace("</p><p", "</p> <p")) for q, ans in items]
    if not items:
        return page
    clean = lambda s: _html.unescape(re.sub(r"<[^>]+>", "", s)).replace("\u00a0", " ").strip()
    data = {"@context": "https://schema.org", "@type": "FAQPage", "inLanguage": lang,
            "mainEntity": [{"@type": "Question", "name": clean(q),
                            "acceptedAnswer": {"@type": "Answer", "text": clean(ans)}} for q, ans in items]}
    tag = '<script type="application/ld+json">' + _json.dumps(data, ensure_ascii=False) + "</script>\n"
    return page.replace("</head>", tag + "</head>", 1)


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
en = add_faq_schema(out, "en")
(ROOT / "index.html").write_text(en)
print("index.html written,", len(en), "bytes")

# Arabic page: the same template with the Arabic copy swapped in, served from /ar/ (paths point one level up)
import re as _re
import sys as _sys
_sys.path.insert(0, str(ROOT / "src"))
from ar import AR, COUNTRIES  # noqa: E402

ar = out
for en, tr in AR:
    if en not in ar:
        raise SystemExit("Arabic copy no longer matches the template: " + en[:80])
    ar = ar.replace(en, tr)
for en, tr in COUNTRIES.items():
    ar = _re.sub(r'(<option value="[A-Z]{2}" data-dial="[^"]+"(?: selected)?>)' + _re.escape(en) + r' \(', lambda m: m.group(1) + tr + ' (', ar)
ar = _re.sub(r'((?:src|href|poster|data-webm)=")(assets/|styles\.css|main\.js)', r'\1../\2', ar)
ar = ar.replace('<link rel="stylesheet"', '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
                '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;600;700&display=swap">\n<link rel="stylesheet"', 1)
(ROOT / "ar").mkdir(exist_ok=True)
ar = add_faq_schema(ar, "ar")
(ROOT / "ar" / "index.html").write_text(ar)
print("ar/index.html written,", len(ar), "bytes")
