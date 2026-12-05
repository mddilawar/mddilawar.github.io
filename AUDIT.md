# Profile Audit & Background Unification

## Full interaction audit

`tests/audit.browser.cjs` clicks through every interactive element of the site in a
headless browser and verifies the observable result (scroll position, popup URL,
clipboard payload, expanded panel). Run it with the usual Chromium environment while
`python3 -m http.server 8000` serves the repo root.

It currently verifies 24 interaction groups:

- loader auto-launch, replay / hold / manual launch buttons;
- all five nav links scroll to their sections;
- the nav emblem (loader logo) returns to the hero, spins, keeps {MD} static;
- hero "View My Projects" and "Get in Touch" buttons scroll to their sections;
- every project card (6 live project sites + the GitHub profile card) opens a popup
  on the requested URL;
- contact GitHub / LinkedIn buttons open the right profiles in a new tab;
- `tel:` / `mailto:` targets;
- all 4 copy buttons write the exact contact values with toast feedback;
- skill cards expand and collapse via keyboard;
- back-to-top returns to the hero;
- the chatbot launcher and suggestion chips answer.

## Fix found by the audit

The hero **"Get in Touch"** button was a plain `mailto:` link. On machines without a
configured mail client the button appeared dead, which is why it was reported as "not
working". It now scrolls to the **#contact** section like the nav link; the contact
section keeps the real `mailto:` / `tel:` / copy buttons.

## Nav emblem: the loader logo, spinning, with a static {MD} core

The exact 3D "wired logo hub" from the loading screen now also lives in the
**top-left corner of the navbar** (`.nav-logo`, links back to `#home`):

- the five tech tiles (Excel / HTML5 / JavaScript / PHP / Python) with their wires
  were lifted verbatim from the loader SVG into a **spinning layer** (`nav-logo-spin`,
  one slow 26s rotation);
- the central hexagonal **{MD} core stays static** in a separate SVG layer so the
  letters never rotate;
- the two loader-style orbit rings spin around it (18s clockwise / 12s counter,
  same colours and dash patterns as the loader rings);
- compact sizing (46px desktop, 34px in the ≤700px inline mobile row, verified
  no link overlap at 601–768px), no layout/overflow impact, keyboard-focusable;
- animations pause while the loader covers the site (`body.loader-open`) and are
  disabled under `prefers-reduced-motion`.

`tests/check-preservation.py` reverses the marked emblem block before its
byte-compare and asserts its structure; the browser audit gained a 24th group that
clicks the emblem back to the hero, confirms the top-left placement, and verifies
the tiles really rotate while the core animation stays `none`.

## Background unification (loader style)

- The portfolio body background now paints the same deep radial sky as the 3D loader:
  `radial-gradient(circle at 50% 45%, #0b132b 0%, #030712 78%)` on top of `--bg`.
  The aurora blobs and the ambient canvas layer are untouched.

## Tiny star field with faint bonds

Added inside the existing ambient canvas draw in `assets/motion.js` (no new layers,
no markup changes):

- ~80–170 stars sized by viewport area (radius 0.4–1.3 px, so they stay very small),
  twinkling slowly;
- **star bonds**: hairline (0.5 px) lines between stars closer than ~95 px, fading
  with distance and capped at 16% alpha so they read as faint constellations behind
  the brighter cyan/purple particle network;
- stars are drawn before particles, so the original interactive layer stays on top;
- `prefers-reduced-motion`: the sky is drawn once, static (no twinkle) — verified by
  a canvas-readback assertion in `tests/motion.browser.cjs`;
- `forced-colors` and the existing overflow guard behaviour are unchanged.

## Preserved behaviours

`tests/check-preservation.py` reverses both sanctioned edits (hero link, body
background) before byte-comparing the page, so the original markup stays locked; the
loader, chatbot, motion and audit suites all pass together.
