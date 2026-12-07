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

## Sandboxed preview fixes (why every button "did nothing" in the preview panel)

The live preview embeds the site in a **sandboxed iframe** (opaque origin, no
`allow-popups`). Verified there with an instrumented run:

- every `target="_blank"` link (project cards, GitHub, LinkedIn, WhatsApp actions)
  was refused by the sandbox — "Blocked opening … in a sandboxed frame";
- the chatbot's `knowledge.json` fetch was refused by CORS on the null origin,
  killing the catalog.

Fixes, all verified inside the same sandboxed iframe:

- **click-fallback:** a capture-phase document handler (and one per WhatsApp link
  inside the widget) attempts `window.open` (with the opener severed) and, when the
  sandbox/blocker refuses, navigates the current frame to the link instead — no
  dead buttons anywhere; normal browsers still get real new tabs;
- **anchor backup:** all in-page anchors also call `scrollIntoView` on click as a
  belt-and-braces backup to CSS smooth scrolling;
- **local preview server:** `.cache/qa/serve-cors.py` serves the repo with
  `Access-Control-Allow-Origin: *` (mirroring GitHub Pages' production header) so
  the chatbot catalog loads in the preview too;
- nav emblem enlarged (58×46 → 72×60 desktop, 40×34 → 46×38 mobile; svg + rings
  scaled to match) with the nav bar padding raised so nothing clips; no link
  overlap at 601–820px, verified.

## Loader unblockable + site script indestructible (root-cause pass for "no button works")

The worst possible failure mode was structural: the loading screen's progress bar
was driven by the same requestAnimationFrame loop as its decorative 3D canvas, and
the canvas used `ctx.roundRect` (a recent browser API). On any browser where a
drawing call throws, the loop died and the progress froze — leaving the loader
overlay covering the page forever with **zero working buttons**. Hardened so that
failure class cannot exist again:

- **Progress is now driven by its own `setInterval` timer**, fully independent of
  the decorative drawing loop; drawing failures can no longer stall the bar.
- Every per-frame drawing call is wrapped in try/catch — the 3D scene is purely
  decorative and may fail safely.
- `ctx.roundRect` is feature-detected with a manual rounded-path fallback for
  older browsers.
- **Stuck failsafes:** if the percentage stops moving for 20s (and the user is not
  intentionally holding at 92%) the run force-completes; a 30s boot failsafe does
  the same if the loader is somehow still covering the page.
- Regression test `loader.browser.cjs` Page D: with the drawing API throwing on
  every frame (simulated old browser), the loader still completes, auto-launches
  and reveals the full site.
- The inline site script's feature blocks (year stamp, progressive reveal, nav
  highlight, anchor backup, popup fallback, tel/mailto fallback, skill toggles)
  are each isolated in try/catch; reveal failure falls back to showing all
  content, and a global `error` listener reveals any still-hidden content — one
  script error can never hide the site or kill every handler again.
- HTML hardening: strict html5lib validation now passes; removed a duplicated
  `hubBase` SVG gradient id (my emblem extraction left an unused copy) and made
  the Google Fonts URL ampersands proper entities; the preservation test now
  permanently asserts **no duplicate ids** in the document.

## Full working-status pass (tel:/mailto: in previews + emblem enlarge round 2)

- **tel:/mailto: buttons** were the last dead controls in opaque-origin preview
  frames (external-scheme navigation is refused there). They now copy the phone
  number / email to the clipboard with a toast ("Phone number (preview) — copied
  to clipboard") when `self.origin === 'null'`; normal browsers keep the native
  dial/email behaviour. `motion.js` exposes its existing 3-level copy helper
  (`window.portfolioCopyContact`) for this, with an inline notifier fallback.
- **Navbar emblem enlarged again** per request: 72×60 → **84×72** desktop
  (svg 64×51, rings 66/54), mobile 46×38 → **52×44** at ≤720px (svg 46×36,
  rings 44/35). No link overlap at 601–820px, no overflow at any width.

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
- compact sizing (72×60 desktop, 46×38 inline mobile at ≤700px after the
  enlarge request, verified no link overlap at 601–820px), no layout/overflow
  impact, keyboard-focusable;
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
