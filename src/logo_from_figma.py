"""Split the Figma 'Hidab logo' (node 2:504) into horizontal / letters / emblem SVGs."""
import re
from pathlib import Path
LOGO = Path(__file__).resolve().parent.parent / "assets" / "logo"
src = (LOGO / "figma-logo.svg").read_text()
paths = re.findall(r'<path d="([^"]+)"([^>]*)/>', src)
first_x = lambda d: float(re.match(r"M([\d.]+)", d).group(1))
bars = [(d, a) for d, a in paths if first_x(d) < 400 and "V" in d[:40] and first_x(d) < 340]
letters = sorted([(d, a) for d, a in paths if first_x(d) >= 400], key=lambda p: first_x(p[0]))
assert len(bars) == 28 and len(letters) == 5, (len(bars), len(letters))
clean = lambda a: a.replace(' fill="black"', "")
H = 'xmlns="http://www.w3.org/2000/svg" fill="currentColor"'
all_paths = "".join(f'<path d="{d}"{clean(a)}/>' for d, a in paths)
(LOGO / "horizontal.svg").write_text(f'<svg {H} viewBox="0 0 1781.87 330.501">{all_paths}</svg>\n')
(LOGO / "letters.svg").write_text(f'<svg {H} viewBox="448.717 0 1333.153 330.501">' +
    "".join(f'<path class="l" d="{d}"{clean(a)}/>' for d, a in letters) + "</svg>\n")
rects = []
for d, _ in bars:
    x2, y2, x1, y1 = map(float, re.match(r"M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)", d).groups())
    rects.append((x1, y1, x2 - x1, y2 - y1))
rects.sort(key=lambda r: (round(r[0]), r[1]))
(LOGO / "emblem.svg").write_text(f'<svg {H} viewBox="0 1.68 336.99 328.82">' +
    "".join(f'<rect x="{x:g}" y="{y:g}" width="{w:.3f}" height="{h:.3f}"/>' for x, y, w, h in rects) + "</svg>\n")
print("ok", len(rects), "bars")
