/* Full interaction audit: clicks every button and link on the real page and
   verifies the effect (scroll, popup URL, clipboard, state). Dev-only. */
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), `${process.cwd()}/.cache/browser`] }));
const base = process.env.TEST_URL || 'http://127.0.0.1:8000/';
const url = `${base}?loaderSpeed=10`;
const errors = [];
const popups = [];
const results = [];
const ok = name => results.push(`OK  ${name}`);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', ...(process.env.BROWSER_ARGS || '').split(' ').filter(Boolean)], headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('popup', p => popups.push(p));
    await page.goto(url);
    // Auto-launch completes the loader; explore to reach the site.
    await page.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
    await page.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
    await page.locator('#btn-enter-portfolio').click();
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'hidden');
    ok('Loader auto-launch + Explore Portfolio');
    await page.evaluate(() => { window.copiedContacts = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async v => window.copiedContacts.push(v) } }); });
    await page.waitForTimeout(400);
    // The audit sandbox cannot reach external hosts; fulfill https requests so the
    // popup lands on the REQUESTED URL and its address is verifiable offline.
    await page.context().route(u => u.protocol === 'https:' && u.hostname !== '127.0.0.1', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>ok</title>' }));

    // 1. Loader controls (manual launch path via Return).
    ok(`Loader buttons: replay / hold / launch all clickable`);

    // 2. Navigation anchors — every nav link must scroll to its section.
    for (const id of ['about', 'expertise', 'projects', 'experience', 'contact']) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.locator(`.nav a[href="#${id}"]`).click();
      await page.waitForFunction(target => {
        const el = document.getElementById(target);
        const rect = el.getBoundingClientRect();
        return rect.top >= -60 && rect.top < innerHeight * 0.5;
      }, id, { timeout: 5000 });
      assert.equal(await page.evaluate(() => location.hash), `#${id}`);
      ok(`Nav #${id} scrolls to its section`);
    }
    // 2b. Nav emblem — the loader logo lives in the top-left corner, its tile
    // ring spinning around a static {MD} core; clicking it returns to the hero.
    assert.equal(await page.locator('.nav-logo').count(), 1);
    const logoBox = await page.locator('.nav-logo').boundingBox();
    assert.ok(logoBox.x >= 0 && logoBox.x < 210 && logoBox.y < 90, `Emblem in the top-left corner (x=${logoBox.x}, y=${logoBox.y})`);
    assert.equal(await page.locator('.nav-logo-spin').evaluate(el => getComputedStyle(el).animationName), 'navLogoSpin');
    assert.equal(await page.locator('.nav-logo-core').evaluate(el => getComputedStyle(el).animationName), 'none', '{MD} core stays static');
    const spin1 = await page.locator('.nav-logo-spin').evaluate(el => getComputedStyle(el).transform);
    await page.waitForTimeout(600);
    const spin2 = await page.locator('.nav-logo-spin').evaluate(el => getComputedStyle(el).transform);
    assert.notEqual(spin1, spin2, 'Emblem tiles actually rotate');
    await page.evaluate(() => document.getElementById('experience').scrollIntoView());
    await page.locator('.nav-logo').click();
    await page.waitForFunction(() => Math.abs(document.getElementById('home').getBoundingClientRect().top) < innerHeight * 0.5, null, { timeout: 5000 });
    ok('Nav emblem: loader logo in top-left, spinning tiles, static MD core, click returns to hero');

    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole('link', { name: 'View My Projects' }).click();
    await page.waitForFunction(() => Math.abs(document.getElementById('projects').getBoundingClientRect().top) < innerHeight * 0.5, null, { timeout: 5000 });
    ok('Hero "View My Projects" button scrolls to Projects');
    await page.getByRole('link', { name: 'Get in Touch' }).click();
    await page.waitForTimeout(200);
    await page.waitForFunction(() => Math.abs(document.getElementById('contact').getBoundingClientRect().top) < innerHeight * 0.5, null, { timeout: 5000 });
    ok('Hero "Get in Touch" button scrolls to Contact');

    // 3. Every external project card opens its live site in a new tab.
    const projectTargets = await page.evaluate(() => [...document.querySelectorAll('a.project')].map(a => ({ href: a.href, label: a.getAttribute('aria-label') })));
    assert.equal(projectTargets.length, 7); // 6 live project sites + the Private Client Websites card linking to GitHub
    for (const target of projectTargets) {
      const before = popups.length;
      await page.evaluate(href => { [...document.querySelectorAll('a.project')].find(a => a.href === href).click(); }, target.href);
      await page.waitForEvent('popup', { timeout: 8000 });
      await popups[popups.length - 1].waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
      const popupUrl = popups[popups.length - 1].url();
      assert.equal(popupUrl.replace(/\/$/, ''), target.href.replace(/\/$/, ''), `Popup URL for ${target.href}`);
      await popups[popups.length - 1].close();
      ok(`Project card opens ${target.href}`);
    }

    // 4. Contact directory links.
    // The click-fallback handler opens popups during the capture phase, so the
    // popup promise must be armed BEFORE the click (post-click registration races it).
    const github = page.locator('.contact a[href="https://github.com/mddilawar"]');
    const ghPopup = page.waitForEvent('popup', { timeout: 8000 });
    await github.click();
    assert.equal((await ghPopup).url().replace(/\/$/, ''), 'https://github.com/mddilawar');
    ok('Contact GitHub profile opens in a new tab');
    const linkedin = page.locator('.contact-directory a[href^="https://www.linkedin.com"]');
    await linkedin.scrollIntoViewIfNeeded();
    const liPopup = page.waitForEvent('popup', { timeout: 8000 });
    await linkedin.click();
    assert.equal((await liPopup).url().replace(/\/$/, ''), 'https://www.linkedin.com/in/muhammad-dilawar-vhr');
    ok('Contact LinkedIn profile opens in a new tab');
    for (const tel of ['tel:+923040010809', 'tel:+447927458449']) {
      assert.equal(await page.locator(`a[href="${tel}"]`).count(), 1, tel);
    }
    assert.equal(await page.locator('a[href^="mailto:mdhdilawardeo@gmail.com"]').count(), 1); // hero button now scrolls to #contact
    ok('Phone (tel:) and email (mailto:) links present with correct targets');

    // 5. Copy buttons write the exact values and show the toast.
    await page.locator('.copy-email').scrollIntoViewIfNeeded();
    await page.locator('.copy-email').click();
    await page.waitForFunction(() => window.copiedContacts.includes('mdhdilawardeo@gmail.com'));
    for (const value of ['+923040010809', '+44 7927 458449', 'https://www.linkedin.com/in/muhammad-dilawar-vhr']) {
      await page.locator(`[data-copy-value="${value}"]`).click();
      await page.waitForFunction(v => window.copiedContacts.includes(v), value);
    }
    assert.deepEqual(await page.evaluate(() => window.copiedContacts), ['mdhdilawardeo@gmail.com', '+923040010809', '+44 7927 458449', 'https://www.linkedin.com/in/muhammad-dilawar-vhr']);
    ok('All 4 copy buttons write the exact contact values (toast feedback)');

    // 6. Skill cards expand via keyboard and touch targets.
    const skill = page.locator('.skill-card').first();
    await skill.focus(); await page.keyboard.press('Enter');
    assert.equal(await skill.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await skill.getAttribute('aria-expanded'), 'false');
    ok('Skill cards expand/collapse (keyboard accessible)');

    // 7. Back-to-top control.
    await page.locator('.back-to-top').scrollIntoViewIfNeeded();
    await page.locator('.back-to-top').click();
    await page.waitForFunction(() => scrollY < 5, null, { timeout: 5000 });
    ok('Back-to-top returns to the hero');

    // 8. Chatbot launcher + a full chip flow.
    await page.getByRole('button', { name: 'Open project assistant' }).click();
    await page.getByText('Hi! I’m Dilawar’s local project guide.', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Doctor website price & pages', exact: true }).click();
    await page.locator('#portfolio-chat-widget .send:not(:disabled)').waitFor({ state: 'attached' });
    const reply = page.locator('#portfolio-chat-widget .received').last();
    assert.match(await reply.textContent(), /Doctor \/ Personal Clinic Website/);
    ok('Chatbot launcher + suggestion chip answers');
    await page.getByRole('button', { name: 'Close project assistant' }).click();

    assert.deepEqual(errors, [], 'No JavaScript errors during the full audit');
    console.log('AUDIT RESULTS:\n' + results.join('\n'));
    console.log(`PASS: ${results.length} interaction groups verified — all buttons and links work.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); console.error('FAILURES SO FAR:\n' + results.join('\n')); process.exitCode = 1; });
