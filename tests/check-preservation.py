"""Dependency-free checks: python tests/check-preservation.py"""
from pathlib import Path
import subprocess
import re

ROOT = Path(__file__).resolve().parents[1]
BASE = "00ce2a0d1d7a12d3c0792d6907bf1f42bef7827a"


def original(name):
    return subprocess.check_output(["git", "show", f"{BASE}:{name}"], cwd=ROOT)


current = (ROOT / "index.html").read_text()
before = original("index.html").decode()
# Every pre-existing body element, text node, ID, class, URL, and image is untouched.
# Only explicitly user-requested additions/edits may differ:
#   1. the marked contact addition (contact batch),
#   2. the marked portfolio loading-screen block (user-supplied design),
#   3. the experience wording update (07 -> 10 years), requested verbatim by the user.
def content(html):
    body = html.split("<body>", 1)[1].split("  <script>", 1)[0]
    body = re.sub(r"        <!-- Added contact information -->.*?        <!-- /Added contact information -->\n", "", body, flags=re.S)
    body = re.sub(r"  <!-- Portfolio loading screen .*?  <!-- /Portfolio loading screen -->\n", "", body, flags=re.S)
    # Reverse the sanctioned experience wording so both sides compare equal.
    body = body.replace("10+ years of experience", "7+ years of experience")
    body = body.replace("More than ten years in data operations", "More than seven years in data operations")
    # Reverse the sanctioned hero fix: "Get in Touch" now scrolls to #contact instead
    # of opening a mail client (user audit request: buttons must work properly).
    body = body.replace('<a class="button" href="#contact"><i class="fa-regular fa-envelope" aria-hidden="true"></i> Get in Touch</a>',
                        '<a class="button" href="mailto:mdhdilawardeo@gmail.com"><i class="fa-regular fa-envelope" aria-hidden="true"></i> Get in Touch</a>')
    # Reverse the sanctioned background unification: body now paints the loader-style radial sky.
    body = body.replace('background:var(--bg);background-image:radial-gradient(circle at 50% 45%,#0b132b 0%,#030712 78%)', 'background:var(--bg)')
    # Reverse the sanctioned nav emblem: the loader logo hub added to the left of the navbar.
    body = re.sub(r'<nav class="nav" aria-label="Main navigation">\n    <!-- Nav emblem:.*?<!-- /Nav emblem --><a href="#home">',
                  '<nav class="nav" aria-label="Main navigation"><a href="#home">', body, flags=re.S)
    return body


assert content(current) == content(before), "Original body content or layout markup changed"
# staff_1_1fa0420a.png is user-replaced (sanctioned change: new #OpenToWork portrait,
# same filename so every reference keeps working); it must remain a valid 400x400 PNG.
png = (ROOT / "staff_1_1fa0420a.png").read_bytes()
assert png[:8] == b"\x89PNG\r\n\x1a\n", "portrait must stay a real PNG"
import struct as _struct
_w, _h = _struct.unpack(">II", png[16:24])
assert (_w, _h) == (400, 400), f"portrait dimensions changed: {_w}x{_h}"
# Document health: every id must be unique (SVG gradient ids included) and the
# page must stay well-formed enough for strict parsing of the SVG section.
_all_ids = re.findall(r'id="([^"]+)"', current)
assert len(_all_ids) == len(set(_all_ids)), f"duplicate ids in document: {sorted(i for i in set(_all_ids) if _all_ids.count(i) > 1)}"
for name in ("Porftlio Dilawar.html", "sitemap.xml", "google8dd41935b972ecb2.html"):
    assert (ROOT / name).read_bytes() == original(name), f"{name} changed"
assert current.count("<!-- Added contact information -->") == 1
assert current.count('href="tel:+923040010809"') == 1
assert current.count('href="tel:+447927458449"') == 1
assert current.count('href="https://www.linkedin.com/in/muhammad-dilawar-vhr"') == 1
# Loading screen: exactly one integrated block with its required pieces.
assert current.count("<!-- Portfolio loading screen ") == 1
assert current.count("<!-- /Portfolio loading screen -->") == 1
assert current.count('<div id="portfolio-loader">') == 1
assert current.count('<canvas id="scene-canvas">') == 1
assert current.count('<button class="btn-action" id="btn-enter-portfolio" type="button">') == 1
assert '<noscript><style>#portfolio-loader{display:none!important}</style></noscript>' in current
# Nav emblem (sanctioned addition): exactly one emblem link with the two-layer
# loader logo — spinning tile layer + static {MD} core layer.
assert current.count('<!-- Nav emblem: same loader logo, spinning; static {MD} core -->') == 1
assert current.count('<!-- /Nav emblem -->') == 1
assert current.count('<a class="nav-logo" href="#home"') == 1
assert current.count('<svg class="nav-logo-spin"') == 1
assert current.count('<svg class="nav-logo-core"') == 1
assert current.count('{MD}</text>') == 2  # loader hub + nav emblem core
assert current.count('id="nlHubBase"') == 1
for name in ("assets/motion.css", "assets/motion.js", "assets/contact.css", "assets/loader.css", "assets/loader.js"):
    assert (ROOT / name).is_file(), f"Missing {name}"
    assert name in current, f"Unlinked {name}"
# The experience figure is the only sanctioned original-text change.
assert current.count("10+ years of experience") == 2
assert current.count("7+ years of experience") == 0
assert current.count("More than ten years in data operations") == 1
assert current.count("More than seven years in data operations") == 0
subprocess.run(["node", "--check", "assets/motion.js"], cwd=ROOT, check=True)
subprocess.run(["node", "--check", "assets/loader.js"], cwd=ROOT, check=True)
# Check the retained inline controller too, without writing a scratch file.
inline = current.split("  <script>", 1)[1].split("  </script>", 1)[0]
subprocess.run(["node", "--check"], input=inline.encode(), check=True)
print("PASS: Original body markup, image, legacy page, SEO files, local assets, and JavaScript syntax")
