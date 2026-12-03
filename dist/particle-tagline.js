function mountParticleTagline(tagline) {
  if (!tagline || !window.ResizeObserver || !window.IntersectionObserver) return;

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const warm = Boolean(tagline.closest('#contact'));
  const canvas = document.createElement('canvas');
  let layer = window.createGlyphPainter?.(canvas);
  const mask = document.createElement('canvas');
  const ink = mask.getContext('2d', { willReadFrequently: true });
  if (!layer || !ink) return;
  canvas.setAttribute('aria-hidden', 'true');
  tagline.append(canvas);

  let particles = [];
  let visible = false;
  let frame = 0;
  let started = 0;
  let lastPaint = 0;
  const paintInterval = 1000 / 30;
  const padding = 96;
  const pointer = { x: 0, y: 0, releaseAt: 0 };
  let burst = 0;
  let spread = 0;
  let dpr = 1;
  let contextAvailable = true;

  function rebuild() {
    const bounds = tagline.getBoundingClientRect();
    const width = Math.ceil(bounds.width);
    const height = Math.ceil(bounds.height);
    particles = [];
    if (!width || !height) return;
    spread = Math.min(116, Math.max(73, width * .24));
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    dpr = ratio;
    canvas.width = Math.ceil((width + padding * 2) * ratio);
    canvas.height = Math.ceil((height + padding * 2) * ratio);
    mask.width = width;
    mask.height = height;

    ink.textAlign = 'center';
    tagline.querySelectorAll('span').forEach((line) => {
      const style = getComputedStyle(line);
      ink.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ink.letterSpacing = style.letterSpacing;
      const box = line.getBoundingClientRect();
      const metrics = ink.measureText(line.textContent);
      const baseline = box.top - bounds.top + box.height / 2 +
        (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
      ink.fillText(line.textContent, width / 2, baseline);
    });

    const pixels = ink.getImageData(0, 0, width, height).data;
    const spacing = width < 480 ? 1.6 : 2.1;
    for (let y = 0; y < height; y += spacing) {
      for (let x = 0; x < width; x += spacing) {
        if (pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] < 145) continue;
        const seed = Math.imul(Math.floor(x * 10) + 1, 73856093) ^
          Math.imul(Math.floor(y * 10) + 1, 19349663);
        const phase = (seed >>> 0) / 4294967296 * Math.PI * 2;
        const reach = .48 + ((seed >>> 10) & 255) / 490;
        particles.push({
          x, y, phase,
          scatterX: Math.cos(phase) * reach,
          scatterY: Math.sin(phase) * reach
        });
      }
    }
    sync();
  }

  function paint(now) {
    const dispersing = now < pointer.releaseAt;
    const target = dispersing ? 1 : 0;
    // Keep the response consistent when the browser skips frames on a phone.
    const elapsed = Math.min(now - lastPaint, 75);
    const responseTime = dispersing ? 62 : 113;
    burst += (target - burst) * (1 - Math.exp(-elapsed / responseTime));
    if (!dispersing && burst < .005) burst = 0;
    tagline.classList.toggle('is-scattered', burst > .055);
    const time = (now - started) / 1000;
    const scatter = 1 - Math.min(time / 1.15, 1);
    const light = document.documentElement.classList.contains('light');
    layer.begin(dpr, padding);

    for (const dot of particles) {
      const wave = .55 + .44 * Math.sin(dot.phase + time * 2.4);
      const drift = scatter * scatter * 9 + .6;
      const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y) || 1;
      const bias = Math.min(.16, 12 / distance);
      const x = dot.x + burst * (dot.scatterX * spread + (dot.x - pointer.x) * bias)
        + Math.sin(dot.phase + time) * drift;
      const y = dot.y + burst * (dot.scatterY * spread * .88 + (dot.y - pointer.y) * bias)
        + Math.cos(dot.phase + time) * drift;
      layer.point(x, y, 1.4 + wave * 1.1, .48 + wave * .52);
      if (!light && wave > .88) {
        layer.point(x - 1, y - 1, 4.25, .26);
      }
    }
    layer.draw(light, warm);
  }

  function tick(now) {
    if (now - lastPaint >= paintInterval) {
      paint(now);
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    const enabled = contextAvailable && visible && !document.hidden && !preference.matches && particles.length > 0;
    tagline.classList.toggle('is-dotted', enabled);
    canvas.hidden = !enabled;
    if (!enabled) {
      pointer.releaseAt = 0;
      burst = 0;
      tagline.classList.remove('is-scattered');
    }
    if (enabled) {
      started = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function scatterAtPointer(event) {
    if (!event.isPrimary || !tagline.classList.contains('is-dotted')) return;
    const box = tagline.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.releaseAt = performance.now() + (event.pointerType === 'touch' ? 285 : 245);
  }

  tagline.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'touch') scatterAtPointer(event);
  }, { passive: true });
  tagline.addEventListener('pointerdown', scatterAtPointer, { passive: true });
  tagline.addEventListener('pointercancel', (event) => {
    if (event.isPrimary) pointer.releaseAt = 0;
  }, { passive: true });

  new ResizeObserver(rebuild).observe(tagline);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(tagline);
  document.fonts?.ready.then(rebuild);
  preference.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextAvailable = false;
    sync();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    layer = window.createGlyphPainter?.(canvas);
    contextAvailable = Boolean(layer);
    if (contextAvailable) rebuild();
  });
}

document.querySelectorAll('.particle-tagline').forEach(mountParticleTagline);
