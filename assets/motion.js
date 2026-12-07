/* No dependencies, no network requests, no build step. One frame loop owns motion. */
(() => {
  'use strict';
  const root = document.documentElement;
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const pointerQuery = matchMedia('(hover: hover) and (pointer: fine)');
  let reduced = motionQuery.matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const make = (tag, className, parent, hidden = true) => {
    const el = document.createElement(tag);
    el.className = className;
    if (hidden) el.setAttribute('aria-hidden', 'true');
    if (parent) parent.append(el);
    return el;
  };
  const field = make('div', 'aurora-field', document.body);
  for (let i = 0; i < 3; i++) make('span', 'aurora-blob', field);
  make('div', 'scroll-progress', document.body);
  const cursor = make('div', 'kinetic-cursor', document.body);
  const dot = make('div', 'kinetic-dot', document.body);
  const aura = document.querySelector('.cursor-aura');
  const heroCopy = document.querySelector('.hero-copy');
  const portrait = document.querySelector('.portrait');
  let orbitAnimations = [], orbitRate = 1, orbitActive = false, portraitVisible = true;
  if (portrait) {
    make('span', 'portrait-gold', portrait);
    const assembly = make('div', 'orbital-system', portrait);
    for (let i = 0; i < 4; i++) {
      const track = make('span', 'orbit-track', assembly);
      make('span', 'orbit-node', track);
      if (i % 2 === 0) make('span', 'orbit-node', track);
    }
    make('span', 'orbit-ripple', assembly);
    make('span', 'orbit-ripple', assembly);
    // Playback rate changes preserve the current angle (duration changes would jump).
    if (assembly.getAnimations) orbitAnimations = assembly.getAnimations({ subtree: true }).filter(a => a.animationName === 'kinetic-orbit');
    const orbitState = active => {
      orbitActive = active;
      portrait.classList.toggle('is-orbit-active', active && !reduced);
    };
    portrait.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') orbitState(true); });
    portrait.addEventListener('pointerdown', () => orbitState(true), { passive: true });
    portrait.addEventListener('pointerleave', () => orbitState(false));
    window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') orbitState(false); }, { passive: true });
    window.addEventListener('pointercancel', () => orbitState(false), { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      portraitVisible = entries[0].isIntersecting;
      portrait.classList.toggle('motion-offscreen', !portraitVisible);
    }, { rootMargin: '80px' }).observe(portrait);
  }

  // Add small category markers, not invented project claims or replacement text.
  const cards = [...document.querySelectorAll('.card, .contact-panel, .contact-entry')];
  cards.forEach((card, index) => {
    card.classList.add('motion-card');
    card.style.setProperty('--reveal-delay', `${index % 4 * 55}ms`);
    card.style.setProperty('--detail-delay', `${index % 4 * .035}s`);
    make('span', 'card-beam', card);
    if (!card.matches('.contact-entry') && !card.querySelector('.motion-detail')) {
      const label = card.closest('section')?.querySelector('.section-head > .tag')?.textContent || 'Portfolio';
      const detail = make('span', 'motion-detail', null);
      detail.textContent = `${String(index + 1).padStart(2, '0')} / ${label}`;
      card.prepend(detail);
    }
    card.querySelectorAll('.tech-tag, .preview').forEach((tag, i) => tag.style.setProperty('--detail-delay', `${i * .045}s`));
  });

  if ('IntersectionObserver' in window) {
    const ambientObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.classList.toggle('motion-offscreen', !entry.isIntersecting);
    }), { rootMargin: '80px' });
    cards.forEach(card => ambientObserver.observe(card));
  }

  // Split only text nodes; retain heading elements, gradients, whitespace, and wording.
  document.querySelectorAll('.section-head h2').forEach(heading => {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let order = 0;
    nodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(word => {
        if (!word.trim()) { fragment.append(document.createTextNode(word)); return; }
        const span = make('span', 'kinetic-word', null, false);
        span.textContent = word;
        span.style.setProperty('--word-delay', `${order++ * 30}ms`);
        fragment.append(span);
      });
      node.replaceWith(fragment);
    });
  });
  const role = document.querySelector('.role');
  const roles = [];
  if (role) [...role.childNodes].filter(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim()).forEach(node => {
    const span = make('span', 'role-fragment', null, false);
    span.textContent = node.textContent;
    node.replaceWith(span);
    roles.push(span);
  });
  let currentRole = -1;

  const top = make('button', 'back-to-top', document.body, false);
  top.type = 'button';
  top.setAttribute('aria-label', 'Back to top');
  top.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/></svg><span aria-hidden="true">↑</span>';
  top.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
    // Move keyboard focus to the start instead of leaving it on a hidden control.
    const home = document.querySelector('#home');
    if (home) { home.setAttribute('tabindex', '-1'); home.focus({ preventScroll: true }); }
  });
  const toast = make('div', 'motion-toast', document.body, false);
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.setAttribute('aria-atomic', 'true');
  let toastTimer;
  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-shown');
    toastTimer = setTimeout(() => toast.classList.remove('is-shown'), 3000);
  }
  async function copyContact(value, label, trigger) {
    let copied = false;
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(value); copied = true; } } catch (_) { /* Browser permission denied: use selection fallback. */ }
    if (!copied) {
      const input = document.createElement('textarea');
      input.value = value;
      input.setAttribute('readonly', '');
      input.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
      document.body.append(input);
      input.select();
      try { copied = document.execCommand('copy'); } catch (_) { /* Report honestly below. */ }
      input.remove();
      trigger.focus({ preventScroll: true });
    }
    notify(copied ? `${label} copied to clipboard` : `Please copy: ${value}`);
  }
  /* Exposed for the sandboxed-preview fallback: tel:/mailto: navigations are
     refused in opaque-origin preview frames, so those links copy instead. */
  window.portfolioCopyContact = (value, label) => copyContact(value, label, document.body);
  const mail = document.querySelector('.contact a[href^="mailto:"]');
  if (mail) {
    const copy = make('button', 'button copy-email', mail.parentElement, false);
    copy.type = 'button';
    copy.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M12 7V3H3v9h4"/></svg> Copy email';
    copy.addEventListener('click', () => copyContact(mail.getAttribute('href').slice(7).split('?')[0], 'Email', copy));
  }
  document.querySelectorAll('[data-copy-value]').forEach(button => {
    button.addEventListener('click', () => copyContact(button.dataset.copyValue, button.dataset.copyLabel, button));
    // Action links remain useful without JS; copy controls appear only when ready.
    button.hidden = false;
  });

  let activeCard = null, cardRect = null, magnet = null, magnetRect = null;
  let cardDirty = false, magnetDirty = false;
  let pointer = { x: innerWidth / 2, y: innerHeight * .35, active: false, kind: 'mouse', down: false };
  const smooth = { x: pointer.x, y: pointer.y, depthX: 0, depthY: 0 };
  function resetCard() {
    if (activeCard) {
      activeCard.classList.remove('is-interacting');
      activeCard.style.setProperty('--rx', '0deg');
      activeCard.style.setProperty('--ry', '0deg');
    }
    activeCard = null; cardRect = null;
  }
  function selectCard(card) {
    if (activeCard !== card) resetCard();
    activeCard = card;
    cardRect = card.getBoundingClientRect();
    cardDirty = true;
    card.classList.add('is-interacting');
  }
  cards.forEach(card => {
    card.addEventListener('pointerenter', e => { if (!reduced && e.pointerType !== 'touch') selectCard(card); });
    card.addEventListener('pointerdown', () => { if (!reduced) selectCard(card); }, { passive: true });
    card.addEventListener('pointerleave', () => { if (activeCard === card) resetCard(); });
    card.addEventListener('focusout', e => { if (!card.contains(e.relatedTarget)) card.classList.remove('is-interacting'); });
  });
  function resetMagnet() {
    if (magnet) { magnet.style.setProperty('--magnet-x', '0px'); magnet.style.setProperty('--magnet-y', '0px'); }
    magnet = null;
  }
  document.querySelectorAll('.button').forEach(button => {
    button.addEventListener('pointerenter', e => {
      if (reduced || !pointerQuery.matches || e.pointerType === 'touch') return;
      resetMagnet(); magnet = button; magnetRect = button.getBoundingClientRect(); magnetDirty = true;
    });
    button.addEventListener('pointerleave', resetMagnet);
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('.button, .back-to-top');
    if (!button || reduced) return;
    const box = button.getBoundingClientRect();
    const ripple = make('span', 'click-ripple', button);
    ripple.style.left = `${event.detail ? event.clientX - box.left : box.width / 2}px`;
    ripple.style.top = `${event.detail ? event.clientY - box.top : box.height / 2}px`;
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  });
  window.addEventListener('pointermove', event => {
    pointer.x = event.clientX; pointer.y = event.clientY;
    pointer.kind = event.pointerType; pointer.active = event.pointerType !== 'touch' || pointer.down;
    cardDirty = true; magnetDirty = true;
  }, { passive: true });
  window.addEventListener('pointerdown', e => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.kind = e.pointerType;
    pointer.active = true; pointer.down = true; cardDirty = true;
  }, { passive: true });
  const release = event => {
    pointer.down = false;
    if (event.pointerType !== 'mouse') { pointer.active = false; resetCard(); }
  };
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  const clearPointer = () => {
    pointer.active = false; pointer.down = false; resetCard(); resetMagnet(); orbitActive = false;
    portrait?.classList.remove('is-orbit-active');
  };
  window.addEventListener('pointerout', e => { if (!e.relatedTarget) clearPointer(); }, { passive: true });
  window.addEventListener('blur', clearPointer);
  document.addEventListener('pointerover', e => {
    cursor.classList.toggle('is-hovering', !!e.target.closest('a,button,.card,[tabindex="0"]'));
  }, { passive: true });

  const canvas = document.getElementById('ambient');
  const ctx = canvas?.getContext('2d', { alpha: true });
  const colors = ['76,229,239', '168,137,255', '255,112,189', '255,215,106'];
  let width = innerWidth, height = innerHeight, particles = [], trails = [], stars = [];
  let resizeDirty = true, scrollDirty = true, raf = 0, lastTime = 0, elapsed = 0;
  function resize() {
    width = innerWidth; height = innerHeight;
    if (!ctx) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(pointerQuery.matches ? 60 : 28, Math.max(16, Math.round(width * height / 24000)));
    particles = Array.from({ length: count }, () => {
      const vx = (Math.random() - .5) * .22, vy = (Math.random() - .5) * .22;
      return { x: Math.random() * width, y: Math.random() * height, vx, vy, bx: vx, by: vy, r: Math.random() * 1.4 + .6, c: Math.floor(Math.random() * 4) };
    });
    trails = [0, 1].map((_, i) => ({ x: Math.random() * width, y: Math.random() * height * .6, phase: i * 2.7 }));
    // User request: tiny star field, layered behind the particle network.
    const starCount = Math.min(170, Math.max(80, Math.round(width * height / 11000)));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: Math.random() * .9 + .4,
      base: Math.random() * .45 + .25,
      tw: Math.random() * .9 + .4,
      phase: Math.random() * Math.PI * 2
    }));
    if (reduced && ctx) drawStars(0); // static sky for reduced motion (drawn once, no twinkle)
  }
  // Star layer (user request): tiny twinkling stars joined by faint short bonds.
  function drawStars(time) {
    if (!ctx || !stars.length) return;
    ctx.lineWidth = .5;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      for (let j = i + 1; j < stars.length; j++) {
        const q = stars[j], dx = s.x - q.x, dy = s.y - q.y, d2 = dx * dx + dy * dy;
        // Bonds only between close stars, hairline-thick and very faint.
        if (d2 < 9025) {
          ctx.strokeStyle = `rgba(186,214,255,${(1 - Math.sqrt(d2) / 95) * .16})`;
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      const twinkle = reduced ? 1 : (.72 + .28 * Math.sin(time * .001 * s.tw + s.phase));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(214,230,255,${s.base * twinkle})`;
      ctx.fill();
    }
  }
  function draw(dt) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    drawStars(elapsed);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (pointer.active) {
        const dx = p.x - pointer.x, dy = p.y - pointer.y, d = Math.hypot(dx, dy);
        if (d < 180 && d > 1) {
          const force = (1 - d / 180) * .065 * dt;
          // Drag attracts and swirls; a hovering pointer gently repels.
          const radial = pointer.down ? -.65 : 1;
          p.vx += (dx / d * radial - dy / d * .65) * force;
          p.vy += (dy / d * radial + dx / d * .65) * force;
        }
      }
      const friction = Math.pow(.985, dt);
      p.vx = clamp(p.bx + (p.vx - p.bx) * friction, -1.6, 1.6);
      p.vy = clamp(p.by + (p.vy - p.by) * friction, -1.6, 1.6);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;
      if (p.y < -10) p.y = height + 10;
      if (p.y > height + 10) p.y = -10;
      const color = colors[p.c];
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${color},.65)`; ctx.fill();
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
        if (d2 < 21025) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
          ctx.lineWidth = .65; ctx.strokeStyle = `rgba(${color},${(1 - Math.sqrt(d2) / 145) * .2})`; ctx.stroke();
        }
      }
    }
    trails.forEach(trail => {
      const phase = (elapsed * .00015 + trail.phase) % 1;
      const alpha = Math.sin(phase * Math.PI) * .4;
      const x = (trail.x + phase * width * .75) % (width + 150);
      const y = (trail.y + phase * height * .3) % height;
      const gradient = ctx.createLinearGradient(x - 85, y - 24, x, y);
      gradient.addColorStop(0, 'rgba(76,229,239,0)'); gradient.addColorStop(1, `rgba(180,235,255,${alpha})`);
      ctx.beginPath(); ctx.moveTo(x - 85, y - 24); ctx.lineTo(x, y); ctx.strokeStyle = gradient; ctx.lineWidth = 1; ctx.stroke();
    });
  }
  function updateScroll() {
    const distance = document.documentElement.scrollHeight - innerHeight;
    const progress = distance > 0 ? clamp(scrollY / distance, 0, 1) : 0;
    root.style.setProperty('--page-progress', progress.toFixed(5));
    const show = scrollY > 360;
    top.classList.toggle('is-shown', show);
    top.tabIndex = show ? 0 : -1;
    if (activeCard) { cardRect = activeCard.getBoundingClientRect(); cardDirty = true; }
    // The tiny scroll drift affects only the atmospheric parent, never the photo.
    field.style.setProperty('--scroll-drift', `${reduced ? 0 : -progress * 22}px`);
  }
  function frame(time) {
    raf = 0;
    if (document.hidden) return;
    const dt = clamp((time - (lastTime || time - 16.67)) / 16.67, .25, 2);
    lastTime = time;
    if (resizeDirty) { resize(); resizeDirty = false; scrollDirty = true; }
    if (scrollDirty) { updateScroll(); scrollDirty = false; }
    if (!reduced) {
      elapsed += dt * 16.67;
      draw(dt);
      const ease = 1 - Math.pow(.82, dt);
      smooth.x += (pointer.x - smooth.x) * ease; smooth.y += (pointer.y - smooth.y) * ease;
      const show = pointer.active && pointer.kind !== 'touch' && pointerQuery.matches;
      cursor.classList.toggle('is-shown', show); dot.classList.toggle('is-shown', show);
      const size = cursor.classList.contains('is-hovering') ? 52 : 30;
      if (show) {
        cursor.style.transform = `translate3d(${smooth.x - size / 2}px,${smooth.y - size / 2}px,0)`;
        dot.style.transform = `translate3d(${pointer.x - 2}px,${pointer.y - 2}px,0)`;
      }
      if (aura) {
        aura.style.transform = `translate3d(${smooth.x}px,${smooth.y}px,0) translate(-50%,-50%)`;
        aura.style.opacity = pointer.active ? '1' : '0';
      }
      const targetX = pointer.active && pointerQuery.matches ? (pointer.x / width - .5) * 18 : 0;
      const targetY = pointer.active && pointerQuery.matches ? (pointer.y / height - .5) * 14 : 0;
      if (Math.abs(targetX - smooth.depthX) + Math.abs(targetY - smooth.depthY) > .02) {
        smooth.depthX += (targetX - smooth.depthX) * ease;
        smooth.depthY += (targetY - smooth.depthY) * ease;
        // Scope frequently changing properties to the two layers that use them.
        [field, heroCopy].filter(Boolean).forEach(el => {
          el.style.setProperty('--depth-x', `${smooth.depthX.toFixed(2)}px`);
          el.style.setProperty('--depth-y', `${smooth.depthY.toFixed(2)}px`);
        });
      }
      if (activeCard && cardRect && cardDirty) {
        const x = clamp((pointer.x - cardRect.left) / cardRect.width, 0, 1);
        const y = clamp((pointer.y - cardRect.top) / cardRect.height, 0, 1);
        const strength = pointer.kind === 'touch' ? 3 : 7;
        activeCard.style.setProperty('--glow-x', `${x * 100}%`); activeCard.style.setProperty('--glow-y', `${y * 100}%`);
        activeCard.style.setProperty('--rx', `${(.5 - y) * strength}deg`); activeCard.style.setProperty('--ry', `${(x - .5) * strength}deg`);
        cardDirty = false;
      }
      if (magnet && magnetRect && magnetDirty) {
        magnet.style.setProperty('--magnet-x', `${clamp((pointer.x - magnetRect.left - magnetRect.width / 2) * .12, -7, 7)}px`);
        magnet.style.setProperty('--magnet-y', `${clamp((pointer.y - magnetRect.top - magnetRect.height / 2) * .16, -5, 5)}px`);
        magnetDirty = false;
      }
      if (portraitVisible && orbitAnimations.length) {
        const target = orbitActive ? 2.7 : 1;
        if (Math.abs(target - orbitRate) > .005) {
          orbitRate += (target - orbitRate) * ease * .4;
          orbitAnimations.forEach(a => { if (a.updatePlaybackRate) a.updatePlaybackRate(orbitRate); else a.playbackRate = orbitRate; });
        }
      }
      const roleIndex = Math.floor(elapsed / 3200) % Math.max(roles.length, 1);
      if (roleIndex !== currentRole) {
        roles.forEach((span, i) => span.classList.toggle('is-role-active', i === roleIndex)); currentRole = roleIndex;
      }
      raf = requestAnimationFrame(frame);
    }
  }
  function schedule() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
  window.addEventListener('scroll', () => {
    scrollDirty = true;
    // A touch scroll must not leave a hovered/tilted card behind.
    if (pointer.kind === 'touch') { resetCard(); pointer.active = false; orbitActive = false; portrait?.classList.remove('is-orbit-active'); }
    resetMagnet(); schedule();
  }, { passive: true });
  window.addEventListener('resize', () => { resizeDirty = true; schedule(); }, { passive: true });
  // Fonts can change document height after the initial progress measurement.
  document.fonts?.ready.then(() => { scrollDirty = true; schedule(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { scrollDirty = true; schedule(); }).observe(document.body);
  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('motion-paused', document.hidden);
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; clearPointer(); }
    else { lastTime = 0; scrollDirty = true; schedule(); }
  });
  function preferenceChanged() {
    reduced = motionQuery.matches;
    clearPointer();
    cursor.classList.remove('is-shown'); dot.classList.remove('is-shown');
    if (!reduced && portrait) {
      orbitAnimations = portrait.getAnimations ? portrait.getAnimations({ subtree: true }).filter(a => a.animationName === 'kinetic-orbit') : [];
      orbitRate = 1;
    }
    if (reduced) {
      ctx?.clearRect(0, 0, width, height);
      drawStars(0); // static star sky, no animation
      document.querySelectorAll('.js-reveal').forEach(el => el.classList.add('is-visible'));
    }
    lastTime = 0; scrollDirty = true; schedule();
  }
  motionQuery.addEventListener('change', preferenceChanged);
  pointerQuery.addEventListener('change', clearPointer);
  schedule();
})();
