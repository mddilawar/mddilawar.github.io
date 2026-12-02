# Portfolio motion enhancement

The production entry point is still `index.html`. There is no build step, runtime dependency, backend, or framework. Publish the repository with GitHub Pages as before.

## Preservation

- All pre-existing body markup before the inline controller is **byte-for-byte unchanged** after excluding the explicitly marked, user-requested contact addition: sections, copy, headings, image, grids, classes, IDs, navigation, project URLs, and mail links.
- `staff_1_1fa0420a.png`, the legacy `Porftlio Dilawar.html`, verification file, and sitemap are unchanged.
- `assets/motion.css` is an additive stylesheet. `assets/contact.css` styles only the added phone/LinkedIn entries. `assets/motion.js` progressively inserts only decorations and the new copy/back-to-top controls.
- The old pointer/canvas handlers were consolidated into the new controller to avoid competing listeners and animation loops. Existing navigation/reveal/skill-popup behavior remains in the inline script. Skill toggles now also work with Enter/Space on desktop.
- The original responsive grids remain. The portrait reserves room for its outer rings at intermediate widths; circular clipping contains the rotating elements' otherwise oversized rectangular overflow bounds.

## Effects

- A fixed, untransformed portrait with gold outline and pulsing aura. Four independently rotating gold/cyan/magenta/violet-blue tracks, glowing nodes, and two expanding radar waves are **siblings** of the image, never rotating/scaling ancestors.
- Hover/press accelerates ring playback rates without resetting their angles; only the decorative assembly scales.
- Bounded particle/constellation canvas, light trails, pointer repulsion, drag attraction/swirl, three drifting auroras, spotlight, and small layered pointer/scroll parallax.
- Card perspective tilt (including projects), surface light sweep, cursor lighting, animated borders, breathing icons, and section-derived micro-labels. Existing tags, arrows, and popups are retained.
- Flowing gradient headings, staggered word reveals, and cycling emphasis on the three **unchanged** role phrases (no replacing text or screen-reader announcements).
- Magnetic buttons, click ripples, navigation underline sweeps, top scroll bar, and a back-to-top control with circular progress.
- A separate **Copy email** button leaves both existing `mailto:` links intact. Clipboard failure uses a selection fallback, with an honest manual-copy message if both methods fail. Feedback uses a polite live region.

## Accessibility and performance

- `prefers-reduced-motion` disables decorative CSS movement, pointer effects, typing caret, canvas updates, and smooth scrolling. Preference changes are respected without reloading, including re-enabling orbital acceleration.
- One shared `requestAnimationFrame` loop; time steps and particle velocities are clamped. Canvas density is capped at 60 desktop / 28 touch particles and device pixel ratio at 1.5. Small screens typically use fewer particles.
- Card lighting/tilt updates are coalesced per frame; geometry is cached and refreshed on interaction/scroll. Depth properties are scoped to their layers rather than updated on the whole document.
- The loop and CSS animations pause when the tab is hidden. Observers pause offscreen portrait and card decorations. Reduced-motion mode schedules frames only for necessary resize/progress updates.
- Native cursors remain available; decorative cursor elements are pointer-transparent and hidden on coarse/touch devices. Pointer listeners are passive, and touch dragging never captures/prevents native page scrolling. Touch release/cancel/scroll clears transient tilt.
- Content remains visible and navigation/mail/project links work without JavaScript. No animation library or new external asset service is used. The existing font/icon CDNs are untouched; animations and content do not depend on them.

## Local preview and checks

```sh
python -m http.server 8000 --bind 0.0.0.0
# In another shell:
python tests/check-preservation.py
```

Optional browser checks use development-only Playwright Core and a locally installed Chromium. They are not dependencies of the published site:

```sh
npm install --prefix .cache/browser --no-save --no-package-lock playwright-core
BROWSER_EXECUTABLE_PATH=/path/to/chromium node tests/motion.browser.cjs
# TEST_URL may override http://127.0.0.1:8000/.
# BROWSER_ARGS may supply space-separated extra flags if the test environment needs them.
```

Browser checks also verify the exact values passed to the clipboard for both phone numbers and LinkedIn, safe external-link attributes, failure feedback, and useful action links with copy controls hidden when JavaScript is disabled. Browser checks cover photo stability on hover, ring acceleration (including after changing motion preferences), project tilt, preserved destinations, keyboard/touch popups, email feedback, back-to-top/focus, no horizontal overflow across twelve widths (320–1920px), reduced motion, no-JavaScript content, and browser runtime errors. Font CDNs are deliberately blocked in these checks to verify independence from them. Local browser binaries/screenshots/tooling stay in ignored `.cache/`.

The checks validate behavior in Chromium; physical iOS/Android devices and device-specific frame rates still warrant a manual check before release. No fixed 60fps guarantee is possible across all hardware.

## Tuning

- Ring appearance/speeds: `.orbit-track:nth-child(...)` in `assets/motion.css`.
- Hover acceleration: the `2.7` playback-rate target in `assets/motion.js`.
- Particle caps/density: `count` inside `resize()`.
- Tilt angle: `strength` in the active-card frame update.
- Aurora opacity and blur: `.aurora-blob` and its mobile overrides.

To disable the enhancement layer, remove its stylesheet/script references from the head. Original content remains intact (the superseded original animation handlers are available in Git history).

## Added contact information

The existing contact section now additionally contains `+923040010809`, `+44 7927 458449`, and `https://www.linkedin.com/in/muhammad-dilawar-vhr`. Phone links use normalized `tel:` destinations; copy buttons retain the supplied display formatting. LinkedIn opens in a new tab with `noopener noreferrer`. Copy controls reuse the existing clipboard fallback and live-region toast, and the new entries reuse the existing tilt/light-sweep controller. Existing email/GitHub actions and all other portfolio information remain unchanged.
