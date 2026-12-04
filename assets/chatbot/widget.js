/* Isolated, lazy-loaded local assistant. Files and form details stay in this tab. */
(() => {
  'use strict';
  const config = window.PortfolioChatConfig;
  const core = window.PortfolioChatCore;
  if (!config || !core) return;
  const base = new URL('.', document.currentScript.src);
  const host = document.createElement('div');
  host.id = 'portfolio-chat-widget';
  document.body.append(host);
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <link rel="stylesheet" href="${new URL('widget.css', base).href}">
    <button class="launcher" type="button" aria-label="Open project assistant" aria-haspopup="dialog" aria-expanded="false" aria-controls="chat-window">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 15.5a11 11 0 0 1-16.5 9.6L5 27l1.8-5.6A11 11 0 1 1 27 15.5Z"/><path d="M11 10c0 5 3 8 8 9l2-3-3-1-1 1c-2-1-3-2-4-4l1-1-2-2Z"/></svg>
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
          <label>Website type / category <input name="websiteType" list="website-types" placeholder="Search types or choose Custom" required maxlength="120" autocomplete="off" aria-describedby="type-hint"><datalist id="website-types"></datalist></label>
          <p id="type-hint" class="hint">Choose a suggested type, or enter Custom. Type names and categories are searchable.</p>
          <fieldset class="pages"><legend>Required pages</legend></fieldset>
          <fieldset class="features"><legend>Required features</legend></fieldset>
          <label>Estimated / agreed budget <input name="budget" maxlength="80" placeholder="e.g. USD 500 — estimated" aria-describedby="budget-hint"></label>
          <p id="budget-hint" class="hint">Include currency. Any agreed rate must be confirmed with the developer.</p>
          <label>Custom requirements <textarea name="notes" rows="4" maxlength="1000" placeholder="Your goals, extra pages, integrations or timeline…"></textarea></label>
          <label>Project document or image <input name="attachment" type="file" accept=".doc,.docx,.pdf,.txt,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic"></label>
          <p class="hint">Optional · up to 10 MB. Only the filename goes into your summary. No file is uploaded, read or stored by this site.</p>
          <p class="form-error" role="alert"></p>
          <button type="submit" class="primary">Review WhatsApp summary</button>
        </form>
      </section>
    </dialog>`;
  const $ = selector => shadow.querySelector(selector);
  const launcher = $('.launcher'), dialog = $('dialog'), log = $('.messages');
  const input = $('#chat-question'), composer = $('.composer'), orderForm = $('.order-form');
  const mobile = matchMedia('(max-width: 600px)');
  let types = [], loading = null, lastType = null, lastQuestion = '', pending = false, greeted = false;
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
    parent.append(link); scrollLog(); return link;
  }
  function handoff(question, parent) {
    whatsapp('Chat on WhatsApp', `Hello Muhammad Dilawar, I would like help with this portfolio enquiry:\n\n${question || 'I would like to discuss a project with you.'}`, parent);
  }
  function suggestions() {
    const list = $('.suggestions'); list.replaceChildren();
    ['Doctor website price & pages', 'E-commerce features & delivery', 'Get a custom quote', 'Speak to a human'].forEach(text => action(text, () => ask(text), list));
  }
  function buildOptions() {
    const list = $('#website-types'); list.replaceChildren();
    const custom = document.createElement('option'); custom.value = 'Custom'; list.append(custom);
    [...types].sort((a, b) => a.name.localeCompare(b.name)).forEach(type => {
      const option = document.createElement('option'); option.value = type.name; option.label = type.category; list.append(option);
    });
    const checks = (selector, name, values) => {
      values.forEach(value => {
        const label = el('label', 'check');
        const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.name = name; checkbox.value = value;
        label.append(checkbox, document.createTextNode(value)); $(selector).append(label);
      });
    };
    checks('.pages', 'pages', ['Home', 'About', 'Services', 'Products / Shop', 'Booking', 'Blog', 'Dashboard / Admin', 'Contact']);
    checks('.features', 'features', ['Responsive design', 'Payment gateway', 'WhatsApp integration', 'SEO', 'User accounts', 'Dashboard', 'Automation', 'AI integration']);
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
        if (!Array.isArray(data.types) || data.types.length < 200 || data.types.some(type =>
          typeof type.name !== 'string' || typeof type.category !== 'string' || !Array.isArray(type.aliases) ||
          !Array.isArray(type.pages) || !Array.isArray(type.features) || !config.PRICING[type.pricingProfile]
        )) throw new Error('Invalid knowledge base');
        types = data.types;
        buildOptions(); suggestions();
        input.disabled = false; $('.send').disabled = false;
        if (!greeted) {
          bubble(`Hi! I’m Dilawar’s local project guide. Explore ${types.length} website and web app types, suggested pages, features, provisional prices and delivery times.\n\nTry “Price for a doctor website and how many pages?” You can also request a custom quote or talk directly on WhatsApp.\n\nThis is a searchable local assistant, not a live AI service. Estimates require developer confirmation.`);
          greeted = true;
        }
        return true;
      } catch (_) {
        const message = bubble('The local website catalog could not load. You can retry or continue directly on WhatsApp.');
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
  function showOrder(type = lastType) {
    if (!types.length) return;
    $('.chat-view').hidden = true; $('.order-view').hidden = false;
    if (type && !orderForm.elements.websiteType.value) orderForm.elements.websiteType.value = type.name;
    $('.order-view').scrollTop = 0;
    $('.back').focus({ preventScroll: true });
  }
  function showChat() {
    $('.order-view').hidden = true; $('.chat-view').hidden = false; scrollLog(); input.focus({ preventScroll: true });
  }
  $('.back').addEventListener('click', showChat);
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
          action('Request a quote for this', () => { orderForm.elements.websiteType.value = type.name; showOrder(type); }, response);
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
  orderForm.elements.websiteType.addEventListener('input', () => orderForm.elements.websiteType.setCustomValidity(''));
  orderForm.elements.phone.addEventListener('input', () => orderForm.elements.phone.setCustomValidity(''));
  orderForm.elements.fullName.addEventListener('input', () => orderForm.elements.fullName.setCustomValidity(''));
  const attachment = orderForm.elements.attachment;
  attachment.addEventListener('change', () => {
    attachment.setCustomValidity(''); $('.form-error').textContent = '';
    const file = attachment.files[0];
    if (!file) return;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!['doc','docx','pdf','txt','jpg','jpeg','png','webp','gif','avif','heic'].includes(extension) || file.size > 10 * 1024 * 1024) {
      attachment.setCustomValidity('Choose a supported document/image no larger than 10 MB.'); attachment.reportValidity();
    }
  });
  orderForm.addEventListener('submit', event => {
    event.preventDefault();
    const typeField = orderForm.elements.websiteType;
    const selected = types.find(type => type.name.toLowerCase() === typeField.value.trim().toLowerCase());
    if (!selected && typeField.value.trim().toLowerCase() !== 'custom') {
      typeField.setCustomValidity('Choose a listed website type, or enter Custom.'); typeField.reportValidity(); return;
    }
    const phone = orderForm.elements.phone;
    const phoneValue = phone.value.trim();
    const digits = phoneValue.replace(/\D/g, '');
    phone.setCustomValidity(/^\+?[\d ()-]+$/.test(phoneValue) && digits.length >= 8 && digits.length <= 15 ? '' : 'Enter a WhatsApp number with 8–15 digits, including your country code.');
    const name = orderForm.elements.fullName;
    name.setCustomValidity(name.value.trim() ? '' : 'Enter your full name.');
    if (!orderForm.reportValidity()) return;
    const form = new FormData(orderForm);
    const file = attachment.files[0];
    const summary = core.orderSummary({
      name: form.get('fullName').trim(), phone: form.get('phone').trim(), type: selected?.name || 'Custom',
      pages: form.getAll('pages'), features: form.getAll('features'), budget: form.get('budget').trim(), notes: form.get('notes').trim(), file: file?.name || ''
    });
    const response = bubble(summary);
    if (file) response.append(el('p', 'file-reminder', `Please attach your selected file (${file.name}) directly in the WhatsApp chat after it opens.`));
    whatsapp('Send Order via WhatsApp', summary, response);
    response.append(el('p', 'hint', 'Opens WhatsApp with this summary. Review it and press Send there. This website has not sent an order or uploaded your file.'));
    showChat();
  });
})();
