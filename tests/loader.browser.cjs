/* Development-only checks for the integrated portfolio loading screen. See LOADER.md. */
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), `${process.cwd()}/.cache/browser`] }));
const base = process.env.TEST_URL || 'http://127.0.0.1:8000/';
const url = `${base}?loaderSpeed=10`; // QA-only speed multiplier; default pace is verified by design constants.
const external = [];
const errors = [];
const setup = async page => {
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/https:\/\/(fonts\.|cdnjs\.)/, r => r.abort());
  page.on('request', r => { if (!r.url().startsWith(base) && !/https:\/\/(fonts\.|cdnjs\.)/.test(r.url())) external.push(r.url()); });
};
async function waitForComplete(page) {
  await page.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', ...(process.env.BROWSER_ARGS || '').split(' ').filter(Boolean)],
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(page);
    await page.goto(url);
    const loader = page.locator('#portfolio-loader');
    const percent = page.locator('#percent-counter');
    // Loader covers the site on arrival and locks background scrolling.
    assert.equal(await loader.isVisible(), true);
    assert.equal(await page.evaluate(() => document.body.classList.contains('loader-open')), true, 'Body scroll locked while loader is open');
    const box = await loader.boundingBox();
    assert.equal(Math.round(box.width), 1440);
    assert.equal(Math.round(box.height), 1000);
    // Progress advances (skip if the QA boost already finished it before the first read).
    const first = await percent.textContent();
    if (first !== '100%') {
      await page.waitForFunction(previous => parseFloat(document.getElementById('percent-counter').textContent) > parseFloat(previous), first, { timeout: 10000 });
    }
    assert.equal(await page.locator('#portfolio-loader .main-title').textContent(), "LOADING MUHAMMAD DILAWAR'S PROFILE & PORTFOLIO");
    await page.waitForTimeout(400);
    await page.screenshot({ path: '.cache/qa/loader-initial.png' });
    await waitForComplete(page);
    await page.getByText('PROFILE VERIFIED & PORTFOLIO READY', { exact: false }).waitFor();
    assert.equal(await percent.textContent(), '100%');
    // Hold at 92% jumps back to 92 (original behavior), freezes, and hides Launch; resume completes it.
    await page.locator('#btn-pause-92').click();
    await page.waitForFunction(() => document.getElementById('percent-counter').textContent === '92%', null, { timeout: 5000 });
    assert.equal(await page.locator('#btn-enter.visible').count(), 0, 'Launch hidden while holding');
    await page.waitForTimeout(700);
    assert.equal(await percent.textContent(), '92%', 'Progress frozen at hold point');
    await page.locator('#btn-pause-92').click();
    await waitForComplete(page);
    // Replay restarts the run (Launch hides immediately) and it completes again.
    await page.locator('#btn-replay').click();
    await page.locator('#btn-enter.visible').waitFor({ state: 'detached', timeout: 5000 });
    await waitForComplete(page);
    assert.equal(await percent.textContent(), '100%');
    // Launch: loader dismisses, original preview modal opens, portfolio behind is real and scrollable.
    await page.locator('#btn-enter').click();
    await page.locator('#portfolio-modal.open').waitFor();
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'hidden');
    assert.equal(await page.evaluate(() => document.body.classList.contains('loader-open')), false, 'Scroll unlocked after launch');
    assert.equal(await page.locator('.card').count(), 19, 'Real portfolio is behind the loader');
    // Return to 3D Loader re-shows the loader; then enter for real via Explore.
    await page.locator('#btn-close-modal').click();
    await page.locator('#portfolio-modal.open').waitFor({ state: 'detached' });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'visible');
    assert.equal(await loader.isVisible(), true, 'Return to 3D Loader restores the loading screen');
    assert.equal(await page.evaluate(() => document.body.classList.contains('loader-open')), true);
    await page.locator('#btn-enter').click();
    await page.locator('#portfolio-modal.open').waitFor();
    await page.locator('#btn-enter-portfolio').click();
    await page.locator('#portfolio-modal.open').waitFor({ state: 'detached' });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'hidden');
    await page.waitForTimeout(300);
    await page.screenshot({ path: '.cache/qa/loader-portfolio.png' });
    // No horizontal overflow at key widths while the loader is open.
    const fresh = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(fresh); await fresh.goto(url);
    for (const width of [320, 390, 768, 1440]) {
      await fresh.setViewportSize({ width, height: 900 });
      assert.equal(await fresh.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Overflow at ${width}px with loader open`);
    }
    // Reduced motion: decorative canvas/CSS motion off, progress still completes.
    await fresh.emulateMedia({ reducedMotion: 'reduce' });
    await fresh.reload();
    await waitForComplete(fresh);
    assert.equal(await fresh.locator('#portfolio-loader .ring-outer').evaluate(el => getComputedStyle(el).animationName), 'none');
    await fresh.locator('#btn-enter').click();
    await fresh.locator('#btn-enter-portfolio').click();
    assert.equal(await fresh.locator('.card').count(), 19, 'Portfolio reachable after reduced-motion loader run');
    // No-JS visitors: the loader is hidden by the noscript fallback and the site is fully visible.
    const staticPage = await browser.newPage({ javaScriptEnabled: false });
    await setup(staticPage); await staticPage.goto(url);
    assert.equal(await staticPage.locator('#portfolio-loader').isVisible(), false, 'Loader hidden without JavaScript');
    assert.equal(await staticPage.locator('.card').count(), 19);
    assert.equal(await staticPage.locator('.contact a[href^="mailto:"]').isVisible(), true);
    assert.deepEqual(errors, [], 'No browser JavaScript errors');
    assert.deepEqual(external, [], 'Loader must not call third-party services (fonts CDN aside)');
    console.log('PASS: loader covers site + scroll lock, advancing progress, hold at 92%, replay, launch reveals portfolio with modal, return/explore paths, no overflow at key widths, reduced-motion completion, no-JS fallback, no external calls, no errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
