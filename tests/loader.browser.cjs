/* Development-only checks for the integrated portfolio loading screen. See LOADER.md. */
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), `${process.cwd()}/.cache/browser`] }));
const base = process.env.TEST_URL || 'http://127.0.0.1:8000/';
const fastUrl = `${base}?loaderSpeed=10`; // QA-only speed multiplier; default pace is verified by design constants.
const external = [];
const errors = [];
const setup = async page => {
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/https:\/\/(fonts\.|cdnjs\.)/, r => r.abort());
  page.on('request', r => { if (!r.url().startsWith(base) && !/https:\/\/(fonts\.|cdnjs\.)/.test(r.url())) external.push(r.url()); });
};
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', ...(process.env.BROWSER_ARGS || '').split(' ').filter(Boolean)],
    headless: true
  });
  try {
    // Page A: default pace — cover/lock, hold-at-92 freeze, resume completes and auto-launches.
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(page);
    await page.goto(base);
    const loader = page.locator('#portfolio-loader');
    const percent = page.locator('#percent-counter');
    assert.equal(await loader.isVisible(), true);
    assert.equal(await page.evaluate(() => document.body.classList.contains('loader-open')), true, 'Body scroll locked while loader is open');
    const box = await loader.boundingBox();
    assert.equal(Math.round(box.width), 1440);
    assert.equal(Math.round(box.height), 1000);
    assert.equal(await page.locator('#portfolio-loader .main-title').textContent(), "LOADING MUHAMMAD DILAWAR'S PROFILE & PORTFOLIO");
    // Hold: jumps straight to 92 % (original behavior), freezes there, hides Launch.
    await page.locator('#btn-pause-92').click();
    await page.waitForFunction(() => document.getElementById('percent-counter').textContent === '92%', null, { timeout: 5000 });
    assert.equal(await page.locator('#btn-enter.visible').count(), 0, 'Launch hidden while holding');
    await page.waitForTimeout(700);
    assert.equal(await percent.textContent(), '92%', 'Progress frozen at hold point');
    await page.screenshot({ path: '.cache/qa/loader-initial.png' });
    // Resume: the run completes and AUTO-LAUNCH fires — loader dismisses and the
    // preview modal opens without any click.
    await page.locator('#btn-pause-92').click();
    await page.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 90000 });
    await page.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'hidden');
    assert.equal(await page.evaluate(() => document.body.classList.contains('loader-open')), false, 'Scroll unlocked by auto-launch');
    assert.equal(await page.locator('.card').count(), 19, 'Real portfolio is behind the launched loader');
    // "Return to 3D Loader" restores the loader at 100 % WITHOUT auto-dismissing again (once-per-run guard).
    await page.locator('#btn-close-modal').click();
    await page.locator('#portfolio-modal.open').waitFor({ state: 'detached' });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'visible');
    assert.equal(await loader.isVisible(), true, 'Return to 3D Loader restores the loading screen');
    assert.equal(await page.evaluate(() => document.body.classList.contains('loader-open')), true);
    assert.equal(await percent.textContent(), '100%');
    await page.waitForTimeout(1200);
    assert.equal(await loader.isVisible(), true, 'Loader stays open after returning — no auto re-launch');
    // Manual "Launch Portfolio" still works after returning.
    await page.locator('#btn-enter').click();
    await page.locator('#portfolio-modal.open').waitFor();
    // Explore Portfolio reveals the site for browsing.
    await page.locator('#btn-enter-portfolio').click();
    await page.locator('#portfolio-modal.open').waitFor({ state: 'detached' });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'hidden');
    await page.waitForTimeout(300);
    await page.screenshot({ path: '.cache/qa/loader-portfolio.png' });
    await page.close();

    // Page B: QA speed — replay runs the sequence again and completing it auto-launches once more.
    const replay = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(replay); await replay.goto(fastUrl);
    await replay.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
    await replay.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
    await replay.locator('#btn-close-modal').click();
    await replay.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'visible');
    await replay.locator('#btn-replay').click();
    await replay.locator('#btn-enter.visible').waitFor({ state: 'detached', timeout: 5000 });
    await replay.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
    await replay.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
    await replay.close();

    // Page C: QA speed — no overflow at key widths, reduced-motion completion + auto-launch.
    const fresh = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(fresh); await fresh.goto(fastUrl);
    for (const width of [320, 390, 768, 1440]) {
      await fresh.setViewportSize({ width, height: 900 });
      assert.equal(await fresh.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Overflow at ${width}px`);
    }
    await fresh.emulateMedia({ reducedMotion: 'reduce' });
    await fresh.reload();
    assert.equal(await fresh.locator('#portfolio-loader .ring-outer').evaluate(el => getComputedStyle(el).animationName), 'none');
    await fresh.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
    await fresh.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
    await fresh.locator('#btn-enter-portfolio').click();
    assert.equal(await fresh.locator('.card').count(), 19, 'Portfolio reachable after reduced-motion loader run');
    await fresh.close();
    // Page D (regression): the drawing API is broken the way it is on older
    // browsers (ctx.roundRect missing / throwing). The loader must STILL complete,
    // auto-launch and reveal the site — progress can never depend on drawing.
    const brokenCanvas = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(brokenCanvas);
    await brokenCanvas.addInitScript(() => {
      // Simulate an old browser: the roundRect call inside the loader's drawing
      // loop throws on every frame.
      CanvasRenderingContext2D.prototype.roundRect = function () { throw new Error('boom: old browser'); };
    });
    await brokenCanvas.goto(fastUrl);
    await brokenCanvas.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
    await brokenCanvas.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
    await brokenCanvas.locator('#btn-enter-portfolio').click();
    assert.equal(await brokenCanvas.locator('.card').count(), 19, 'Site reachable even with a crashing drawing API');
    assert.equal(await brokenCanvas.evaluate(() => document.body.classList.contains('loader-open')), false, 'Loader fully dismissed despite canvas errors');
    await brokenCanvas.close();

    // No-JS visitors: the loader is hidden by the noscript fallback and the site is fully visible.
    const staticPage = await browser.newPage({ javaScriptEnabled: false });
    await setup(staticPage); await staticPage.goto(fastUrl);
    assert.equal(await staticPage.locator('#portfolio-loader').isVisible(), false, 'Loader hidden without JavaScript');
    assert.equal(await staticPage.locator('.card').count(), 19);
    assert.equal(await staticPage.locator('.contact a[href^="mailto:"]').isVisible(), true);
    assert.deepEqual(errors, [], 'No browser JavaScript errors');
    assert.deepEqual(external, [], 'Loader must not call third-party services (fonts CDN aside)');
    console.log('PASS: loader covers site + scroll lock, hold at 92% freeze, resume completes, automatic launch at 100% (loader dismisses + preview modal, once per run, no re-fire after return), replay re-launches automatically, manual launch works, explore path, no overflow at key widths, reduced-motion completion, no-JS fallback, crashing-canvas resilience, no external calls, no errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
