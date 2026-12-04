/* Pure, testable local matching/formatting. No model, API, analytics or network calls. */
(function (scope) {
  'use strict';
  const normalize = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const filler = new Set('store portal platform dashboard system company firm studio practice center centre a an the i my we our you your want need website websites web site sites application applications app apps for of and or with to please can build make price prices cost pricing pages features delivery time how many much what include included is are do does it me about tell get custom service services online'.split(' '));
  const tokens = text => normalize(text).split(' ').filter(t => t && !filler.has(t));
  function search(text, types) {
    const query = ` ${normalize(text)} `;
    const trimmed = normalize(text);
    const qTokens = new Set(tokens(text));
    return types.map(type => {
      let score = trimmed === normalize(type.name) ? 200 : 0;
      // Mentioning the main category surfaces its subcategories; partial word
      // coverage scores below the alias threshold so specific aliases win.
      const catTokens = tokens(type.category);
      if (trimmed.length >= 4 && catTokens.length) {
        const covered = catTokens.filter(t => qTokens.has(t) || qTokens.has(`${t}s`) || (t.endsWith('s') && qTokens.has(t.slice(0, -1)))).length;
        if (covered) score = Math.max(score, Math.round(60 + 40 * (covered / catTokens.length)));
      }
      for (const phrase of [type.name, ...type.aliases]) {
        const normalized = normalize(phrase);
        const keyTokens = tokens(phrase);
        if (!keyTokens.length) continue;
        if (query.includes(` ${normalized} `)) score = Math.max(score, 90 + keyTokens.length * 5);
        const matches = keyTokens.filter(t => qTokens.has(t) || qTokens.has(`${t}s`) || (t.endsWith('s') && qTokens.has(t.slice(0, -1)))).length;
        if (matches === keyTokens.length) score = Math.max(score, 70 + keyTokens.length * 5);
      }
      return { type, score };
    }).filter(result => result.score >= 75).sort((a, b) => b.score - a.score);
  }
  function match(text, types, previous = null) {
    const hits = search(text, types);
    if (hits.length) {
      const max = hits[0].score;
      const best = hits.filter(h => h.score >= Math.max(75, max - 30));
      if (best.length > 3) return { types: [], ambiguous: best.slice(0, 6).map(h => h.type), fallback: true };
      return { types: best.slice(0, 3).map(h => h.type), ambiguous: [], fallback: false };
    }
    const followUp = /\b(price|cost|budget|packages?|pages?|features?|delivery|days|weeks|how long|how much|how many|included)\b/i.test(text);
    // Reuse context only for short questions without a new, unknown subject.
    const contextWords = tokens(text).filter(t => !['budget','package','packages','days','weeks','long','will','take','its','that','this','also','please','more'].includes(t));
    if (previous && followUp && contextWords.length === 0) return { types: [previous], ambiguous: [], fallback: false };
    return { types: [], ambiguous: [], fallback: true };
  }
  function intents(text) {
    const human = /\b(human|representative|real person|agent)\b|\b(speak|talk|connect|chat)\s+(?:to|with)\s+(?:a\s+|the\s+)?(?:developer|person|owner|dilawar)\b|\bwhatsapp\s+(?:you|him|developer)\b/i.test(text);
    const negative = /\b(don'?t|do not|not ready to|no need to)\s+(?:want to\s+)?(?:get a |request a )?(?:order|buy|hire|book|purchase|quote|quotation)\b/i.test(text);
    const order = !negative && (/\b(order|buy|hire|purchase|quote|quotation)\b/i.test(text) || /\bbook\s+(?:a\s+|the\s+|my\s+)?(?:project|website|consultation|service)\b|\b(?:want|like|need|ready)\b.{0,25}\bbook\b|^book[!. ]*$/i.test(text));
    return { human, order };
  }
  function describe(type, config) {
    const packages = config.PRICING[type.pricingProfile];
    const tiers = packages.map(t => `${t.name} — from ${config.CURRENCY} ${t.price.toLocaleString('en-US')} · ${t.delivery}\n${t.scope}`).join('\n\n');
    return `${type.name}\nCategory: ${type.category}\n\nSuggested pages / screens (${type.pages.length}):\n${type.pages.join(', ')}\n\nKey features to scope:\n${type.features.join(' · ')}\n\nEstimated packages & delivery:\n${tiers}\n\nPage/screen counts above describe the full suggested structure, not a promise that every tier includes every page or feature. Starter is an MVP; the selected tier determines included scope.\n\n${type.scopeNote}\n\n${config.PRICE_NOTE}`;
  }
  function whatsappUrl(number, message) {
    if (!/^\d{8,15}$/.test(number)) throw new Error('Configure WHATSAPP_NUMBER as international digits only.');
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }
  /* ---- Live quote engine (pure, testable) --------------------------------
     Total_Build_Cost = Math.round((B + P_extra + F_add + API_add) * M)
     Ongoing_Cost     = Maint_Cost + Domain_Cost + Hosting_Cost
     Grand_Total_Now  = Total_Build_Cost + Ongoing_Cost          ---- */
  function calculateQuote(selection, pc) {
    const base = Math.max(0, Math.round(Number(selection.basePrice) || 0));
    const includedPages = Math.max(1, Math.round(Number(selection.includedPages) || pc.INCLUDED_PAGES));
    const selectedPages = Math.max(0, Math.round(Number(selection.selectedPages) || 0));
    const extraPagesCount = Math.max(0, selectedPages - includedPages);
    const extraPages = extraPagesCount * pc.PER_EXTRA_PAGE;
    const features = (selection.features || []).map(name => ({ name, price: pc.FEATURE_PRICES[name] ?? 0 }));
    const featuresTotal = features.reduce((sum, f) => sum + f.price, 0);
    const apis = (selection.apis || []).map(name => ({ name, price: pc.API_PRICES[name] ?? 0 }));
    const apisTotal = apis.reduce((sum, a) => sum + a.price, 0);
    const complexityMultiplier = pc.COMPLEXITY_MULTIPLIER[selection.complexity] ?? 1;
    const multiplier = complexityMultiplier * (selection.rush ? pc.RUSH_MULTIPLIER : 1);
    const buildCost = Math.round((base + extraPages + featuresTotal + apisTotal) * multiplier);
    const maintenance = pc.MAINTENANCE[selection.maintenance] ?? pc.MAINTENANCE.none;
    const domain = pc.DOMAINS[selection.domain] ?? pc.DOMAINS.skip;
    const hosting = pc.HOSTING[selection.hosting] ?? pc.HOSTING.skip;
    const ongoingCost = (maintenance.price || 0) + (domain.price || 0) + (hosting.price || 0);
    return {
      base, includedPages, selectedPages, extraPagesCount, perExtraPage: pc.PER_EXTRA_PAGE, extraPages,
      features, featuresTotal, apis, apisTotal,
      complexity: selection.complexity || 'standard', complexityMultiplier, rush: !!selection.rush, multiplier: Math.round(multiplier * 10000) / 10000,
      buildCost, maintenance, domain, hosting, ongoingCost, grandTotal: buildCost + ongoingCost
    };
  }
  // Converts a USD amount into the configured foreign currency reference rate (PKR).
  function convertCurrency(amount, rate) { return Math.round((Number(amount) || 0) * (Number(rate) || 0)); }
  function orderSummary(data) {
    const pagesText = `${(data.pages || []).join(', ') || 'To discuss'}${data.extraPages ? ` (+${data.extraPages} extra custom page${data.extraPages > 1 ? 's' : ''})` : ''}`;
    const lines = [
      'PORTFOLIO PROJECT ENQUIRY', '',
      `Name: ${data.name}`,
      `WhatsApp: ${data.phone}`,
      `Category: ${data.category}`,
      `Subcategory: ${data.subcategory}`,
      `Pages: ${pagesText}`,
      `Features: ${(data.features || []).join(', ') || 'To discuss'}`,
      `API integrations: ${(data.apis || []).join(', ') || 'None selected'}`,
      `Rush delivery: ${data.rush ? 'Yes (priority build)' : 'No'}`,
      `Maintenance: ${data.maintenanceText || 'To discuss'}`,
      `Domain: ${data.domainText || 'To discuss'}`,
      `Hosting: ${data.hostingText || 'To discuss'}`,
      `Auto estimate (provisional): ${data.estimateText || 'To discuss'}`,
      `Apni Marzi ki Price (client budget): ${data.budget || 'To discuss'}`,
      `Custom requirements: ${data.notes || 'None provided'}`
    ];
    if (data.file) {
      lines.push('',
        `File Name: ${data.file.name} (${data.file.sizeText})`,
        'Locked Status: Yes (File Pass Protected)',
        `File Pass: ${data.file.pass}`,
        `Upload Reference: ${data.file.ref}`,
        `Target Path / Reference: ${data.file.targetPath}`);
    } else {
      lines.push('', 'File Name: None', 'Locked Status: No file selected');
    }
    lines.push('', 'This is a request for a quote, not an accepted order or confirmed price. The auto estimate is a live calculation from selected options, not a fixed quote. Please confirm scope, delivery and final rate.');
    if (data.file) lines.push('I will attach the selected file manually in this WhatsApp chat.');
    return lines.join('\n');
  }
  // Validates the hierarchical catalog (Main Category -> Subcategory) and flattens it
  // into the searchable type list used everywhere else. Throws on any invalid entry.
  function flattenCatalog(data) {
    if (!data || !Array.isArray(data.categories) || !data.categories.length) throw new Error('Catalog must contain a categories array.');
    const types = [];
    const ids = new Set(), names = new Set();
    data.categories.forEach((category, ci) => {
      if (typeof category?.name !== 'string' || !category.name.trim() || !Array.isArray(category.subcategories) || !category.subcategories.length) {
        throw new Error(`Invalid category at position ${ci}.`);
      }
      category.subcategories.forEach((sub, si) => {
        if (typeof sub?.name !== 'string' || !sub.name.trim() || !Array.isArray(sub.aliases) || !sub.aliases.length ||
            !Array.isArray(sub.pages) || sub.pages.length < 5 || !Array.isArray(sub.features) || sub.features.length < 4 ||
            typeof sub.id !== 'string' || !sub.id || typeof sub.scopeNote !== 'string' || !sub.scopeNote) {
          throw new Error(`Invalid subcategory "${category.name}" #${si}.`);
        }
        if (sub.basePrice !== undefined && (typeof sub.basePrice !== 'number' || !(sub.basePrice > 0))) throw new Error(`Invalid basePrice for "${sub.name}".`);
        if (sub.complexity !== undefined && typeof sub.complexity !== 'string') throw new Error(`Invalid complexity for "${sub.name}".`);
        if (ids.has(sub.id) || names.has(sub.name)) throw new Error(`Duplicate id or name: ${sub.id}`);
        ids.add(sub.id); names.add(sub.name);
        types.push({ id: sub.id, name: sub.name, category: category.name, aliases: [...sub.aliases], pages: [...sub.pages], features: [...sub.features], pricingProfile: sub.pricingProfile, scopeNote: sub.scopeNote, basePrice: sub.basePrice, complexity: sub.complexity });
      });
    });
    return types;
  }
  const api = { normalize, search, match, intents, describe, whatsappUrl, orderSummary, flattenCatalog, calculateQuote, convertCurrency };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else scope.PortfolioChatCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
