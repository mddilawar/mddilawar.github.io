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
# Only the explicitly marked, user-requested contact addition may differ.
def content(html):
    body = html.split("<body>", 1)[1].split("  <script>", 1)[0]
    return re.sub(r"        <!-- Added contact information -->.*?        <!-- /Added contact information -->\n", "", body, flags=re.S)


assert content(current) == content(before), "Original body content or layout markup changed"
for name in ("staff_1_1fa0420a.png", "Porftlio Dilawar.html", "sitemap.xml", "google8dd41935b972ecb2.html"):
    assert (ROOT / name).read_bytes() == original(name), f"{name} changed"
assert current.count("<!-- Added contact information -->") == 1
assert current.count('href="tel:+923040010809"') == 1
assert current.count('href="tel:+447927458449"') == 1
assert current.count('href="https://www.linkedin.com/in/muhammad-dilawar-vhr"') == 1
for name in ("assets/motion.css", "assets/motion.js", "assets/contact.css"):
    assert (ROOT / name).is_file(), f"Missing {name}"
    assert name in current, f"Unlinked {name}"
subprocess.run(["node", "--check", "assets/motion.js"], cwd=ROOT, check=True)
# Check the retained inline controller too, without writing a scratch file.
inline = current.split("  <script>", 1)[1].split("  </script>", 1)[0]
subprocess.run(["node", "--check"], input=inline.encode(), check=True)
print("PASS: Original body markup, image, legacy page, SEO files, local assets, and JavaScript syntax")
