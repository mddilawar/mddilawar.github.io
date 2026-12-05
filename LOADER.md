# Portfolio loading screen

A full-screen, WhatsApp-of-tech style 3D loading interstitial shown before the portfolio, integrated from the user-supplied `portflio loadings.html` design. Pure HTML/CSS/vanilla JS, no build step, no third-party services (the only external request is the Google Fonts stylesheet, same as the existing portfolio, with system-font fallbacks).

## Files

- `assets/loader.css` — the loader's original stylesheet, **scoped under `#portfolio-loader`** so no rule (including its `*` and `html, body` resets) can affect the portfolio. Adds: the fixed overlay wrapper, the dismissed state, the body scroll lock, and the reduced-motion block.
- `assets/loader.js` — the loader's original controller with marked integration adaptations: body scroll lock, "Launch Portfolio" dismissing the overlay and opening the original preview modal, the modal's extra "Explore Portfolio" button, render-loop stop while hidden, and the reduced-motion guard (progress still runs; decorative canvas/tilt is skipped).
- `index.html` — one marked block (`<!-- Portfolio loading screen ... -->`) at the top of `<body>` holding the loader markup, plus three head lines (`loader.css`, a `<noscript>` fallback that hides the loader without JavaScript, `loader.js` deferred). Removing the block and the three head lines reverts the site to the pre-loader state.
- `tests/loader.browser.cjs` — browser checks for the loader flow; `tests/check-preservation.py` verifies the marked block and the sanctioned edits.

## Behavior

1. On load the loader covers the viewport (body scroll locked). Progress advances through the three phase statuses to 100% (~8.6 s at the original pace on a normal device).
2. **Hold at 92 %** freezes/jumps the run to 92 % (original behavior); pressing again resumes. **Replay** restarts from 0.
3. At 100 % the status reads "PROFILE VERIFIED & PORTFOLIO READY", **Launch Portfolio →** appears and, per user request, the **portfolio launches automatically** — the exact launch action (dismiss loader + open the preview modal) fires once per completed run. **Return to 3D Loader** therefore stays open afterwards; replaying the sequence auto-launches again at 100 %.
4. **Launch Portfolio** can also be pressed manually and does the same: dismisses the loader (fade, scroll unlocked, render loop stopped) and opens the original preview modal. **Explore Portfolio →** closes the modal and browses the site.
5. `prefers-reduced-motion`: loader CSS animations are disabled and the canvas/tilt loop is skipped; the progress bar and buttons remain fully functional. Without JavaScript the loader is hidden entirely (`<noscript>`), so the site is always reachable.

## QA speed parameter

Automated tests run against software-rendered Chromium where the canvas loop is slow, so `?loaderSpeed=10` (any number ≥ 1) multiplies the fill speed. Default is `1` — the original, unchanged pace. No other behavior depends on the parameter.

## Validation

```sh
python -m http.server 8000 --bind 0.0.0.0
# Another shell:
python tests/check-preservation.py
BROWSER_EXECUTABLE_PATH=/path/to/chromium node tests/loader.browser.cjs
BROWSER_EXECUTABLE_PATH=/path/to/chromium node tests/motion.browser.cjs
BROWSER_EXECUTABLE_PATH=/path/to/chromium node tests/chatbot.browser.cjs
```

The experience wording update requested with the loader (07 → 10 years) is applied in three places: the hero intro ("10+ years of experience"), the Data & reporting card, and the Experience section heading ("More than ten years in data operations"). `tests/check-preservation.py` allows exactly these edits and nothing else.
