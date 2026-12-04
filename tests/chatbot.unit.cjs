const assert = require('node:assert/strict');
const fs = require('node:fs');
global.window = {};
require('../assets/chatbot/config.js');
const config = window.PortfolioChatConfig;
const core = require('../assets/chatbot/core.js');
const knowledge = require('../assets/chatbot/knowledge.json');
const taxonomy = require('./fixtures/chatbot-taxonomy.json');

// The catalog must be strictly Main Category -> Subcategory and must match the
// authoritative 16-category / 208-subcategory list exactly, in the exact order.
assert.equal(knowledge.categories.length, taxonomy.length);
assert.equal(core.flattenCatalog(knowledge).length, 208);
knowledge.categories.forEach((category, index) => {
  assert.equal(category.name, taxonomy[index].name, `Category ${index} name/order`);
  assert.equal(category.subcategories.length, taxonomy[index].subcategories.length, `Count for ${category.name}`);
  category.subcategories.forEach((sub, si) => assert.equal(sub.name, taxonomy[index].subcategories[si], `${category.name} #${si}`));
});
const types = core.flattenCatalog(knowledge);
assert.equal(types.length, 208);
assert.equal(new Set(types.map(t => t.id)).size, types.length);
assert.equal(new Set(types.map(t => t.name)).size, types.length);
assert.equal(new Set(types.map(t => t.category)).size, 16);
for (const type of types) {
  assert.ok(type.pages.length >= 5, type.name);
  assert.ok(type.features.length >= 4, type.name);
  assert.ok(type.aliases.length, type.name);
  assert.equal(typeof type.basePrice, 'number', `basePrice: ${type.name}`);
  assert.ok(type.basePrice >= 100 && type.basePrice <= 2000, `basePrice range: ${type.name}`);
  assert.ok(['standard', 'bookingCustom', 'commerce', 'application'].includes(type.complexity), `complexity: ${type.name}`);
  assert.equal(core.search(type.name, types)[0].type.id, type.id, `Exact search: ${type.name}`);
  const packages = config.PRICING[type.pricingProfile];
  assert.equal(packages.length, 3);
  for (const tier of packages) { assert.ok(tier.price > 0); assert.ok(tier.delivery); assert.ok(tier.scope); }
  const reply = core.describe(type, config);
  for (const keyword of [`Category: ${type.category}`, 'pages / screens', 'Key features', 'Starter', 'Business', 'Custom', 'working days', 'USD', 'Provisional']) assert.ok(reply.includes(keyword), `${type.name}: ${keyword}`);
}

// ---- PRICING_CONFIG sanity -------------------------------------------------
const pc = config.PRICING_CONFIG;
assert.ok(pc.FALLBACK_BASE > 0 && pc.INCLUDED_PAGES >= 1 && pc.PER_EXTRA_PAGE > 0);
assert.ok(pc.USD_TO_PKR_RATE >= 100 && pc.USD_TO_PKR_RATE <= 500);
assert.ok(pc.RUSH_MULTIPLIER > 1);
for (const value of Object.values(pc.COMPLEXITY_MULTIPLIER)) assert.ok(value >= 1);
for (const category of knowledge.categories) assert.ok(pc.CATEGORY_BASE[category.name] > 0, category.name);
const allFeatureNames = [...pc.FEATURE_CORE, ...pc.FEATURE_EXTRA];
assert.equal(allFeatureNames.length, 14);
for (const name of allFeatureNames) assert.ok(name in pc.FEATURE_PRICES, `Feature price: ${name}`);
assert.equal(Object.keys(pc.FEATURE_PRICES).length, 14);
assert.equal(pc.API_OPTIONS.length, 7);
for (const name of pc.API_OPTIONS) assert.ok(pc.API_PRICES[name] > 0, `API price: ${name}`);
for (const table of [pc.MAINTENANCE, pc.DOMAINS, pc.HOSTING]) {
  for (const opt of Object.values(table)) { assert.ok(typeof opt.label === 'string'); assert.ok(opt.price >= 0); assert.ok(typeof opt.note === 'string'); }
}
assert.ok(pc.MAINTENANCE.lifetime.price > 0 && pc.MAINTENANCE.lifetime.note.length > 40, 'Lifetime scope note');
assert.ok(pc.RATES_NOTE.includes('subject to change'));
assert.equal(pc.UPLOAD_WEBHOOK_URL, '', 'Webhook must be off by default (no tokens/secrets in frontend)');
assert.ok(pc.UPLOADS_PATH.endsWith('/'));

