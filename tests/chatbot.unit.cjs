const assert = require('node:assert/strict');
const fs = require('node:fs');
global.window = {};
require('../assets/chatbot/config.js');
const config = window.PortfolioChatConfig;
const core = require('../assets/chatbot/core.js');
const { types } = require('../assets/chatbot/knowledge.json');
assert.ok(types.length >= 200);
assert.equal(new Set(types.map(t => t.id)).size, types.length);
assert.equal(new Set(types.map(t => t.name)).size, types.length);
assert.ok(new Set(types.map(t => t.category)).size >= 10);
for (const type of types) {
  assert.ok(type.pages.length >= 5, type.name);
  assert.ok(type.features.length >= 4, type.name);
  assert.ok(type.aliases.length, type.name);
  assert.equal(core.search(type.name, types)[0].type.id, type.id, `Exact search: ${type.name}`);
  const packages = config.PRICING[type.pricingProfile];
  assert.equal(packages.length, 3);
  for (const tier of packages) { assert.ok(tier.price > 0); assert.ok(tier.delivery); assert.ok(tier.scope); }
  const reply = core.describe(type, config);
  for (const keyword of ['pages / screens', 'Key features', 'Starter', 'Business', 'Custom', 'working days', 'USD', 'Provisional']) assert.ok(reply.includes(keyword), `${type.name}: ${keyword}`);
}
for (const query of ['Price for a doctor website and how many pages?', 'clinic features and delivery', 'dentist', 'real estate', 'dropshipping', 'LMS', 'CRM', 'ERP', 'web scraping', 'portfolio', 'AI integrations']) {
  assert.ok(core.match(query, types).types.length, `Expected match: ${query}`);
}
assert.equal(core.match('quantum teleportation portal', types).fallback, true);
assert.equal(core.match('website', types).fallback, true);
assert.equal(core.match('asdf gibberish', types).fallback, true);
const doctor = core.match('doctor website', types).types[0];
assert.equal(core.match('how much?', types, doctor).types[0].id, doctor.id);
assert.equal(core.match('price for a quantum teleporter?', types, doctor).fallback, true);
assert.ok(core.match('doctor and dental website', types).types.length >= 2);
assert.ok(core.match('doctor and hospital website prices', types).types.length >= 2);
assert.ok(types.find(t => t.name === 'Pharmacy store').pages.includes('Shop'));
assert.ok(types.find(t => t.name === 'Diagnostic lab portal').pages.includes('Report Access'));
assert.ok(types.find(t => t.name === 'Customer relationship management').pages.includes('Sales Pipeline'));
for (const query of ['I want to order a clinic website', 'buy a website', 'hire you', 'book a project', 'get a custom quote', 'I need a quote', 'I would like a quote', 'book', 'I want to book a doctor website']) assert.equal(core.intents(query).order, true, query);
for (const query of ['Price for a doctor website', 'bookstore pages', "I don't want to order"]) assert.equal(core.intents(query).order, false, query);
for (const query of ['human please', 'representative', 'speak to the developer', 'talk to a real person']) assert.equal(core.intents(query).human, true, query);
const sample = { name: 'Test User', phone: '+1234567890', type: doctor.name, pages: ['Home','Contact'], features: ['SEO'], budget: 'USD 500', notes: 'Mobile friendly & fast', file: 'requirements.pdf' };
const summary = core.orderSummary(sample);
for (const value of [sample.name,sample.phone,sample.type,'Home, Contact','SEO',sample.budget,sample.notes,sample.file]) assert.ok(summary.includes(value));
const url = new URL(core.whatsappUrl(config.WHATSAPP_NUMBER, summary));
assert.equal(url.origin, 'https://wa.me');
assert.equal(url.pathname, '/923040010809');
assert.equal(url.searchParams.get('text'), summary);
assert.throws(() => core.whatsappUrl('YOUR_NUMBER', 'hello'));
for (const file of ['config','core','widget']) assert.ok(fs.existsSync(`assets/chatbot/${file}.js`));
console.log(`PASS: ${types.length} unique searchable offerings, 3 resolved tiers each, matching, follow-ups, multi-type queries, intent routing, safe WhatsApp encoding and complete order summary.`);
