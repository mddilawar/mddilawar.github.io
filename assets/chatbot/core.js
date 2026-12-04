/* Pure, testable local matching/formatting. No model, API, analytics or network calls. */
(function (scope) {
  'use strict';
  const normalize = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const filler = new Set('store portal platform dashboard system company firm studio practice center centre a an the i my we our you your want need website websites web site sites application applications app apps for of and or with to please can build make price prices cost pricing pages features delivery time how many much what include included is are do does it me about tell get custom service services online'.split(' '));
  const tokens = text => normalize(text).split(' ').filter(t => t && !filler.has(t));
  function search(text, types) {
    const query = ` ${normalize(text)} `;
    const qTokens = new Set(tokens(text));
    return types.map(type => {
      let score = normalize(text) === normalize(type.name) ? 200 : 0;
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
    return `${type.name}\n${type.category}\n\nSuggested pages / screens (${type.pages.length}):\n${type.pages.join(', ')}\n\nKey features to scope:\n${type.features.join(' · ')}\n\nEstimated packages & delivery:\n${tiers}\n\nPage/screen counts above describe the full suggested structure, not a promise that every tier includes every page or feature. Starter is an MVP; the selected tier determines included scope.\n\n${type.scopeNote}\n\n${config.PRICE_NOTE}`;
  }
  function whatsappUrl(number, message) {
    if (!/^\d{8,15}$/.test(number)) throw new Error('Configure WHATSAPP_NUMBER as international digits only.');
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }
  function orderSummary(data) {
    return `PORTFOLIO PROJECT ENQUIRY\n\nName: ${data.name}\nWhatsApp: ${data.phone}\nWebsite type: ${data.type}\nPages: ${data.pages.join(', ') || 'To discuss'}\nFeatures: ${data.features.join(', ') || 'To discuss'}\nBudget / agreed rate (client supplied): ${data.budget || 'To discuss'}\nCustom requirements: ${data.notes || 'None provided'}\nSelected file: ${data.file || 'None'}\n\nThis is a request for a quote, not an accepted order or confirmed price. Please confirm scope, delivery and final rate.${data.file ? '\nI will attach the selected file manually in this WhatsApp chat.' : ''}`;
  }
  const api = { normalize, search, match, intents, describe, whatsappUrl, orderSummary };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else scope.PortfolioChatCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