// ---- Live quote formula ----------------------------------------------------
// Total_Build_Cost = Math.round((B + P_extra + F_add + API_add) * M)
const q1 = core.calculateQuote({ basePrice: 150, includedPages: 4, complexity: 'standard', selectedPages: 4, features: ['SEO'], apis: [], maintenance: 'none', domain: 'skip', hosting: 'skip', rush: false }, pc);
assert.equal(q1.extraPagesCount, 0);
assert.equal(q1.featuresTotal, pc.FEATURE_PRICES['SEO']);
assert.equal(q1.buildCost, Math.round((150 + 0 + pc.FEATURE_PRICES['SEO']) * 1));
assert.equal(q1.ongoingCost, 0);
assert.equal(q1.grandTotal, q1.buildCost);
const q2 = core.calculateQuote({ basePrice: 200, includedPages: 4, complexity: 'standard', selectedPages: 8, features: ['SEO', 'Payment gateway'], apis: ['Email / SMTP'], maintenance: 'yearly', domain: 'com1y', hosting: 'h1y', rush: true }, pc);
assert.equal(q2.extraPagesCount, 4);
assert.equal(q2.extraPages, 4 * pc.PER_EXTRA_PAGE);
assert.equal(q2.multiplier, 1.25);
assert.equal(q2.buildCost, Math.round((200 + 100 + 100 + 30) * 1.25));
assert.equal(q2.ongoingCost, pc.MAINTENANCE.yearly.price + pc.DOMAINS.com1y.price + pc.HOSTING.h1y.price);
assert.equal(q2.grandTotal, q2.buildCost + q2.ongoingCost);
assert.equal(core.convertCurrency(q2.grandTotal, pc.USD_TO_PKR_RATE), Math.round(q2.grandTotal * pc.USD_TO_PKR_RATE));
// Commerce complexity multiplies; lifetime maintenance adds its one-time price.
const q3 = core.calculateQuote({ basePrice: 800, includedPages: 4, complexity: 'commerce', selectedPages: 6, features: ['Payment gateway', 'AI integration'], apis: ['Custom API'], maintenance: 'lifetime', domain: 'com2y', hosting: 'h2y', rush: false }, pc);
assert.equal(q3.multiplier, pc.COMPLEXITY_MULTIPLIER.commerce);
assert.equal(q3.buildCost, Math.round((800 + 50 + 160 + 150) * pc.COMPLEXITY_MULTIPLIER.commerce));
assert.equal(q3.ongoingCost, pc.MAINTENANCE.lifetime.price + pc.DOMAINS.com2y.price + pc.HOSTING.h2y.price);
assert.equal(core.calculateQuote({ basePrice: 0, complexity: 'standard' }, pc).buildCost, 0);
assert.equal(core.calculateQuote({ basePrice: 150, selectedPages: 2, complexity: 'bookingCustom' }, pc).multiplier, pc.COMPLEXITY_MULTIPLIER.bookingCustom);

// ---- Matching / intents (regression) ---------------------------------------
for (const query of ['Price for a doctor website and how many pages?', 'clinic features and delivery', 'dentist', 'dropshipping', 'LMS', 'CRM', 'ERP', 'web scraping', 'portfolio', 'AI integrations', 'crypto', 'matrimonial']) {
  assert.ok(core.match(query, types).types.length, `Expected match: ${query}`);
}
assert.ok(core.match('real estate', types).ambiguous.length >= 5, 'Category query: real estate');
assert.ok(core.match('healthcare', types).ambiguous.length >= 5, 'Category query: healthcare');
assert.equal(core.match('quantum teleportation portal', types).fallback, true);
assert.equal(core.match('website', types).fallback, true);
assert.equal(core.match('asdf gibberish', types).fallback, true);
const doctor = core.match('doctor website', types).types[0];
assert.equal(core.match('how much?', types, doctor).types[0].id, doctor.id);
assert.equal(core.match('price for a quantum teleporter?', types, doctor).fallback, true);
assert.ok(core.match('doctor and dental website', types).types.length >= 2);
assert.ok(core.match('doctor and hospital website prices', types).types.length >= 2);
assert.ok(types.find(t => t.name === 'Online Pharmacy & Medicine Delivery').pages.includes('Prescription Upload'));
assert.ok(types.find(t => t.name === 'Diagnostic Lab & Report Download Portal').pages.includes('Report Download Portal'));
assert.ok(types.find(t => t.name === 'CRM / Client Management Dashboard').pages.includes('Contacts & Deals Pipeline'));
for (const query of ['I want to order a clinic website', 'buy a website', 'hire you', 'book a project', 'get a custom quote', 'I need a quote', 'I would like a quote', 'book', 'I want to book a doctor website']) assert.equal(core.intents(query).order, true, query);
for (const query of ['Price for a doctor website', 'bookstore pages', "I don't want to order"]) assert.equal(core.intents(query).order, false, query);
for (const query of ['human please', 'representative', 'speak to the developer', 'talk to a real person']) assert.equal(core.intents(query).human, true, query);
// flattenCatalog must reject malformed hierarchical catalogs.
assert.throws(() => core.flattenCatalog({}));
assert.throws(() => core.flattenCatalog({ categories: [] }));
assert.throws(() => core.flattenCatalog({ categories: [{ name: 'X', subcategories: [{ id: 'x1', name: 'Bad', aliases: ['a'], pages: ['p'], features: ['f'], scopeNote: 's' }] }] }));
assert.throws(() => core.flattenCatalog({ categories: [{ name: 'X', subcategories: [{ id: 'x1', name: 'Bad', aliases: ['a'], pages: ['p1','p2','p3','p4','p5'], features: ['f1','f2','f3','f4'], scopeNote: 's', basePrice: -5 }] }] }));

