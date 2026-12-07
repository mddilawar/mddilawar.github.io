/* npm install --prefix .cache/browser --no-save playwright-core; see CHATBOT.md. */
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), `${process.cwd()}/.cache/browser`] }));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', ...(process.env.BROWSER_ARGS || '').split(' ').filter(Boolean)], headless: true });
  const errors = [];
  const external = [];
  const base = process.env.TEST_URL || 'http://127.0.0.1:8000/';
  async function setup(page) {
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/https:\/\/(fonts\.|cdnjs\.)/, r => r.abort());
    page.on('request', r => { if (!r.url().startsWith(base) && !/https:\/\/(fonts\.|cdnjs\.)/.test(r.url())) external.push(r.url()); });
  }
  // The integrated loading screen auto-launches at 100 % (loader dismisses, preview
  // modal opens); leave the modal before testing the widget.
  async function dismissLoader(page) {
    await page.waitForFunction(() => document.getElementById('btn-enter').classList.contains('visible'), null, { timeout: 30000 });
    await page.locator('#portfolio-modal.open').waitFor({ timeout: 10000 });
    await page.locator('#btn-enter-portfolio').click();
    await page.waitForFunction(() => getComputedStyle(document.getElementById('portfolio-loader')).visibility === 'hidden');
  }
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(page); await page.goto(`${base}?loaderSpeed=10`); await dismissLoader(page);
    assert.equal(await page.locator('dialog').isVisible(), false);
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('knowledge.json'))), false, 'Knowledge must load lazily');
    const photo = await page.locator('.portrait img').boundingBox();
    const open = page.getByRole('button', { name: 'Open project assistant' });
    await open.click();
    const dialog = page.getByRole('dialog');
    await page.getByText('Hi! I’m Dilawar’s local project guide.', { exact: false }).waitFor();
    assert.match(await page.locator('#portfolio-chat-widget .received').first().textContent(), /Explore 16 categories and 208 website types/);
    assert.deepEqual(await page.locator('.portrait img').boundingBox(), photo, 'Opening desktop widget must not shift layout');
    const input = page.getByRole('textbox', { name: 'Ask about a website or project' });
    async function ask(text) {
      await input.fill(text); await input.press('Enter');
      await page.locator('#portfolio-chat-widget .send:not(:disabled)').waitFor({ state: 'attached' });
    }
    await ask('Price for a doctor website and how many pages?');
    const reply = page.locator('#portfolio-chat-widget .received').last();
    assert.match(await reply.textContent(), /Doctor \/ Personal Clinic Website/);
    for (const term of ['Category: Healthcare & Medical', 'Suggested pages', 'Key features', 'USD 150', 'Starter', 'Business', 'Custom', 'working days', 'Provisional']) assert.ok((await reply.textContent()).includes(term), term);
    // Main category and subcategory are separate, distinct controls in chat replies.
    const lastReply = page.locator('#portfolio-chat-widget .received').last();
    assert.ok(await lastReply.getByRole('button', { name: 'Main category: Healthcare & Medical' }).isVisible());
    assert.ok(await lastReply.getByRole('button', { name: 'Subcategory: Doctor / Personal Clinic Website' }).isVisible());
    assert.ok(await lastReply.getByRole('button', { name: 'Live estimate & order' }).isVisible());
    await lastReply.getByRole('button', { name: 'Main category: Healthcare & Medical' }).click();
    const categoryReply = page.locator('#portfolio-chat-widget .received').last();
    assert.match(await categoryReply.textContent(), /Main category: Healthcare & Medical\n10 subcategories/);
    assert.equal(await categoryReply.getByRole('button', { name: 'Dental Clinic & Orthodontics Site' }).count(), 1);
    await ask('how long?');
    assert.match(await page.locator('#portfolio-chat-widget .received').last().textContent(), /Doctor \/ Personal Clinic Website/);
    await ask('<img src=x onerror=alert(1)> quantum teleportation');
    assert.equal(await page.locator('#portfolio-chat-widget .sent img').count(), 0, 'User content must be text, never HTML');
    const handoff = page.getByRole('link', { name: 'Chat on WhatsApp', exact: false }).last();
    const fallbackURL = new URL(await handoff.getAttribute('href'));
    assert.equal(fallbackURL.origin, 'https://wa.me');
    assert.ok(fallbackURL.searchParams.get('text').includes('quantum teleportation'));
    await ask('speak to the developer');
    assert.match(await page.locator('#portfolio-chat-widget .received').last().textContent(), /No message is sent automatically/);
    await ask('I want to order a dental website');
    await page.getByRole('heading', { name: 'Tell me about your project' }).waitFor();
    const mainCat = page.locator('#portfolio-chat-widget #order-category');
    const subCat = page.locator('#portfolio-chat-widget #order-subcategory');
    assert.equal(await page.locator('#portfolio-chat-widget #website-types').count(), 0, 'Datalist must be replaced by dependent selects');
    assert.equal(await mainCat.inputValue(), 'Healthcare & Medical');
    assert.equal(await subCat.inputValue(), 'Dental Clinic & Orthodontics Site');
    assert.equal(await mainCat.locator('option').count(), 18, 'Placeholder + 16 categories + Custom');
    // Changing the main category filters and resets the subcategory select.
    await mainCat.selectOption({ label: 'Education & E-Learning' });
    assert.equal(await subCat.inputValue(), '');
    assert.equal(await subCat.locator('option').count(), 12, 'Placeholder + 10 subcategories + Custom');
    await subCat.selectOption({ label: 'Learning Management System (LMS)' });
    // ---- Live quote engine -----------------------------------------------------
    const kb = await (await page.request.get(`${base}assets/chatbot/knowledge.json`)).json();
    const dental = kb.categories.flatMap(c => c.subcategories).find(s => s.name === 'Dental Clinic & Orthodontics Site');
    await mainCat.selectOption({ label: 'Healthcare & Medical' });
    await subCat.selectOption({ label: 'Dental Clinic & Orthodontics Site' });
    const estimate = page.locator('#portfolio-chat-widget .estimate');
    await estimate.getByText('Grand total (now)').waitFor();
    const initial = await page.evaluate(basePrice => {
      const pc = window.PortfolioChatConfig.PRICING_CONFIG;
      return Math.round(basePrice * pc.COMPLEXITY_MULTIPLIER.standard);
    }, dental.basePrice);
    assert.ok((await estimate.textContent()).includes(`$${initial.toLocaleString('en-US')}`), 'Base-only estimate');
    // Requirements change -> live recalculation (extra pages, expanded features, APIs, rush, ongoing).
    await page.getByLabel('Home', { exact: true }).check();
    await page.getByLabel('Booking', { exact: true }).check();
    await page.getByLabel('Extra custom pages').fill('3');
    await page.getByLabel('Payment gateway', { exact: true }).check();
    await page.getByText('More features (multilingual, analytics, security…)').click();
    await page.getByLabel('Analytics & reporting', { exact: true }).check();
    await page.getByText('Third-party API integrations (optional)').click();
    await page.getByLabel('Maps / Geolocation', { exact: true }).check();
    await page.getByLabel('Rush / urgent delivery', { exact: false }).check();
    await page.getByLabel('Maintenance & support', { exact: false }).selectOption('yearly');
    await page.getByText('Domain & hosting (billed separately)').click();
    await page.getByLabel('Domain', { exact: false }).selectOption('com1y');
    await page.getByLabel('Hosting', { exact: false }).selectOption('h1y');
    const expected = await page.evaluate(({ basePrice, complexity }) => {
      const pc = window.PortfolioChatConfig.PRICING_CONFIG;
      const extra = Math.max(0, 2 + 3 - pc.INCLUDED_PAGES) * pc.PER_EXTRA_PAGE;
      const feat = pc.FEATURE_PRICES['Payment gateway'] + pc.FEATURE_PRICES['Analytics & reporting'];
      const api = pc.API_PRICES['Maps / Geolocation'];
      const build = Math.round((basePrice + extra + feat + api) * pc.COMPLEXITY_MULTIPLIER[complexity] * pc.RUSH_MULTIPLIER);
      const ongoing = pc.MAINTENANCE.yearly.price + pc.DOMAINS.com1y.price + pc.HOSTING.h1y.price;
      return { grand: build + ongoing, pkr: Math.round((build + ongoing) * pc.USD_TO_PKR_RATE) };
    }, { basePrice: dental.basePrice, complexity: dental.complexity });
    assert.ok((await estimate.textContent()).includes(`$${expected.grand.toLocaleString('en-US')}`), 'Live grand total after requirement changes');
    // Currency toggle converts the same quote to PKR and back.
    await page.locator('#portfolio-chat-widget .currency-btn[data-currency="PKR"]').click();
    assert.ok((await estimate.textContent()).includes(`PKR ${expected.pkr.toLocaleString('en-US')}`), 'PKR conversion');
    await page.locator('#portfolio-chat-widget .currency-btn[data-currency="USD"]').click();
    assert.ok((await estimate.textContent()).includes(`$${expected.grand.toLocaleString('en-US')}`));
    // ---- Remaining form fields, file pass and summary --------------------------
    const name = page.getByLabel('Full name', { exact: true });
    await name.fill('Test Client'); await page.getByLabel('WhatsApp number', { exact: true }).fill('+92 300 1234567');
    await page.getByLabel('Apni Marzi ki Price', { exact: false }).fill('USD 800 — estimated');
    await page.getByLabel('Custom requirements', { exact: true }).fill('Booking & reminders <script>alert(1)</script>');
    const attachment = page.getByLabel('Project document or image');
    await attachment.setInputFiles({ name: 'requirements.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('test') });
    assert.equal(await attachment.evaluate(e => e.validity.valid), false);
    await attachment.setInputFiles({ name: 'requirements.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF test') });
    assert.equal(await attachment.evaluate(e => e.validity.valid), true);
    await page.getByRole('button', { name: 'Review WhatsApp summary' }).click();
    const filePass = page.getByLabel('File Pass', { exact: false });
    assert.equal(await filePass.evaluate(e => e.validity.valid), false, 'File Pass required when a file is attached');
    await filePass.fill('4-8-2');
    await page.getByRole('button', { name: 'Review WhatsApp summary' }).click();
    const orderLink = page.getByRole('link', { name: 'Send Order via WhatsApp', exact: false });
    await orderLink.waitFor();
    const orderURL = new URL(await orderLink.getAttribute('href'));
    const summary = orderURL.searchParams.get('text');
    const uploadRef = summary.match(/Upload Reference: (UP-\d+-[0-9A-F]+)/)?.[1];
    assert.ok(uploadRef, 'Upload reference present');
    for (const value of ['Test Client', '+92 300 1234567', 'Category: Healthcare & Medical', 'Subcategory: Dental Clinic & Orthodontics Site', 'Home, Booking (+3 extra custom pages)', 'Payment gateway', 'Analytics & reporting', 'Maps / Geolocation', 'Rush delivery: Yes', 'Maintenance: Yearly maintenance — USD 300 / year', 'Domain: .com — 1 year (Namecheap reference) — USD 12', 'Hosting: Shared starter — 1 year (Hostinger reference) — USD 42', `Auto estimate (provisional): USD ${expected.grand.toLocaleString('en-US')} grand total now`, 'approx PKR', 'Apni Marzi ki Price (client budget): USD 800', 'Booking & reminders <script>alert(1)</script>', 'File Name: requirements.pdf', 'Locked Status: Yes (File Pass Protected)', 'File Pass: 4-8-2', `Target Path / Reference: assets/chatbot/uploads/${uploadRef}-requirements.pdf`]) assert.ok(summary.includes(value), value);
    assert.equal(await page.locator('#portfolio-chat-widget .received script').count(), 0);
    const reminder = page.locator('#portfolio-chat-widget .file-reminder');
    assert.equal(await reminder.textContent(), 'Please attach your selected file (requirements.pdf) directly in the WhatsApp chat after it opens.');
    assert.equal(await reminder.evaluate(e => e.nextElementSibling.textContent), 'Send Order via WhatsApp');
    await page.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(), false);
    assert.equal(await open.evaluate(e => e.getRootNode().activeElement === e), true, 'Focus returns to launcher');
    await open.click();
    assert.equal(await page.getByRole('link', { name: 'Send Order via WhatsApp', exact: false }).count(), 1, 'Conversation persists while tab stays open');
    await page.waitForTimeout(300); // let the entry animation settle for the QA screenshot
    await page.screenshot({ path: '.cache/qa/chat-desktop.png', animations: 'disabled' });
    await page.getByRole('button', { name: 'Close project assistant' }).click();
    // Contact-triggered auto-open: original link action preserved, 5000 ms timer, welcome message.
    const contact = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await setup(contact); await contact.goto(`${base}?loaderSpeed=10`); await dismissLoader(contact);
    const contactLink = contact.getByRole('link', { name: 'Contact', exact: true });
    await contactLink.click();
    await contact.waitForTimeout(600);
    assert.equal(await contact.evaluate(() => location.hash), '#contact', 'Original Contact link action must still run');
    assert.equal(await contact.locator('#portfolio-chat-widget dialog').isVisible(), false);
    // Checked at ~3.6s: safely below the 5s auto-open threshold even on slow machines.
    await contact.waitForTimeout(3000);
    assert.equal(await contact.locator('#portfolio-chat-widget dialog').isVisible(), false, 'Widget must not open before 5000 ms');
    await contact.getByText('👋 Welcome!', { exact: false }).waitFor({ timeout: 6000 });
    assert.equal(await contact.locator('#portfolio-chat-widget dialog').isVisible(), true);
    await contact.getByRole('button', { name: 'Close project assistant' }).click();
    // Clicking again inside the 5 s window restarts the timer.
    await contactLink.click();
    await contact.waitForTimeout(4000);
    await contactLink.click();
    await contact.waitForTimeout(1600);
    assert.equal(await contact.locator('#portfolio-chat-widget dialog').isVisible(), false, 'Second click must restart the 5000 ms timer');
    await contact.getByText('👋 Welcome!', { exact: false }).waitFor({ timeout: 4500 });
    await contact.getByRole('button', { name: 'Close project assistant' }).click();
    // Test catalog failure + retry with no external API fallback.
    const failed = await browser.newPage(); await setup(failed);
    await failed.route('**/chatbot/knowledge.json', r => r.fulfill({ status: 503, body: 'Unavailable' }));
    await failed.goto(`${base}?loaderSpeed=10`); await dismissLoader(failed); await failed.getByRole('button', { name: 'Open project assistant' }).click();
    await failed.getByRole('button', { name: 'Retry catalog' }).waitFor();
    assert.equal(await failed.getByRole('link', { name: 'Chat on WhatsApp', exact: false }).count(), 1);
    await failed.unroute('**/chatbot/knowledge.json');
    await failed.getByRole('button', { name: 'Retry catalog' }).click();
    await failed.getByText('Explore 16 categories', { exact: false }).waitFor();
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await setup(mobile); await mobile.goto(`${base}?loaderSpeed=10`); await dismissLoader(mobile);
    await mobile.getByRole('button', { name: 'Open project assistant' }).tap();
    await mobile.getByText('Explore 16 categories', { exact: false }).waitFor();
    assert.equal(await mobile.locator('#portfolio-chat-widget dialog').evaluate(e => e.matches(':modal')), true);
    for (const width of [320, 390, 600]) {
      await mobile.setViewportSize({ width, height: 844 });
      const box = await mobile.getByRole('dialog').boundingBox();
      assert.equal(Math.round(box.width), width); assert.equal(Math.round(box.height), 844);
      assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    // Touch order intent, Custom category locks the subcategory, no file also works.
    await mobile.getByRole('button', { name: 'Get a custom quote', exact: true }).tap();
    await mobile.getByRole('heading', { name: 'Tell me about your project' }).waitFor();
    const mobileMain = mobile.locator('#portfolio-chat-widget #order-category');
    const mobileSub = mobile.locator('#portfolio-chat-widget #order-subcategory');
    assert.equal(await mobileSub.evaluate(e => e.disabled), true);
    await mobileMain.selectOption('Custom');
    assert.equal(await mobileSub.inputValue(), 'Custom', 'Custom category locks the subcategory to Custom');
    await mobile.getByLabel('Full name', { exact: true }).fill('Mobile Client');
    await mobile.getByLabel('WhatsApp number', { exact: true }).fill('123');
    await mobile.getByRole('button', { name: 'Review WhatsApp summary' }).tap();
    assert.equal(await mobile.getByLabel('WhatsApp number', { exact: true }).evaluate(e => e.validity.valid), false);
    await mobile.getByLabel('WhatsApp number', { exact: true }).fill('+447927458449');
    await mobile.getByRole('button', { name: 'Review WhatsApp summary' }).tap();
    const mobileOrder = mobile.getByRole('link', { name: 'Send Order via WhatsApp', exact: false });
    await mobileOrder.waitFor();
    const mobileSummary = new URL(await mobileOrder.getAttribute('href')).searchParams.get('text');
    assert.ok(mobileSummary.includes('Category: Custom'));
    assert.ok(mobileSummary.includes('Subcategory: Custom'));
    assert.ok(mobileSummary.includes('Auto estimate (provisional): USD'));
    assert.ok(mobileSummary.includes('File Name: None'));
    assert.ok(mobileSummary.includes('Locked Status: No file selected'));
    assert.equal(await mobile.locator('#portfolio-chat-widget .file-reminder').count(), 0);
    await mobile.setViewportSize({ width: 390, height: 844 });
    await mobile.waitForTimeout(300); // let the layout settle for the QA screenshot
    await mobile.screenshot({ path: '.cache/qa/chat-mobile.png', animations: 'disabled' });
    await mobile.getByRole('button', { name: 'Close project assistant' }).tap();
    await mobile.emulateMedia({ reducedMotion: 'reduce' });
    await mobile.getByRole('button', { name: 'Open project assistant' }).tap();
    assert.equal(await mobile.locator('#portfolio-chat-widget dialog').evaluate(e => getComputedStyle(e).animationName), 'none');
    assert.deepEqual(errors, [], 'No runtime errors');
    assert.deepEqual(external, [], 'No third-party AI/API, upload or webhook requests');
    console.log('PASS: lazy local KB, unchanged desktop layout, structured multi-question answers, main-category/subcategory chips, context, XSS safety, human/uncertain handoff, dependent category->subcategory selects, live quote engine (extra pages, expanded features, APIs, rush, maintenance, domain/hosting, USD<->PKR toggle), Apni Marzi ki Price, file pass + upload reference summary, exact file reminder, no-file submission, contact-click 5000 ms auto-open with reset + preserved link action, keyboard focus, mobile modal sizing, reduced motion, failed fetch retry, and no external API/upload requests.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
