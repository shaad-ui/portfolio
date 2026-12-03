(() => {
  if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const palettes = {
    hero: [149, 179, 255],
    experience: [162, 218, 255],
    branches: [207, 255, 83],
    orbit: [123, 232, 255],
    network: [94, 255, 224]
  };
  const hubs = [[-.32, -.10], [.17, -.27], [.37, .11], [-.04, .33]];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]];
  const tau = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;

  function createPoints(count, noise) {
    let seed = 47;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    return Array.from({ length: count }, (_, index) => {
      const angle = random() * tau;
      const spread = (random() + random() + random() - 1.5) * 2;
      const step = random();
      const turn = index % 23 * tau / 23;
      const branchAngle = turn + .72 * step + spread * .13;
      const radius = mix(.15, .51, step);
      const ring = .24 + spread * (index % 4 ? .024 : .075);
      const [from, to] = edges[index % edges.length];
      const a = hubs[from];
      const b = hubs[to];
      const hub = hubs[index % hubs.length];
      const cloud = Math.abs(spread) * (index % 4 ? .093 : .32) + .005;
      const heroRadius = .29 + spread * (index % 4 ? .031 : .11);
      const heroX = Math.cos(angle) * heroRadius;
      const heroY = Math.sin(angle) * heroRadius * .67 + Math.sin(angle * 3) * .047;
      return {
        angle,
        phase: random() * tau,
        size: (random() > .90 ? 1.65 : .94) * noise,
        shade: index % 5,
        hero: [
          heroX * .88 + heroY * .47,
          heroY * .88 - heroX * .47
        ],
        experience: [
          Math.cos(angle) * (.31 + spread * .045),
          Math.sin(angle * 2) * .16 + spread * .045
        ],
        branches: index % 3
          ? [Math.cos(branchAngle) * radius * .94, Math.sin(branchAngle) * radius]
          : [Math.cos(angle) * ring, Math.sin(angle) * ring],
        orbit: index % 5
          ? [Math.cos(angle) * ring, Math.sin(angle) * ring * .86]
          : [Math.cos(angle) * (.29 + step * .24), Math.sin(angle) * (.29 + step * .24) * .83],
        network: index % 3
          ? [hub[0] + Math.cos(angle) * cloud, hub[1] + Math.sin(angle) * cloud]
          : [mix(a[0], b[0], step) + spread * .018, mix(a[1], b[1], step) + spread * .022]
      };
    });
  }

  function mount(section, previous) {
    const name = section.dataset.particleScene;
    const isHero = name === 'hero';
    const background = section.dataset.particlePlacement === 'background';
    const heading = background ? section : section.querySelector('.section-heading');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context || !heading) return;
    const stage = document.createElement('div');
    stage.className = 'particle-stage';
    stage.setAttribute('aria-hidden', 'true');
    const clip = name === 'orbit' || name === 'network' ? document.createElement('video') : null;
    if (clip) {
      clip.className = 'particle-clip';
      clip.poster = `/motion/${name}.jpg`;
      clip.muted = true;
      clip.defaultMuted = true;
      clip.playsInline = true;
      clip.loop = true;
      clip.preload = 'none';
      stage.classList.add('has-motion-clip');
      stage.append(clip);
    }
    stage.append(canvas);
    heading.append(stage);

    const compact = matchMedia('(max-width: 850px)').matches;
    const points = createPoints(compact ? (background ? 4100 : 2900) : 5900, compact ? 1.12 : 1);
    const opacity = background ? [.34, .48, .60, .77, .94] : [.21, .31, .43, .59, .79];
    const pointer = { x: 0, y: 0, strength: 0 };
    let pointerTarget = 0;
    let width = 0;
    let height = 0;
    let visible = false;
    let frame = 0;
    let lastPaint = 0;
    let started = 0;

    function geometry() {
      if (isHero) {
        const narrow = width < 600;
        return {
          x: width * (narrow ? .67 : .69),
          y: height * (narrow ? .34 : .43),
          scale: Math.min(width, height) * (narrow ? 1.42 : 1.08)
        };
      }
      return {
        x: width * (background ? .66 : .5),
        y: height * (background ? .40 : .5),
        scale: Math.min(width, height) * (background && width < 600 ? 1.38 : .98)
      };
    }

    function paint(now, still) {
      if (!width || !height) return;
      const elapsed = still ? 0 : (now - started) / 1000;
      const progress = still ? 1 : Math.min(1, elapsed / 1.65);
      const blend = progress * progress * (3 - 2 * progress);
      const { x: centerX, y: centerY, scale } = geometry();
      const light = document.documentElement.classList.contains('light');
      const palette = palettes[name].map((value, index) =>
        Math.round(mix(palettes[previous][index], value, blend) * (light ? .40 : 1))
      );
      const color = palette.join(',');
      pointer.strength = still ? 0 : mix(pointer.strength, pointerTarget, .12);
      const ringX = Math.cos(elapsed * .76) * .28;
      const ringY = Math.sin(elapsed * .89) * .21;

      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = 'source-over';
      const glow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, scale * .72);
      glow.addColorStop(0, `rgba(${color}, ${light ? .10 : background ? .19 : .13})`);
      glow.addColorStop(1, `rgba(${color}, 0)`);
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
      if (!light) context.globalCompositeOperation = 'lighter';

      if (background) {
        context.fillStyle = `rgba(${color}, ${light ? .24 : .42})`;
        for (let index = 0; index < 260; index++) {
          const point = points[index];
          const x = (index * .61803399 % 1) * width;
          const y = (index * .41421356 % 1) * height;
          const float = Math.sin(point.phase + elapsed * .72) * 10;
          const size = point.size * (isHero ? .62 : 1);
          context.fillRect(x + float, y + float * .55, size, size);
        }
      }

      for (let shade = 0; shade < opacity.length; shade++) {
        context.fillStyle = `rgba(${color}, ${opacity[shade]})`;
        for (let index = shade; index < points.length; index += 5) {
          const point = points[index];
          const [fromX, fromY] = point[previous];
          const [toX, toY] = point[name];
          const drift = .011 * Math.sin(point.phase + elapsed * 1.2);
          let x = mix(fromX, toX, blend) + Math.cos(point.angle) * drift;
          let y = mix(fromY, toY, blend) + Math.sin(point.angle) * drift;
          let pulse = 0;

          if (!still) {
            pulse = Math.exp(-((Math.hypot(x - ringX, y - ringY) - .16) ** 2) / .0012);
            x += Math.cos(point.angle) * pulse * .035;
            y += Math.sin(point.angle) * pulse * .035;

            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const distance = Math.hypot(dx, dy);
            const pull = Math.max(0, 1 - distance / .34) * pointer.strength;
            x = mix(x, pointer.x - dy * .65, pull * .6);
            y = mix(y, pointer.y + dx * .65, pull * .6);
          }

          const pixelX = centerX + x * scale;
          const pixelY = centerY + y * scale;
          const size = point.size * (isHero ? .62 : 1);
          context.fillRect(pixelX, pixelY, size, size);
          const hasGlow = pulse > .65 || (shade >= 3 && (background || index % 3 === 0));
          if (!light && hasGlow) {
            context.globalAlpha = pulse > .65 ? .4 : background ? .24 : .15;
            const bloom = isHero ? .65 : 1.3;
            context.fillRect(pixelX - bloom, pixelY - bloom, size + bloom * 2, size + bloom * 2);
            context.globalAlpha = 1;
          }
        }
      }
    }

    function tick(now) {
      frame = 0;
      if (!visible || motion.matches || document.hidden) return;
      if (now - lastPaint >= 1000 / 32) {
        paint(now, false);
        lastPaint = now;
      }
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (clip) {
        if (visible && !document.hidden && !motion.matches) {
          if (!clip.hasAttribute('src')) clip.src = `/motion/${name}.mp4`;
          clip.play().catch(() => {});
        } else {
          clip.pause();
          if (motion.matches && clip.hasAttribute('src')) {
            clip.removeAttribute('src');
            clip.load();
          }
        }
      }
      if (!visible || document.hidden) return;
      if (motion.matches) paint(0, true);
      else {
        started = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(0, true);
    }).observe(stage);

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: .15 }).observe(stage);

    heading.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || motion.matches) return;
      const rect = canvas.getBoundingClientRect();
      const { x, y, scale } = geometry();
      if (!scale) return;
      pointer.x = (event.clientX - rect.left - x) / scale;
      pointer.y = (event.clientY - rect.top - y) / scale;
      pointerTarget = 1;
    });
    heading.addEventListener('pointerleave', () => { pointerTarget = 0; });
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    document.querySelector('#themeToggle')?.addEventListener('click', () => {
      if (motion.matches) paint(0, true);
    });
  }

  let previous = 'orbit';
  document.querySelectorAll('[data-particle-scene]').forEach((section) => {
    mount(section, previous);
    previous = section.dataset.particleScene;
  });
})();
