/* Portfolio loading screen controller (user-supplied design, integrated 1:1).
   Original standalone script logic preserved; integration adaptations are marked
   with "INTEGRATION:" comments:
     1. The loader overlays the real portfolio, so it locks body scroll while open.
     2. "Launch Portfolio" dismisses the overlay (and opens the original preview
        modal); the modal gains an "Explore Portfolio" button and its "Return to
        3D Loader" button re-shows the loader.
     3. The render loop stops while the overlay is hidden (no hidden CPU work).
     4. prefers-reduced-motion keeps the progress bar functional but skips the
        decorative canvas particles and 3D tilt.
   Not loaded anywhere else; edits here cannot affect portfolio modules. */
(function () {
  'use strict';
  // INTEGRATION: wrapper element controls overlay visibility and page scroll lock.
  const wrapper = document.getElementById('portfolio-loader');
  const canvas = document.getElementById('scene-canvas');
  const ctx = canvas.getContext('2d');

  const fillEl = document.getElementById('progress-fill');
  const percentEl = document.getElementById('percent-counter');
  const statusEl = document.getElementById('stream-status');
  const holoTilt = document.getElementById('holo-tilt');

  const btnReplay = document.getElementById('btn-replay');
  const btnPause92 = document.getElementById('btn-pause-92');
  const btnEnter = document.getElementById('btn-enter');
  const modal = document.getElementById('portfolio-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnExplore = document.getElementById('btn-enter-portfolio');

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // QA affordance only: "?loaderSpeed=10" in the URL multiplies the fill speed for
  // automated tests / demos. Default is 1 = the original, unchanged loading pace.
  const speedBoost = Math.max(1, Number(new URLSearchParams(location.search).get('loaderSpeed')) || 1);

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Loading State
  let progress = 0;
  let holdAt92 = false;
  let lastTime = performance.now();
  // INTEGRATION (user request): auto-launch fires once per completed run.
  let autoLaunched = false;

  // Mouse / Touch 3D Parallax State
  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;

  // INTEGRATION: render-loop lifecycle so the canvas stops while dismissed.
  let rafId = 0;
  let running = false;

  // Expanded Library of Quadratic Formulas, Algebra, Logarithms, Large Multi-Style Brackets & Top Coding Logic
  const formulaLibrary = [
    // Quadratic & Algebraic Equations with Oversized Brackets
    { text: 'x = [ -b ± √( b² - 4ac ) ] / ( 2a )', type: 'math', bracketStyle: 'square', color: '#fbbf24' },
    { text: 'a·x² + b·x + c = 0  ⇒  Δ = [ b² − 4ac ]', type: 'math', bracketStyle: 'square', color: '#fde047' },
    { text: 'f(x) = { [ (x + y)² - (x - y)² ] / 4xy } = 1', type: 'math', bracketStyle: 'curly', color: '#60a5fa' },
    { text: '( a + b )³ = [ a³ + 3a²b + 3ab² + b³ ]', type: 'math', bracketStyle: 'square', color: '#34d399' },
    { text: '∑_{i=1}^{n} [ (x_i - μ)² / N ] = σ²', type: 'math', bracketStyle: 'square', color: '#34d399' },
    { text: '∫_{0}^{∞} ( e^(-x²) · dx ) = √π / 2', type: 'math', bracketStyle: 'paren', color: '#fbbf24' },
    // Logarithmic Formulas & Identities
    { text: 'log_b( x · y ) = [ log_b(x) + log_b(y) ]', type: 'log', bracketStyle: 'square', color: '#38bdf8' },
    { text: 'ln( x^k ) = k · [ ln(x) ]  |  log₁₀(10ⁿ) = n', type: 'log', bracketStyle: 'square', color: '#34d399' },
    { text: 'log_a(x) = { ln(x) / ln(a) }', type: 'log', bracketStyle: 'curly', color: '#fbbf24' },
    { text: 'log_b( x / y ) = [ log_b(x) − log_b(y) ]', type: 'log', bracketStyle: 'square', color: '#60a5fa' },
    { text: 'e^( i·π ) + 1 = 0  ⇔  ln(-1) = [ i·π ]', type: 'log', bracketStyle: 'square', color: '#c084fc' },
    // Matrix & Nested Multi-Bracket Expressions
    { text: 'det(A) = [ a(ei − fh) − b(di − fg) + c(dh − eg) ]', type: 'bracket', bracketStyle: 'square', color: '#93c5fd' },
    { text: 'lim_{n→∞} { [ 1 + ( 1 / n ) ]^n } = e ≈ 2.71828', type: 'bracket', bracketStyle: 'curly', color: '#fbbf24' },
    { text: 'Δ = { [ (α + β)² - 4αβ ]^(1/2) }', type: 'bracket', bracketStyle: 'curly', color: '#6ee7b7' },
    { text: '‖v‖₂ = [ ∑_{k=1}^{n} |v_k|² ]^(1/2)', type: 'bracket', bracketStyle: 'square', color: '#38bdf8' },
    // Top Coding Algorithms & PHP / JS / Python / SQL / Excel Logic
    { text: '<?php $data = array_filter($rows, fn($r) => $r["valid"] === true); ?>', type: 'code', bracketStyle: 'curly', color: '#818cf8' },
    { text: 'SELECT id, SUM(revenue) FROM records GROUP BY year HAVING COUNT(*) > 10;', type: 'code', bracketStyle: 'paren', color: '#38bdf8' },
    { text: '=IFERROR(INDEX($B$2:$D$500, MATCH(A2, $A$2:$A$500, 0), 3), 0)', type: 'excel', bracketStyle: 'paren', color: '#10b981' },
    { text: 'function binarySearch(arr, x) { while (l <= r) { mid = (l + r) >> 1; } }', type: 'code', bracketStyle: 'curly', color: '#fde047' },
    { text: 'O(n log n) => MergeSort( [ left ... mid ], [ mid+1 ... right ] )', type: 'code', bracketStyle: 'square', color: '#fbbf24' },
    { text: 'py_matrix = [ [ row[i] for row in grid ] for i in range(cols) ]', type: 'code', bracketStyle: 'square', color: '#38bdf8' },
    { text: 'dp[i][w] = max( dp[i-1][w], val[i] + dp[i-1][w - wt[i]] )', type: 'code', bracketStyle: 'square', color: '#f472b6' },
    { text: '∀x ∈ Dataset: [ Validate(x) ∧ Normalize(x) ] ⇒ CleanOutput', type: 'math', bracketStyle: 'square', color: '#34d399' }
  ];

  // 3D Floating Objects Pool
  let floatingNodes = [];
  let lightParticles = [];
  let wireframeCubes = [];

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Initialize 3D Floating Formulas, Brackets, Excel Charts & Light Particles
  function init3DObjects() {
    floatingNodes = [];
    lightParticles = [];
    wireframeCubes = [];

    const nodeCount = Math.min(40, Math.max(24, Math.floor((width * height) / 36000)));

    for (let i = 0; i < nodeCount; i++) {
      const item = formulaLibrary[i % formulaLibrary.length];
      floatingNodes.push(createFloatingNode(item, true));
    }

    // Converging Light Particles dissolving into center
    for (let i = 0; i < 95; i++) {
      lightParticles.push(createParticle(true));
    }

    // 3D Wireframe Geometric Objects (Data Cubes / Excel Charts)
    for (let i = 0; i < 8; i++) {
      wireframeCubes.push({
        x: (Math.random() - 0.5) * width * 1.15,
        y: (Math.random() - 0.5) * height * 1.15,
        z: 180 + Math.random() * 680,
        size: 20 + Math.random() * 22,
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        speedZ: 0.6 + Math.random() * 0.9,
        color: i % 3 === 0 ? '#10b981' : (i % 3 === 1 ? '#3b82f6' : '#fbbf24'),
        shape: i % 2 === 0 ? 'cube' : 'chart'
      });
    }
  }

  function createFloatingNode(item, randomZ = false) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 155 + Math.random() * Math.max(width, height) * 0.52;
    return {
      text: item.text,
      type: item.type,
      bracketStyle: item.bracketStyle,
      color: item.color,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: randomZ ? (100 + Math.random() * 850) : 950,
      speedZ: 0.85 + Math.random() * 1.1,
      driftAngle: angle,
      rotation: (Math.random() - 0.5) * 0.16,
      hasGiantBrackets: true
    };
  }

  function createParticle(randomProgress = false) {
    const angle = Math.random() * Math.PI * 2;
    const maxDist = Math.max(width, height) * 0.65;
    const dist = randomProgress ? Math.random() * maxDist : maxDist;
    const palette = ['#10b981', '#3b82f6', '#06b6d4', '#fbbf24'];
    return {
      angle,
      dist,
      maxDist,
      speed: 0.7 + Math.random() * 1.6,
      size: 1.4 + Math.random() * 2.4,
      color: palette[Math.floor(Math.random() * palette.length)]
    };
  }

  /* Compatibility: ctx.roundRect is a recent canvas API (Chrome 99+/Safari 16+).
     On older browsers it is undefined and threw inside the render loop, which used
     to freeze the loading progress and leave the overlay covering the whole page.
     This helper falls back to a manual rounded path so drawing can never break. */
  function safeRoundRect(c, x, y, w, h, r) {
    if (typeof c.roundRect === 'function') { c.roundRect(x, y, w, h, r); return; }
    const radius = Math.min(r, w / 2, h / 2);
    c.moveTo(x + radius, y);
    c.arcTo(x + w, y, x + w, y + h, radius);
    c.arcTo(x + w, y + h, x, y + h, radius);
    c.arcTo(x, y + h, x, y, radius);
    c.arcTo(x, y, x + w, y, radius);
    c.closePath();
  }

  // Draw Giant Oversized Multi-Style Mathematical Brackets ([ ], { }, ( )) around Equations
  function drawGiantBrackets(ctx, textWidth, textHeight, color, style = 'square') {
    const bh = textHeight * 1.85;
    const halfH = bh / 2;
    const bw = 11;
    const pad = 15;
    const leftX = -textWidth / 2 - pad;
    const rightX = textWidth / 2 + pad;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();

    if (style === 'curly') {
      // Left Giant Curly Brace {
      ctx.moveTo(leftX + bw, -halfH);
      ctx.quadraticCurveTo(leftX, -halfH, leftX, -halfH * 0.35);
      ctx.quadraticCurveTo(leftX, 0, leftX - 7, 0);
      ctx.quadraticCurveTo(leftX, 0, leftX, halfH * 0.35);
      ctx.quadraticCurveTo(leftX, halfH, leftX + bw, halfH);

      // Right Giant Curly Brace }
      ctx.moveTo(rightX - bw, -halfH);
      ctx.quadraticCurveTo(rightX, -halfH, rightX, -halfH * 0.35);
      ctx.quadraticCurveTo(rightX, 0, rightX + 7, 0);
      ctx.quadraticCurveTo(rightX, 0, rightX, halfH * 0.35);
      ctx.quadraticCurveTo(rightX, halfH, rightX - bw, halfH);
    } else if (style === 'paren') {
      // Left Giant Parenthesis (
      ctx.moveTo(leftX + bw, -halfH);
      ctx.quadraticCurveTo(leftX - 9, 0, leftX + bw, halfH);

      // Right Giant Parenthesis )
      ctx.moveTo(rightX - bw, -halfH);
      ctx.quadraticCurveTo(rightX + 9, 0, rightX - bw, halfH);
    } else {
      // Left Giant Square Bracket [
      ctx.moveTo(leftX + bw, -halfH);
      ctx.lineTo(leftX, -halfH);
      ctx.lineTo(leftX, halfH);
      ctx.lineTo(leftX + bw, halfH);

      // Right Giant Square Bracket ]
      ctx.moveTo(rightX - bw, -halfH);
      ctx.lineTo(rightX, -halfH);
      ctx.lineTo(rightX, halfH);
      ctx.lineTo(rightX - bw, halfH);
    }

    ctx.stroke();
    ctx.restore();
  }

  // Draw Mini 3D Excel Bar Chart Object
  function drawMiniChartObject(ctx, size, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.5;
    const s = size;
    ctx.strokeRect(-s, -s * 0.75, s * 2, s * 1.5);
    const bars = [0.35, 0.6, 0.48, 0.9];
    bars.forEach((val, idx) => {
      const bx = -s * 0.72 + idx * (s * 0.4);
      const bh = s * 1.1 * val;
      ctx.globalAlpha = 0.58;
      ctx.fillRect(bx, s * 0.55 - bh, s * 0.24, bh);
    });
    ctx.restore();
  }

  // Draw Rotating 3D Wireframe Cube Object
  function drawWireframeCube(ctx, size, rx, ry, rz, color) {
    const vertices = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1],  [1, -1, 1],  [1, 1, 1],  [-1, 1, 1]
    ];
    const edges = [
      [0,1],[1,2],[2,3],[3,0],
      [4,5],[5,6],[6,7],[7,4],
      [0,4],[1,5],[2,6],[3,7]
    ];

    const projected = vertices.map(([x, y, z]) => {
      let y1 = y * Math.cos(rx) - z * Math.sin(rx);
      let z1 = y * Math.sin(rx) + z * Math.cos(rx);
      let x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
      let z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
      let x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
      let y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
      const scale = size / (3.2 - z2 * 0.45);
      return [x3 * scale, y3 * scale];
    });

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    edges.forEach(([a, b]) => {
      ctx.moveTo(projected[a][0], projected[a][1]);
      ctx.lineTo(projected[b][0], projected[b][1]);
    });
    ctx.stroke();
    ctx.restore();
  }

  // Render Loop for 3D Canvas — decorative drawing only.
  // INTEGRATION (robustness): progress is driven by its own interval timer below,
  // so a failure anywhere in the drawing code can no longer freeze the loading
  // bar or leave the overlay stuck over the portfolio.
  function renderScene(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (!reducedMotion) {
      try {
        drawScene();
      } catch (_) {
        /* Decorative layer failed (old browser API, GPU hiccup) — ignore:
           the progress bar and buttons keep working regardless. */
      }
    } else {
      // INTEGRATION: reduced motion — clear once; only the progress bar runs.
      ctx.clearRect(0, 0, width, height);
    }

    // Smooth 3D Tilt Interpolation
    if (!reducedMotion) {
      currentTiltX += (targetTiltX - currentTiltX) * 0.08;
      currentTiltY += (targetTiltY - currentTiltY) * 0.08;
      holoTilt.style.transform = `rotateX(${currentTiltX}deg) rotateY(${currentTiltY}deg)`;
    }

    if (running) rafId = requestAnimationFrame(renderScene);
  }

  function drawScene() {
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2 + currentTiltY * 18;
      const cy = height / 2 + currentTiltX * 18;
      const focalLength = 420;

      // 1. Draw Converging Light Particle Streams (Dissolving toward center)
      for (let i = 0; i < lightParticles.length; i++) {
        const p = lightParticles[i];
        p.dist -= p.speed * (1 + (p.maxDist - p.dist) * 0.004);
        p.angle += 0.0025;

        if (p.dist < 45) {
          lightParticles[i] = createParticle(false);
          continue;
        }

        const px = cx + Math.cos(p.angle) * p.dist;
        const py = cy + Math.sin(p.angle) * p.dist;
        const alpha = Math.min(0.85, (p.dist / p.maxDist) * 1.2) * Math.min(1, (p.dist - 45) / 80);

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(
          cx + Math.cos(p.angle) * (p.dist + 14),
          cy + Math.sin(p.angle) * (p.dist + 14)
        );
        ctx.stroke();
        ctx.restore();
      }

      // 2. Draw 3D Floating Wireframe Cubes & Excel Chart Objects
      for (let i = 0; i < wireframeCubes.length; i++) {
        const obj = wireframeCubes[i];
        obj.z -= obj.speedZ;
        obj.rotX += 0.012;
        obj.rotY += 0.015;
        obj.rotZ += 0.008;

        if (obj.z < 60) {
          obj.z = 850;
          obj.x = (Math.random() - 0.5) * width * 1.15;
          obj.y = (Math.random() - 0.5) * height * 1.15;
        }

        const scale = focalLength / obj.z;
        const sx = cx + obj.x * scale;
        const sy = cy + obj.y * scale;
        const alpha = Math.min(0.6, (850 - obj.z) / 350) * Math.min(1, (obj.z - 60) / 140);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(scale, scale);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.shadowBlur = 14;
        ctx.shadowColor = obj.color;

        if (obj.shape === 'cube') {
          drawWireframeCube(ctx, obj.size, obj.rotX, obj.rotY, obj.rotZ, obj.color);
        } else {
          drawMiniChartObject(ctx, obj.size, obj.color);
        }
        ctx.restore();
      }

      // 3. Draw Floating Math Formulas, Quadratics, Logarithms, Giant Multi-Brackets & Top Code Logic
      for (let i = 0; i < floatingNodes.length; i++) {
        const node = floatingNodes[i];
        node.z -= node.speedZ;
        node.x *= 0.9988;
        node.y *= 0.9988;

        if (node.z < 55) {
          const item = formulaLibrary[Math.floor(Math.random() * formulaLibrary.length)];
          floatingNodes[i] = createFloatingNode(item, false);
          continue;
        }

        const scale = focalLength / node.z;
        const sx = cx + node.x * scale;
        const sy = cy + node.y * scale;

        const fadeIn = Math.min(1, (950 - node.z) / 240);
        const dissolveOut = Math.min(1, (node.z - 55) / 140);
        const alpha = Math.max(0, fadeIn * dissolveOut * 0.92);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(scale, scale);
        ctx.rotate(node.rotation);
        ctx.globalAlpha = alpha;

        const fontSize = 15;
        ctx.font = `600 ${fontSize}px "Fira Code", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const metrics = ctx.measureText(node.text);
        const tw = metrics.width;
        const th = fontSize * 1.38;

        // Physical 3D Glass Tile Backing with Highlight Edge
        ctx.fillStyle = 'rgba(5, 10, 24, 0.72)';
        ctx.beginPath();
        safeRoundRect(ctx, -tw / 2 - 20, -th / 2 - 8, tw + 40, th + 16, 8);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (node.hasGiantBrackets) {
          drawGiantBrackets(ctx, tw, th, node.color, node.bracketStyle);
        }

        ctx.fillStyle = node.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = node.color;
        ctx.fillText(node.text, 0, 0);
        ctx.restore();
      }
  }

  // INTEGRATION (robustness): the progress driver runs on an interval, fully
  // independent of the decorative canvas loop, and a stuck timer force-completes
  // the run if progress ever stalls (unless the user intentionally holds at 92%).
  let progressTime = performance.now();
  let progressTimerId = 0;
  let lastSeenProgress = 0;
  let stuckSeconds = 0;

  function progressTick() {
    try {
      const now = performance.now();
      const dt = Math.min((now - progressTime) / 1000, 0.2);
      progressTime = now;
      updateProgress(dt);
      // Stuck failsafe: if the percentage has not moved for 20s while the run is
      // meant to be advancing, jump straight to completion so the portfolio can
      // never stay trapped behind the loading screen.
      if (progress < 100 && !holdAt92) {
        if (progress === lastSeenProgress) {
          stuckSeconds += dt;
          if (stuckSeconds >= 20) { progress = 100; stuckSeconds = 0; updateProgress(0.016); }
        } else { stuckSeconds = 0; lastSeenProgress = progress; }
      }
    } catch (_) {
      /* Progress bookkeeping itself failed — force the completion state once. */
      try { progress = 100; btnEnter.classList.add('visible'); if (!autoLaunched) { autoLaunched = true; btnEnter.click(); } } catch (_) {}
    }
  }

  function updateProgress(dt) {
    const maxTarget = holdAt92 ? 92 : 100;

    if (progress < maxTarget) {
      const speed = progress < 35 ? 14 : (progress < 75 ? 12 : 9);
      progress = Math.min(maxTarget, progress + speed * dt * speedBoost);
    }

    const displayPct = Math.floor(progress);
    fillEl.style.width = `${progress}%`;
    percentEl.textContent = `${displayPct}%`;

    if (displayPct < 36) {
      statusEl.innerHTML = `<span>[XLSX &rarr; SQL] Structuring Excel Grids &amp; Formulas...</span>`;
    } else if (displayPct < 74) {
      statusEl.innerHTML = `<span>{PHP / JS / PY} Compiling Logic &amp; Wireframes...</span>`;
    } else if (displayPct < 100) {
      statusEl.innerHTML = `<span>[GIT &rarr; LIVE] Syncing Repositories &amp; Case Studies...</span>`;
    } else {
      statusEl.innerHTML = `<span style="color:#fde047;">&#10003; PROFILE VERIFIED &amp; PORTFOLIO READY</span>`;
      btnEnter.classList.add('visible');
      // INTEGRATION (user request): the moment the run reaches 100 %, launch the
      // portfolio automatically by reusing the exact "Launch Portfolio" action
      // (dismiss overlay + open the preview modal). Once per completed run only,
      // so returning to the loader afterwards never auto-dismisses it again.
      if (!autoLaunched) {
        autoLaunched = true;
        btnEnter.click();
      }
    }
  }

  // INTEGRATION: overlay show/hide with scroll lock and render-loop lifecycle.
  function showLoader() {
    wrapper.classList.remove('is-dismissed');
    document.body.classList.add('loader-open');
    startLoop();
  }

  function hideLoader() {
    wrapper.classList.add('is-dismissed');
    document.body.classList.remove('loader-open');
    stopLoop();
  }

  function startLoop() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    progressTime = lastTime;
    if (!progressTimerId) progressTimerId = setInterval(progressTick, 50);
    rafId = requestAnimationFrame(renderScene);
  }

  function stopLoop() {
    running = false;
    cancelAnimationFrame(rafId);
    if (progressTimerId) { clearInterval(progressTimerId); progressTimerId = 0; }
  }

  // Interactive Controls
  btnReplay.addEventListener('click', () => {
    progress = 0;
    holdAt92 = false;
    autoLaunched = false;
    btnPause92.innerHTML = '&#9208; Hold at 92% Preview';
    btnEnter.classList.remove('visible');
  });

  btnPause92.addEventListener('click', () => {
    holdAt92 = !holdAt92;
    if (holdAt92) {
      progress = 92;
      btnPause92.innerHTML = '&#9654; Resume to 100%';
      btnEnter.classList.remove('visible');
    } else {
      btnPause92.innerHTML = '&#9208; Hold at 92% Preview';
    }
  });

  // INTEGRATION: launching reveals the real portfolio behind the overlay,
  // then opens the original preview modal on top of it.
  btnEnter.addEventListener('click', () => {
    hideLoader();
    modal.classList.add('open');
  });

  // Original modal control: go back to the loader instead of entering the site.
  btnCloseModal.addEventListener('click', () => {
    modal.classList.remove('open');
    showLoader();
  });

  // INTEGRATION: additional modal control — leave the loader and browse the site.
  btnExplore.addEventListener('click', () => {
    modal.classList.remove('open');
  });

  // 3D Tilt Tracking (Mouse & Touch)
  function handlePointerMove(clientX, clientY) {
    const nx = (clientX / width) - 0.5;
    const ny = (clientY / height) - 0.5;
    targetTiltY = nx * 11;
    targetTiltX = -ny * 11;
  }

  window.addEventListener('mousemove', (e) => {
    handlePointerMove(e.clientX, e.clientY);
  });

  window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    targetTiltX = 0;
    targetTiltY = 0;
  });

  window.addEventListener('resize', () => {
    resizeCanvas();
  });

  // Boot
  resizeCanvas();
  init3DObjects();
  showLoader();

  // INTEGRATION (robustness): last-resort boot failsafe. If the loader is still
  // covering the page after 30s without having completed (and the user is not
  // intentionally holding at 92%), force completion so the portfolio always
  // becomes reachable.
  setTimeout(() => {
    if (!autoLaunched && !holdAt92 && progress < 100 && document.body.classList.contains('loader-open')) {
      progress = 100;
      progressTick();
    }
  }, 30000);
})();
