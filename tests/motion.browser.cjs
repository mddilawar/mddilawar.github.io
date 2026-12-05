/* Development-only browser checks. See MOTION.md; not loaded by the website. */
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), `${process.cwd()}/.cache/browser`] }));
const url = process.env.TEST_URL || 'http://127.0.0.1:8000/';
const pageUrl = `${url}?loaderSpeed=10`; // QA-only loader speed multiplier (see LOADER.md).
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// The integrated loading screen auto-launches at 100 % (loader dismisses, preview
// modal opens); leave the modal to interact with the site.
async function dismissLoader(page) {
  await page.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
  await page.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
  await page.locator('#btn-enter-portfolio').click();
  await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'hidden');
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', ...(process.env.BROWSER_ARGS || '').split(' ').filter(Boolean)],
    headless: true
  });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const setup = async p => {
    p.on('pageerror', error => errors.push(error.message));
    // Effects and content must still function if existing font/icon CDNs are offline.
    await p.route(/https:\/\/(fonts\.|cdnjs\.)/, route => route.abort());
  };
  try {
    await setup(page);
    await page.goto(pageUrl, { waitUntil: 'load' });
    await dismissLoader(page);
    assert.equal(await page.locator('.orbit-track').count(), 4);
    assert.equal(await page.locator('.motion-card').count(), 23);
    assert.equal(await page.locator('.portrait img').getAttribute('src'), 'staff_1_1fa0420a.png');
    const photoBefore = await page.locator('.portrait img').boundingBox();
    await page.locator('.portrait').hover();
    await page.waitForFunction(() => document.querySelector('.orbital-system').getAnimations({ subtree: true }).some(a => a.animationName === 'kinetic-orbit' && a.playbackRate > 1.3));
    assert.deepEqual(await page.locator('.portrait img').boundingBox(), photoBefore, 'Photo must not move on hover');
    assert.equal(await page.locator('.portrait').evaluate(el => getComputedStyle(el).transform), 'none');
    assert.equal(await page.locator('.portrait img').evaluate(el => getComputedStyle(el).transform), 'none');
    const project = page.locator('.project').first();
    await project.scrollIntoViewIfNeeded();
    await project.hover({ position: { x: 35, y: 45 } });
    await page.waitForFunction(() => {
      const el = document.querySelector('.project');
      return el.classList.contains('is-interacting') && Math.abs(parseFloat(el.style.getPropertyValue('--rx'))) > .1;
    });
    assert.match(await project.getAttribute('href'), /^https:/);
    assert.equal(await project.getAttribute('target'), '_blank');
    const skill = page.locator('.skill-card').first();
    await skill.focus(); await page.keyboard.press('Enter');
    assert.equal(await skill.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await skill.getAttribute('aria-expanded'), 'false');
    await page.locator('.copy-email').scrollIntoViewIfNeeded();
    await page.locator('.copy-email').click();
    await page.waitForFunction(() => document.querySelector('.motion-toast').classList.contains('is-shown'));
    assert.match(await page.locator('.motion-toast').textContent(), /copied|Please copy:/);
    assert.equal(await page.locator('.contact a[href^="mailto:"]').getAttribute('href'), 'mailto:mdhdilawardeo@gmail.com');
    const contactValues = ['+923040010809', '+44 7927 458449', 'https://www.linkedin.com/in/muhammad-dilawar-vhr'];
    // Stub only the clipboard API so exact values are checked without OS permissions.
    await page.evaluate(() => {
      window.copiedContacts = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => window.copiedContacts.push(value) } });
    });
    for (const value of contactValues) {
      const copy = page.locator(`[data-copy-value="${value}"]`);
      assert.equal(await copy.isVisible(), true);
      await copy.click();
      await page.waitForFunction(expected => window.copiedContacts.includes(expected), value);
    }
    assert.deepEqual(await page.evaluate(() => window.copiedContacts), contactValues);
    assert.equal(await page.locator('.contact-directory a[href^="tel:"]').count(), 2);
    const linkedin = page.locator('.contact-directory a[href^="https:"]');
    assert.equal(await linkedin.getAttribute('href'), contactValues[2]);
    assert.equal(await linkedin.getAttribute('target'), '_blank');
    assert.match(await linkedin.getAttribute('rel'), /noopener/);
    // Failure feedback must not claim success when both clipboard mechanisms fail.
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('denied'); };
      document.execCommand = () => false;
    });
    await page.locator('.contact-copy').first().click();
    await page.waitForFunction(() => document.querySelector('.motion-toast').textContent === 'Please copy: +923040010809');
    await page.locator('.back-to-top').click();
    await page.waitForFunction(() => scrollY < 5);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'home');
    // Check the full range, especially the original 600/850px grid boundaries.
    for (const width of [320, 360, 390, 600, 601, 640, 768, 850, 851, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await wait(80);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Overflow at ${width}px`);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.getAnimations().filter(a => a.playState === 'running').length === 0);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.js-reveal')].every(el => getComputedStyle(el).opacity === '1')), true);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('.portrait').hover();
    await page.waitForFunction(() => document.querySelector('.orbital-system').getAnimations({ subtree: true }).some(a => a.animationName === 'kinetic-orbit' && a.playbackRate > 1.3));
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await setup(mobile); await mobile.goto(pageUrl); await dismissLoader(mobile);
    const mobileSkill = mobile.locator('.skill-card').first();
    await mobileSkill.scrollIntoViewIfNeeded(); await mobileSkill.tap();
    assert.equal(await mobileSkill.getAttribute('aria-expanded'), 'true');
    await mobile.waitForFunction(() => getComputedStyle(document.querySelector('.skill-popups')).opacity > .99);
    assert.equal(await mobile.locator('.kinetic-cursor').evaluate(el => getComputedStyle(el).display), 'none');
    assert.equal(await mobileSkill.evaluate(el => el.classList.contains('is-interacting')), false, 'Touch release must reset tilt');
    await mobileSkill.tap();
    assert.equal(await mobileSkill.getAttribute('aria-expanded'), 'false');
    const staticPage = await browser.newPage({ javaScriptEnabled: false });
    await setup(staticPage); await staticPage.goto(url);
    assert.equal(await staticPage.locator('.card').count(), 19);
    assert.equal(await staticPage.locator('.contact-directory a').count(), 3);
    assert.equal(await staticPage.locator('.contact-copy:visible').count(), 0);
    assert.equal(await staticPage.locator('section.content').count(), 5);
    assert.equal(await staticPage.locator('.section-head').first().isVisible(), true);
    assert.equal(await staticPage.locator('.contact a[href^="mailto:"]').isVisible(), true);
    assert.deepEqual(errors, [], 'No browser JavaScript errors');
    console.log('PASS: static portrait; orbital acceleration and preference re-enable; card tilt; keyboard/touch popups; copy control; back-to-top; 12 viewport widths; reduced motion; no-JS content; no runtime errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