// ---- Order summary v2 ------------------------------------------------------
const sample = {
  name: 'Test User', phone: '+1234567890', category: 'Healthcare & Medical', subcategory: doctor.name,
  pages: ['Home', 'Contact'], extraPages: 2, features: ['SEO'], apis: ['Maps / Geolocation'], rush: true,
  maintenanceText: maintenanceLine('yearly'), domainText: optionLine('com1y', pc.DOMAINS), hostingText: optionLine('h1y', pc.HOSTING),
  estimateText: 'USD 829 grand total now — approx PKR 230462 at reference rate 278 (configurable reference rates, subject to change)',
  budget: 'USD 500', notes: 'Mobile friendly & fast',
  file: { name: 'requirements.pdf', sizeText: '1 KB', pass: '4-8-2', ref: 'UP-20261204-A1B2C3D4', targetPath: 'assets/chatbot/uploads/UP-20261204-A1B2C3D4-requirements.pdf' }
};
function maintenanceLine(key) { const o = pc.MAINTENANCE[key]; return `${o.label} — USD ${o.price} / ${o.per} (${o.note})`; }
function optionLine(key, table) { const o = table[key]; return `${o.label} — USD ${o.price} (${o.note})`; }
const summary = core.orderSummary(sample);
for (const value of [sample.name, sample.phone, 'Category: Healthcare & Medical', `Subcategory: ${doctor.name}`, 'Home, Contact (+2 extra custom pages)', 'SEO', 'Maps / Geolocation', 'Rush delivery: Yes', sample.maintenanceText, sample.domainText, sample.hostingText, 'USD 829 grand total now', 'Apni Marzi ki Price (client budget): USD 500', sample.notes, 'File Name: requirements.pdf', 'Locked Status: Yes (File Pass Protected)', 'File Pass: 4-8-2', 'Upload Reference: UP-20261204-A1B2C3D4', 'Target Path / Reference: assets/chatbot/uploads/UP-20261204-A1B2C3D4-requirements.pdf']) assert.ok(summary.includes(value), value);
const noFile = core.orderSummary({ ...sample, file: null, pages: [], features: [], apis: [] });
assert.ok(noFile.includes('Pages: To discuss'));
assert.ok(noFile.includes('File Name: None'));
assert.ok(noFile.includes('Locked Status: No file selected'));
assert.ok(noFile.includes('API integrations: None selected'));
assert.ok(!noFile.includes('I will attach'));
const url = new URL(core.whatsappUrl(config.WHATSAPP_NUMBER, summary));
assert.equal(url.origin, 'https://wa.me');
assert.equal(url.pathname, '/923040010809');
assert.equal(url.searchParams.get('text'), summary);
assert.throws(() => core.whatsappUrl('YOUR_NUMBER', 'hello'));
for (const file of ['config', 'core', 'widget']) assert.ok(fs.existsSync(`assets/chatbot/${file}.js`));
console.log(`PASS: strict ${knowledge.categories.length}-category / ${types.length}-subcategory hierarchy, per-subcategory basePrice/complexity, live quote formula (extra pages, feature/API add-ons, complexity + rush multipliers, maintenance/domain/hosting, PKR conversion), expanded option tables, matching, intents, catalog validation, file-pass summary fields and complete order summary.`);
