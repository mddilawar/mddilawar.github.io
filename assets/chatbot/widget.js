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
  const categorySelect = $('#order-category'), subcategorySelect = $('#order-subcategory');
  const mobile = matchMedia('(max-width: 600px)');
  let categories = [], types = [], loading = null, lastType = null, lastQuestion = '', pending = false, greeted = false;
  let contactTimer = null, welcomePending = false;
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
  }
  function selectOrderType(type) {
    if (!type) return;
    categorySelect.value = type.category;
    syncSubcategories();
    subcategorySelect.value = type.name;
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
          action('Request a quote for this', () => { selectOrderType(type); showOrder(type); }, response);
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
    if (!orderForm.reportValidity()) return;
    const form = new FormData(orderForm);
    const file = attachment.files[0];
    const summary = core.orderSummary({
      name: form.get('fullName').trim(), phone: form.get('phone').trim(),
      category: category, subcategory: subcategory,
      pages: form.getAll('pages'), features: form.getAll('features'), budget: form.get('budget').trim(), notes: form.get('notes').trim(), file: file?.name || ''
    });
    const response = bubble(summary);
    if (file) response.append(el('p', 'file-reminder', `Please attach your selected file (${file.name}) directly in the WhatsApp chat after it opens.`));
    whatsapp('Send Order via WhatsApp', summary, response);
    response.append(el('p', 'hint', 'Opens WhatsApp with this summary. Review it and press Send there. This website has not sent an order or uploaded your file.'));
    showChat();
  });
})();
