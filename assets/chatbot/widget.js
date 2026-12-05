/* Isolated, lazy-loaded local assistant. Files and form details stay in this tab. */
(() => {
  'use strict';
  const config = window.PortfolioChatConfig;
  const core = window.PortfolioChatCore;
  if (!config || !core || !config.PRICING_CONFIG) return;
  const pc = config.PRICING_CONFIG;
  const base = new URL('.', document.currentScript.src);
  const host = document.createElement('div');
  host.id = 'portfolio-chat-widget';
  document.body.append(host);
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <link rel="stylesheet" href="${new URL('widget.css', base).href}">
    <button class="launcher" type="button" aria-label="Open project assistant" aria-haspopup="dialog" aria-expanded="false" aria-controls="chat-window">
      <!-- Official WhatsApp brand glyph (Meta brand resource via simple-icons, #25D366). -->
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
      <span class="badge" aria-hidden="true">1</span>
    </button>
    <dialog id="chat-window" aria-labelledby="chat-title">
      <header class="header"><span class="avatar" aria-hidden="true">MD</span><div><h2 id="chat-title">Project assistant</h2><p><span class="status-dot"></span>Local assistant · Ready</p></div><button class="close icon-button" type="button" aria-label="Close project assistant">×</button></header>
      <div class="disclosure">AI-style local guide · No live AI or human monitoring</div>
      <div class="chat-view">
        <div class="messages" role="log" aria-label="Project conversation" aria-live="polite" aria-relevant="additions" tabindex="0"></div>
        <p class="catalog-status hint" role="status" hidden>Loading the local project catalog…</p>
        <div class="typing" role="status" hidden><span aria-hidden="true">● ● ●</span> Assistant is typing…</div>
        <div class="suggestions" aria-label="Suggested questions"></div>
        <form class="composer"><label class="sr-only" for="chat-question">Ask about a website or project</label><input id="chat-question" name="question" type="text" maxlength="700" placeholder="Ask about a website…" autocomplete="off" required disabled><button type="submit" class="send icon-button" aria-label="Send message" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 19 9-19 9 4-9Z"/><path d="M7 12h15"/></svg></button></form>
      </div>
      <section class="order-view" aria-label="Project quote form" hidden>
        <button type="button" class="back quiet">← Back to chat</button>
        <h3>Tell me about your project</h3><p class="hint">Request a quote. Nothing is submitted until you choose to send it in WhatsApp.</p>
        <form class="order-form">
          <label>Full name <input name="fullName" autocomplete="name" required maxlength="80"></label>
          <label>WhatsApp number <input name="phone" type="tel" autocomplete="tel" placeholder="+92…" required maxlength="24"></label>
          <label>Main category <select name="mainCategory" id="order-category" required aria-describedby="type-hint"><option value="" selected disabled>Choose a main category…</option></select></label>
          <label>Subcategory / website type <select name="subcategory" id="order-subcategory" required disabled aria-describedby="type-hint"><option value="" selected disabled>Choose a main category first…</option></select></label>
          <p id="type-hint" class="hint">Pick a main category, then a matching subcategory. Choose Custom if your project is not listed.</p>
          <div class="estimate" aria-live="polite" aria-label="Live price estimate">
            <div class="estimate-head"><strong>Live estimate</strong>
              <span class="currency-toggle" role="group" aria-label="Estimate currency">
                <button type="button" class="currency-btn" data-currency="USD" aria-pressed="true">USD $</button>
                <button type="button" class="currency-btn" data-currency="PKR" aria-pressed="false">PKR ₨</button>
              </span>
            </div>
            <div class="estimate-rows"></div>
            <p class="hint estimate-note">${pc.RATES_NOTE}</p>
          </div>
          <fieldset class="pages"><legend>Required pages</legend></fieldset>
          <fieldset class="features"><legend>Features &amp; requirements</legend></fieldset>
          <details class="extra-group"><summary>More features (multilingual, analytics, security…)</summary><div class="extra-group-body"></div></details>
          <details class="extra-group"><summary>Third-party API integrations (optional)</summary><div class="extra-group-body"></div><p class="hint">${pc.API_NOTE}</p></details>
          <label class="check rush-check"><input type="checkbox" name="rush"> Rush / urgent delivery (priority build, +${Math.round((pc.RUSH_MULTIPLIER - 1) * 100)}%)</label>
          <label>Maintenance &amp; support <select name="maintenance" id="order-maintenance" required></select></label>
          <p class="hint maintenance-note" aria-live="polite"></p>
          <details class="extra-group"><summary>Domain &amp; hosting (billed separately)</summary><div class="extra-group-body">
            <label>Domain <select name="domain" id="order-domain"></select></label>
            <label>Hosting <select name="hosting" id="order-hosting"></select></label>
          </div><p class="hint">${pc.RATES_NOTE}</p></details>
          <label>Apni Marzi ki Price (your own budget) <input name="budget" maxlength="80" placeholder="e.g. USD 500 — estimated" aria-describedby="budget-hint"></label>
          <p id="budget-hint" class="hint">Optional. Your own budget is shown alongside the auto estimate. Include currency. Any agreed rate must be confirmed with the developer.</p>
          <label>Custom requirements <textarea name="notes" rows="4" maxlength="1000" placeholder="Your goals, extra pages, integrations or timeline…"></textarea></label>
          <label>Project document or image <input name="attachment" type="file" accept=".doc,.docx,.pdf,.txt,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic"></label>
          <label>File Pass (locks your package) <input name="filePass" maxlength="40" autocomplete="off" aria-describedby="filepass-hint"></label>
          <p id="filepass-hint" class="hint">If you attach a file, enter a pass/reference so the developer can match it. Only the pass text goes into the WhatsApp summary; the file itself is never uploaded, read or stored by this site.</p>
          <p class="hint">Optional file · up to 10 MB · doc/docx/pdf/txt/images. Only the filename goes into your summary.</p>
          <p class="form-error" role="alert"></p>
          <button type="submit" class="primary">Review WhatsApp summary</button>
        </form>
      </section>
    </dialog>`;
  const $ = selector => shadow.querySelector(selector);
  const launcher = $('.launcher'), dialog = $('dialog'), log = $('.messages');
  const input = $('#chat-question'), composer = $('.composer'), orderForm = $('.order-form');
  const categorySelect = $('#order-category'), subcategorySelect = $('#order-subcategory');
  const maintenanceSelect = $('#order-maintenance'), domainSelect = $('#order-domain'), hostingSelect = $('#order-hosting');
  const estimateBox = $('.estimate'), estimateRows = $('.estimate-rows'), maintenanceNote = $('.maintenance-note');
  const mobile = matchMedia('(max-width: 600px)');
  let categories = [], types = [], loading = null, lastType = null, lastQuestion = '', pending = false, greeted = false;
  let contactTimer = null, welcomePending = false;
  let quoteCurrency = 'USD', lastQuote = null, lastSelection = null;
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  function scrollLog() { log.scrollTop = log.scrollHeight; }
  function bubble(text, outgoing = false) {
    const item = el('div', `message ${outgoing ? 'sent' : 'received'}`);
    item.append(el('div', 'message-text', text));
    const meta = el('div', 'message-meta');
    const time = document.createElement('time');
    time.dateTime = new Date().toISOString();
    time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    meta.append(time);
    if (outgoing) {
      const ticks = el('span', 'ticks', '✓✓');
      ticks.setAttribute('aria-label', 'Received locally, not sent to WhatsApp'); meta.append(ticks);
    }
    item.append(meta); log.append(item);
    // Bound DOM growth without storing a transcript or personal details anywhere.
    while (log.children.length > 60) log.firstElementChild.remove();
    scrollLog(); return item;
  }
  function action(label, callback, parent) {
    const button = el('button', 'chip', label);
    button.type = 'button'; button.addEventListener('click', callback); parent.append(button); return button;
  }
  function whatsapp(label, message, parent) {
    const link = el('a', 'whatsapp-action', label);
    link.href = core.whatsappUrl(config.WHATSAPP_NUMBER, message);
    link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `${label} (opens WhatsApp in a new tab)`);
    /* Sandboxed preview frames refuse window.open for target="_blank"; fall back
       to navigating the current frame so the action is never dead. */
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      let popup = null;
      try { popup = window.open(link.href, '_blank'); } catch (_) { popup = null; }
      if (popup) { popup.opener = null; } // manual rel=noopener
      else window.location.assign(link.href); // sandboxed frame / blocked popup
    });
    parent.append(link); scrollLog(); return link;
  }
  function handoff(question, parent) {
    whatsapp('Chat on WhatsApp', `Hello Muhammad Dilawar, I would like help with this portfolio enquiry:\n\n${question || 'I would like to discuss a project with you.'}`, parent);
  }
  function suggestions() {
    const list = $('.suggestions'); list.replaceChildren();
    ['Doctor website price & pages', 'E-commerce features & delivery', 'Get a custom quote', 'Speak to a human'].forEach(text => action(text, () => ask(text), list));
  }
  // Category -> subcategory form controls. The main category select filters the subcategory select.
  function buildFormOptions() {
    const placeholder = subcategorySelect.querySelector('option');
    categorySelect.replaceChildren(categorySelect.querySelector('option'));
    categories.forEach(category => {
      const option = document.createElement('option');
      option.value = category.name; option.textContent = category.name;
      categorySelect.append(option);
    });
    const custom = document.createElement('option');
    custom.value = 'Custom'; custom.textContent = 'Custom';
    categorySelect.append(custom);
    subcategorySelect.replaceChildren(placeholder);
    subcategorySelect.disabled = true;
    const checks = (parent, name, values) => {
      values.forEach(value => {
        const label = el('label', 'check');
        const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.name = name; checkbox.value = value;
        label.append(checkbox, document.createTextNode(value)); parent.append(label);
      });
    };
    checks($('.pages'), 'pages', ['Home', 'About', 'Services', 'Products / Shop', 'Booking', 'Blog', 'Dashboard / Admin', 'Contact']);
    const extraPages = el('label', 'extra-pages');
    extraPages.append('Extra custom pages (count): ');
    const number = document.createElement('input');
    number.type = 'number'; number.name = 'extraPages'; number.min = '0'; number.max = '20'; number.value = '0';
    extraPages.append(number); $('.pages').append(extraPages);
    checks($('.features'), 'features', pc.FEATURE_CORE);
    checks($('.extra-group .extra-group-body'), 'features', pc.FEATURE_EXTRA);
    const apiBody = shadow.querySelectorAll('.extra-group .extra-group-body')[1];
    checks(apiBody, 'apis', pc.API_OPTIONS);
    const fillSelect = (select, table, defaultKey) => {
      Object.entries(table).forEach(([key, opt]) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = opt.price ? `${opt.label} — USD ${opt.price}${opt.per ? ` / ${opt.per}` : ''}` : opt.label;
        select.append(option);
      });
      select.value = defaultKey;
    };
    fillSelect(maintenanceSelect, pc.MAINTENANCE, 'none');
    fillSelect(domainSelect, pc.DOMAINS, 'skip');
    fillSelect(hostingSelect, pc.HOSTING, 'skip');
    maintenanceNote.textContent = pc.MAINTENANCE.none.note || '';
  }
  function syncSubcategories() {
    const selected = categorySelect.value;
    subcategorySelect.setCustomValidity('');
    const placeholder = subcategorySelect.querySelector('option');
    const build = names => {
      subcategorySelect.replaceChildren(placeholder);
      names.forEach(name => {
        const option = document.createElement('option');
        option.value = name; option.textContent = name;
        subcategorySelect.append(option);
      });
      const custom = document.createElement('option');
      custom.value = 'Custom'; custom.textContent = 'Custom';
      subcategorySelect.append(custom);
      subcategorySelect.disabled = false;
    };
    if (selected === 'Custom') {
      // Whole project is unlisted: subcategory locks to Custom.
      build([]);
      subcategorySelect.value = 'Custom';
    } else if (!selected) {
      subcategorySelect.replaceChildren(placeholder);
      subcategorySelect.disabled = true;
      subcategorySelect.value = '';
    } else {
      const category = categories.find(entry => entry.name === selected);
      build(category ? category.subcategories : []);
      subcategorySelect.value = '';
    }
    updateEstimate();
  }
  function selectOrderType(type) {
    if (!type) return;
    categorySelect.value = type.category;
    syncSubcategories();
    subcategorySelect.value = type.name;
    updateEstimate();
  }
  /* ---- Live quote engine wiring ------------------------------------------ */
  const complexityFallback = { brochure: 'standard', commerce: 'commerce', application: 'application' };
  function currentSelection() {
    const form = new FormData(orderForm);
    const sub = types.find(type => type.name === subcategorySelect.value && type.category === categorySelect.value);
    const pageCount = form.getAll('pages').length + Math.max(0, Math.round(Number(form.get('extraPages')) || 0));
    return {
      sub,
      basePrice: sub ? (sub.basePrice ?? pc.CATEGORY_BASE[sub.category] ?? pc.FALLBACK_BASE) : pc.FALLBACK_BASE,
      includedPages: pc.INCLUDED_PAGES,
      complexity: sub ? (sub.complexity || complexityFallback[sub.pricingProfile] || 'standard') : 'standard',
      selectedPages: pageCount,
      features: form.getAll('features'),
      apis: form.getAll('apis'),
      maintenance: maintenanceSelect.value || 'none',
      domain: domainSelect.value || 'skip',
      hosting: hostingSelect.value || 'skip',
      rush: form.get('rush') === 'on'
    };
  }
  function fmt(amount) {
    return quoteCurrency === 'USD'
      ? `$${Math.round(amount).toLocaleString('en-US')}`
      : `PKR ${core.convertCurrency(amount, pc.USD_TO_PKR_RATE).toLocaleString('en-US')}`;
  }
  function renderEstimate() {
    if (!lastQuote) return;
    estimateRows.replaceChildren();
    const row = (label, value, modifier) => {
      const line = el('div', 'estimate-row' + (modifier ? ` ${modifier}` : ''));
      line.append(el('span', 'estimate-label', label), el('span', 'estimate-value', value));
      estimateRows.append(line);
    };
    const complexityLabel = pc.COMPLEXITY_LABELS[lastQuote.complexity] || lastQuote.complexity;
    row(`Base build (${lastSelection.sub ? lastSelection.sub.name : 'Custom'})`, fmt(lastQuote.base));
    row(`Extra pages (${lastQuote.extraPagesCount} × ${fmt(lastQuote.perExtraPage)})`, fmt(lastQuote.extraPages));
    row(`Features (${lastQuote.features.length} selected)`, fmt(lastQuote.featuresTotal));
    row(`API integrations (${lastQuote.apis.length} selected)`, fmt(lastQuote.apisTotal));
    row(`Scope multiplier ×${lastQuote.multiplier} (${complexityLabel}${lastQuote.rush ? ' + rush' : ''})`, '—', 'estimate-muted');
    row('Total build cost', fmt(lastQuote.buildCost), 'estimate-total');
    row(`Maintenance — ${lastQuote.maintenance.label}`, fmt(lastQuote.maintenance.price));
    row(`Domain — ${lastQuote.domain.label}`, fmt(lastQuote.domain.price));
    row(`Hosting — ${lastQuote.hosting.label}`, fmt(lastQuote.hosting.price));
    row('Ongoing cost (first bill)', fmt(lastQuote.ongoingCost), 'estimate-total');
    row('Grand total (now)', fmt(lastQuote.grandTotal), 'estimate-grand');
  }
  // Recompute immediately (not rAF-deferred): this is state, not animation.
  function updateEstimate() {
    if (!types.length || $('.order-view').hidden) return;
    lastSelection = currentSelection();
    lastQuote = core.calculateQuote(lastSelection, pc);
    renderEstimate();
  }
  function maintenanceText(key) {
    const opt = pc.MAINTENANCE[key];
    if (!opt) return 'To discuss';
    const price = opt.price ? ` — USD ${opt.price}${opt.per ? ` / ${opt.per}` : ''}` : '';
    return `${opt.label}${price}${opt.note ? ` (${opt.note})` : ''}`;
  }
  function optionText(key, table) {
    const opt = table[key];
    if (!opt) return 'To discuss';
    const price = opt.price ? ` — USD ${opt.price}${opt.per ? ` / ${opt.per}` : ''}` : '';
    return `${opt.label}${price}${opt.note ? ` (${opt.note})` : ''}`;
  }
  function estimateText() {
    if (!lastQuote) return 'To discuss';
    const rate = pc.USD_TO_PKR_RATE;
    return `USD ${lastQuote.grandTotal.toLocaleString('en-US')} grand total now (build USD ${lastQuote.buildCost.toLocaleString('en-US')} + ongoing USD ${lastQuote.ongoingCost.toLocaleString('en-US')}) — approx PKR ${core.convertCurrency(lastQuote.grandTotal, rate).toLocaleString('en-US')} at reference rate ${rate} (configurable reference rates, subject to change)`;
  }
  async function loadKnowledge() {
    if (types.length) return true;
    if (loading) return loading;
    $('.catalog-status').hidden = false;
    loading = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(new URL('knowledge.json', base), { signal: controller.signal });
        if (!response.ok) throw new Error('Knowledge unavailable');
        const data = await response.json();
        types = core.flattenCatalog(data); // throws on any invalid category/subcategory
        categories = data.categories.map(category => ({ name: category.name, subcategories: category.subcategories.map(sub => sub.name) }));
        if (types.some(type => !config.PRICING[type.pricingProfile])) throw new Error('Invalid knowledge base');
        buildFormOptions();
        suggestions();
        input.disabled = false; $('.send').disabled = false;
        if (!greeted) {
          bubble(`Hi! I’m Dilawar’s local project guide. Explore ${categories.length} categories and ${types.length} website types — suggested pages, features, provisional prices and delivery times.\n\nTry “Price for a doctor website and how many pages?” You can also request a custom quote or talk directly on WhatsApp.\n\nThis is a searchable local assistant, not a live AI service. Estimates require developer confirmation.`);
          greeted = true;
        }
        if (welcomePending) {
          welcomePending = false;
          const welcome = bubble('👋 Welcome! You came from a contact link. Ask me about any website type — pages, features, prices or delivery — or jump straight to a custom quote.');
          action('Get a custom quote', () => showOrder(), welcome);
        }
        return true;
      } catch (_) {
        const message = bubble(`${welcomePending ? 'Welcome! ' : ''}The local website catalog could not load. You can retry or continue directly on WhatsApp.`);
        welcomePending = false;
        handoff(lastQuestion || 'The portfolio project catalog did not load. I would like a quote.', message);
        action('Retry catalog', async () => { message.remove(); await loadKnowledge(); }, message);
        return false;
      } finally { clearTimeout(timer); loading = null; $('.catalog-status').hidden = true; }
    })();
    return loading;
  }
  function openChat() {
    if (dialog.open) return;
    if (mobile.matches) dialog.showModal(); else dialog.show();
    launcher.setAttribute('aria-expanded', 'true');
    $('.badge').hidden = true;
    launcher.classList.toggle('mobile-open', mobile.matches);
    $('.close').focus({ preventScroll: true });
    loadKnowledge();
  }
  function closeChat() { dialog.close(); }
  launcher.addEventListener('click', openChat);
  $('.close').addEventListener('click', closeChat);
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    launcher.setAttribute('aria-expanded', 'false'); launcher.classList.remove('mobile-open'); launcher.focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); closeChat(); }
  });
  // Reopen with the correct native dialog modality on viewport/orientation changes.
  mobile.addEventListener('change', () => {
    if (!dialog.open) return;
    dialog.close(); openChat();
    requestAnimationFrame(() => { if (dialog.open) $('.close').focus({ preventScroll: true }); });
  });
  /* Contact-triggered auto-open: any existing "Contact", "Contact Me" or "Hire Me"
     link/button starts (or restarts) a 5000 ms timer, then the widget opens with a
     welcome message. Delegated and non-blocking — the original link action always runs. */
  const CONTACT_LABELS = new Set(['contact', 'contact me', 'hire me']);
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest('a,button,[role="button"]') : null;
    if (!target || host.contains(target)) return;
    const label = (target.getAttribute('aria-label') || target.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!CONTACT_LABELS.has(label)) return;
    clearTimeout(contactTimer);
    contactTimer = setTimeout(() => {
      contactTimer = null;
      if (dialog.open) return; // already chatting — nothing to open
      welcomePending = true;
      openChat();
    }, 5000);
  }, true);
  function showOrder(type = lastType) {
    if (!types.length) return;
    $('.chat-view').hidden = true; $('.order-view').hidden = false;
    if (type) selectOrderType(type);
    updateEstimate();
    $('.order-view').scrollTop = 0;
    $('.back').focus({ preventScroll: true });
  }
  function showChat() {
    $('.order-view').hidden = true; $('.chat-view').hidden = false; scrollLog(); input.focus({ preventScroll: true });
  }
  $('.back').addEventListener('click', showChat);
  function showCategoryTypes(categoryName) {
    const category = categories.find(entry => entry.name === categoryName);
    if (!category) return;
    const response = bubble(`Main category: ${category.name}\n${category.subcategories.length} subcategories — tap one for pages, features and provisional pricing:`);
    category.subcategories.forEach(name => action(name, () => ask(name), response));
    action('Open quote form', () => showOrder(), response);
  }
  async function ask(raw) {
    const question = raw.trim();
    if (!question || pending || !types.length) return;
    lastQuestion = question; input.value = ''; pending = true;
    bubble(question, true);
    $('.typing').hidden = false; $('.send').disabled = true;
    // A short local typing cue, never an unbounded artificial delay.
    await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350));
    $('.typing').hidden = true;
    try {
      const intent = core.intents(question);
      if (intent.human) {
        const response = bubble('Of course. Continue with Muhammad Dilawar on WhatsApp. Your question is pre-filled; review it and press Send there. No message is sent automatically.');
        handoff(question, response);
        if (intent.order) showOrder();
        return;
      }
      if (/^(hi|hello|hey|salam|assalam ?o? ?alaikum)[!. ]*$/i.test(question)) {
        bubble('Hello! Which website or web app would you like to explore? Ask about pages, features, prices or delivery—or request a custom quote.'); return;
      }
      const result = core.match(question, types, lastType);
      if (result.types.length) {
        result.types.forEach(type => {
          lastType = type;
          const response = bubble(core.describe(type, config));
          // Main category and subcategory stay separate, distinct controls.
          action(`Main category: ${type.category}`, () => showCategoryTypes(type.category), response);
          action(`Subcategory: ${type.name}`, () => ask(type.name), response);
          action('Live estimate & order', () => { selectOrderType(type); showOrder(type); }, response);
        });
      } else if (!intent.order || result.ambiguous.length) {
        const response = bubble(result.ambiguous.length ? 'A few project types could fit. Choose one below or ask the developer on WhatsApp.' : 'I couldn’t confidently match that request in the local catalog. I won’t guess an answer. Please share more detail or ask the developer on WhatsApp.');
        result.ambiguous.forEach(type => action(type.name, () => ask(type.name), response));
        handoff(question, response);
      } else {
        const response = bubble('Let’s outline your project for a custom quote. The developer will confirm your scope, price and schedule.');
        handoff(question, response);
      }
      if (intent.order) showOrder(result.types[0] || null);
    } finally { pending = false; $('.send').disabled = false; scrollLog(); }
  }
  composer.addEventListener('submit', event => { event.preventDefault(); ask(input.value.slice(0, 700)); });
  categorySelect.addEventListener('change', syncSubcategories);
  subcategorySelect.addEventListener('change', () => subcategorySelect.setCustomValidity(''));
  maintenanceSelect.addEventListener('change', () => { maintenanceNote.textContent = pc.MAINTENANCE[maintenanceSelect.value]?.note || ''; updateEstimate(); });
  shadow.querySelectorAll('.currency-btn').forEach(button => {
    button.addEventListener('click', () => {
      quoteCurrency = button.dataset.currency === 'PKR' ? 'PKR' : 'USD';
      shadow.querySelectorAll('.currency-btn').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      renderEstimate();
    });
  });
  // Live pricing: any form edit recomputes the estimate immediately.
  orderForm.addEventListener('input', updateEstimate);
  orderForm.addEventListener('change', updateEstimate);
  orderForm.elements.phone.addEventListener('input', () => orderForm.elements.phone.setCustomValidity(''));
  orderForm.elements.fullName.addEventListener('input', () => orderForm.elements.fullName.setCustomValidity(''));
  const attachment = orderForm.elements.attachment;
  const filePassInput = orderForm.elements.filePass;
  attachment.addEventListener('change', () => {
    attachment.setCustomValidity(''); $('.form-error').textContent = '';
    const file = attachment.files[0];
    if (!file) return;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!['doc','docx','pdf','txt','jpg','jpeg','png','webp','gif','avif','heic'].includes(extension) || file.size > 10 * 1024 * 1024) {
      attachment.setCustomValidity('Choose a supported document/image no larger than 10 MB.'); attachment.reportValidity();
    }
  });
  filePassInput.addEventListener('input', () => filePassInput.setCustomValidity(''));
  function genUploadRef() {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    return `UP-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${hex}`;
  }
  function fileSizeText(size) {
    return size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`;
  }
  /* Optional operator-owned upload endpoint (e.g. a GitHub Action commit service).
     Empty UPLOAD_WEBHOOK_URL (default) means: no upload and no network call at all.
     This frontend never embeds tokens; the endpoint must handle authentication itself. */
  async function maybeUpload(file, fileInfo) {
    const url = pc.UPLOAD_WEBHOOK_URL;
    if (!url || !file) return;
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('uploadRef', fileInfo.ref);
      body.append('filePass', fileInfo.pass);
      body.append('targetPath', fileInfo.targetPath);
      const response = await fetch(url, { method: 'POST', body });
      if (!response.ok) throw new Error('endpoint');
      $('.form-error').textContent = `Package queued for upload (reference ${fileInfo.ref}).`;
    } catch (_) {
      $('.form-error').textContent = 'Upload endpoint unreachable; attach the file manually in WhatsApp.';
    }
  }
  orderForm.addEventListener('submit', event => {
    event.preventDefault();
    const category = categorySelect.value;
    const subcategory = subcategorySelect.value;
    if (!category || !subcategory) {
      (category ? subcategorySelect : categorySelect).reportValidity();
      return;
    }
    const selected = types.find(type => type.name === subcategory && type.category === category);
    if (!selected && subcategory !== 'Custom') {
      subcategorySelect.setCustomValidity('Choose a listed website type, or choose Custom.'); subcategorySelect.reportValidity(); return;
    }
    const phone = orderForm.elements.phone;
    const phoneValue = phone.value.trim();
    const digits = phoneValue.replace(/\D/g, '');
    phone.setCustomValidity(/^\+?[\d ()-]+$/.test(phoneValue) && digits.length >= 8 && digits.length <= 15 ? '' : 'Enter a WhatsApp number with 8–15 digits, including your country code.');
    const name = orderForm.elements.fullName;
    name.setCustomValidity(name.value.trim() ? '' : 'Enter your full name.');
    const file = attachment.files[0];
    const pass = filePassInput.value.trim();
    filePassInput.setCustomValidity(file && !pass ? 'Enter a File Pass (reference) to lock your package, or remove the file.' : '');
    if (!orderForm.reportValidity()) return;
    const form = new FormData(orderForm);
    updateEstimate();
    let fileInfo = null;
    if (file) {
      const ref = genUploadRef();
      fileInfo = { name: file.name, sizeText: fileSizeText(file.size), pass, ref, targetPath: `${pc.UPLOADS_PATH}${ref}-${file.name}` };
      maybeUpload(file, fileInfo); // no-op unless an operator endpoint is configured
    }
    const summary = core.orderSummary({
      name: form.get('fullName').trim(), phone: form.get('phone').trim(),
      category: category, subcategory: subcategory,
      pages: form.getAll('pages'), extraPages: Math.max(0, Math.round(Number(form.get('extraPages')) || 0)),
      features: form.getAll('features'), apis: form.getAll('apis'),
      rush: form.get('rush') === 'on',
      maintenanceText: maintenanceText(maintenanceSelect.value),
      domainText: optionText(domainSelect.value, pc.DOMAINS),
      hostingText: optionText(hostingSelect.value, pc.HOSTING),
      estimateText: estimateText(),
      budget: form.get('budget').trim(), notes: form.get('notes').trim(),
      file: fileInfo
    });
    const response = bubble(summary);
    if (file) response.append(el('p', 'file-reminder', `Please attach your selected file (${file.name}) directly in the WhatsApp chat after it opens.`));
    whatsapp('Send Order via WhatsApp', summary, response);
    response.append(el('p', 'hint', 'Opens WhatsApp with this summary. Review it and press Send there. This website has not sent an order or uploaded your file.'));
    showChat();
  });
})();
