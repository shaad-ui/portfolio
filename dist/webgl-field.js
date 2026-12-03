(function (window) {
  'use strict';

  const document = window.document;
  const fallbackClass = 'portfolio-field-fallback';
  const unavailable = new Set();
  const tau = Math.PI * 2;
  const colors = [
    [0.42, 0.60, 1.00], [0.28, 0.87, 0.85], [0.73, 0.92, 0.37],
    [0.60, 0.52, 1.00], [0.29, 0.72, 1.00], [1.00, 0.59, 0.48],
  ];

  const vertexSource = `
    attribute vec3 a_from;
    attribute vec3 a_to;
    attribute float a_seed;
    uniform float u_mix;
    uniform float u_time;
    uniform float u_aspect;
    uniform float u_size;
    uniform float u_stars;
    uniform vec2 u_pointer;
    uniform float u_force;
    varying float v_light;

    void main() {
      vec3 p = mix(a_from, a_to, u_mix);
      if (u_stars > 0.5) {
        gl_Position = vec4(p.xy, 0.0, 1.0);
        v_light = (0.17 + 0.48 * p.z) *
          (0.85 + 0.15 * sin(u_time * (0.4 + a_seed) + a_seed * 60.0));
        gl_PointSize = max(1.0, u_size * (0.36 + p.z * 0.52));
        return;
      }

      float transit = sin(clamp(u_mix, 0.0, 1.0) * 3.14159265);
      float arc = a_seed * 62.831853;
      p += vec3(cos(arc), sin(arc), cos(arc * 0.71)) * transit * 0.18;
      float angle = 0.19 + u_time * 0.16;
      float c = cos(angle);
      float s = sin(angle);
      p.xz = mat2(c, s, -s, c) * p.xz;
      p.y += sin(u_time * 1.2 + a_seed * 32.0) * 0.012;
      float perspective = 2.9 / (3.1 - p.z);
      vec2 fit = vec2(min(1.0, 1.0 / u_aspect), min(1.0, u_aspect));
      vec2 screen = p.xy * perspective * fit * 0.86;
      screen.x += smoothstep(1.20, 1.80, u_aspect) * 0.23;
      vec2 metric = vec2(u_aspect, 1.0);
      vec2 delta = (screen - u_pointer) * metric;
      float distanceToPointer = length(delta);
      vec2 direction = (delta + vec2(0.00001, 0.0)) / max(distanceToPointer, 0.013);
      float influence = 1.0 - smoothstep(0.0, 0.42 * min(1.0, u_aspect), distanceToPointer);
      screen += direction / metric * influence * u_force * (0.16 + 0.21 * a_seed);
      gl_Position = vec4(screen, 0.0, 1.0);
      gl_PointSize = max(1.0, u_size * perspective * (0.58 + 0.73 * a_seed));
      v_light = clamp(0.51 + p.z * 0.23 + a_seed * 0.20, 0.2, 1.0);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform vec3 u_color;
    varying float v_light;

    void main() {
      float radius = length(gl_PointCoord * 2.0 - 1.0);
      float edge = 1.0 - smoothstep(0.52, 1.0, radius);
      float core = exp(-radius * radius * 8.0);
      vec3 color = mix(u_color, vec3(0.91, 0.96, 1.0), core * 0.68);
      float opacity = (core * 0.76 + 0.24) * edge * v_light;
      gl_FragColor = vec4(color * opacity, opacity);
    }
  `;

  function flagFallback(canvas, active) {
    if (active) unavailable.add(canvas);
    else unavailable.delete(canvas);
    document.documentElement.classList.toggle(fallbackClass, unavailable.size > 0);
  }

  function randomGenerator(seed) {
    return function () {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function geometry(scene, count) {
    const data = new Float32Array(count * 4);
    const random = randomGenerator(17071);
    for (let i = 0; i < count; i++) {
      const u = random();
      const v = random();
      const w = random();
      const seed = random();
      const phase = u * tau;
      const spread = w - 0.5;
      let x, y, z;

      switch (scene % colors.length) {
        case 0: { // Tilted torus.
          const ring = 0.82 + (0.11 + w * 0.13) * Math.cos(v * tau);
          x = ring * Math.cos(phase);
          y = ring * Math.sin(phase) * 0.69 + Math.sin(v * tau) * 0.13;
          z = ring * Math.sin(phase) * 0.61 - Math.sin(v * tau) * 0.17;
          break;
        }
        case 1: { // Two winding strands and the rungs joining them.
          const strand = v < 0.43 ? -1 : v > 0.57 ? 1 : (v - 0.5) / 0.07;
          x = 0.50 * strand * Math.cos(phase * 2.35) + spread * 0.14;
          y = (u - 0.5) * 2.0;
          z = 0.50 * strand * Math.sin(phase * 2.35) + spread * 0.14;
          break;
        }
        case 2: { // Broken spherical shell with an open equatorial seam.
          y = (v < 0.5 ? -1 : 1) * (0.12 + 0.83 * Math.abs(2 * v - 1));
          const ring = Math.sqrt(1 - y * y) * (0.86 + w * 0.15);
          x = ring * Math.cos(phase);
          z = ring * Math.sin(phase);
          break;
        }
        case 3: { // Three curved arms with a thicker core.
          const radius = Math.sqrt(u) * 0.99;
          const arm = Math.floor(v * 3) * tau / 3 + radius * 4.6 + spread * 0.64;
          x = radius * Math.cos(arm);
          y = radius * Math.sin(arm) * 0.62 + spread * 0.18;
          z = radius * Math.sin(arm) * 0.54 + spread * 0.32;
          break;
        }
        case 4: { // An octahedron sampled over its eight triangular faces.
          const face = Math.floor(w * 8);
          const edge = Math.sqrt(u);
          x = (1 - edge) * (face & 1 ? -1 : 1);
          y = edge * (1 - v) * (face & 2 ? -1 : 1);
          z = edge * v * (face & 4 ? -1 : 1);
          break;
        }
        default: { // An undulating surface in 3D.
          x = (u - 0.5) * 1.95;
          z = (v - 0.5) * 1.65;
          y = Math.sin(x * 5.2 + z * 3.0) * 0.29 + z * 0.48 + spread * 0.12;
        }
      }
      data.set([x, y, z, seed], i * 4);
    }
    return data;
  }

  function stars(count) {
    const data = new Float32Array(count * 4);
    const random = randomGenerator(52391);
    for (let i = 0; i < data.length; i += 4) {
      data.set([2 * random() - 1, 2 * random() - 1, random(), random()], i);
    }
    return data;
  }

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  function createProgram(gl) {
    const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    let program = vertex && fragment ? gl.createProgram() : null;
    if (program) {
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        program = null;
      }
    }
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return program;
  }

  window.createPortfolioField = function createPortfolioField(canvas, options = {}) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    let gl;
    try {
      gl = canvas.getContext('webgl', {
        alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
      });
    } catch {
      flagFallback(canvas, true);
      return null;
    }
    if (!gl) {
      flagFallback(canvas, true);
      return null;
    }

    const sections = Array.isArray(options.sections)
      ? options.sections.filter((section) => typeof section?.getBoundingClientRect === 'function')
      : [];
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const count = window.matchMedia('(max-width: 720px), (pointer: coarse)').matches ? 4800 : 9600;
    const starCount = Math.round(count / 12);
    const points = Array.from({ length: Math.min(Math.max(sections.length, 1), colors.length) },
      (_, index) => geometry(index, count));
    const starData = stars(starCount);
    const cleanups = [];
    const pointer = { x: 0, y: 0, force: 0, expires: 0 };
    let gpu;
    let frame = null;
    let lastTime = null;
    let elapsed = 0;
    let paused = false;
    let destroyed = false;
    let inView = true;
    let previousScene = -1;
    let scene = 0;
    let target = 0;
    let measure = true;
    let measureBuffer = true;

    function release() {
      if (!gpu) return;
      for (const buffer of [gpu.from, gpu.to, gpu.stars]) gl.deleteBuffer(buffer);
      gl.deleteProgram(gpu.program);
      gpu = null;
    }

    function upload(buffer, data) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    }

    function initialize() {
      const program = createProgram(gl);
      if (!program) return false;
      gpu = { program, from: gl.createBuffer(), to: gl.createBuffer(), stars: gl.createBuffer() };
      if (!gpu.from || !gpu.to || !gpu.stars) {
        release();
        return false;
      }
      gpu.attributes = ['from', 'to', 'seed'].map((name) => gl.getAttribLocation(program, 'a_' + name));
      gpu.uniforms = {};
      for (const name of ['mix', 'time', 'aspect', 'size', 'stars', 'pointer', 'force', 'color']) {
        gpu.uniforms[name] = gl.getUniformLocation(program, 'u_' + name);
      }
      gpu.limit = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
      gl.useProgram(program);
      gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      upload(gpu.stars, starData);
      previousScene = -1;
      return true;
    }

    if (!initialize()) {
      flagFallback(canvas, true);
      return null;
    }
    flagFallback(canvas, false);

    function listen(object, type, handler, settings) {
      object.addEventListener(type, handler, settings);
      cleanups.push(() => object.removeEventListener(type, handler, settings));
    }

    function readProgress() {
      const height = window.innerHeight;
      const anchor = height * 0.53;
      let previous;
      let index = 0;
      for (const section of sections) {
        const bounds = section.getBoundingClientRect();
        if (!bounds.height) continue;
        const stop = bounds.top + Math.min(bounds.height, height) * 0.50;
        if (stop >= anchor) {
          if (previous === undefined) return 0;
          return index - 1 + (anchor - previous) / Math.max(1, stop - previous);
        }
        previous = stop;
        index++;
      }
      return Math.max(0, index - 1);
    }

    function bindPoints(from, to) {
      const [aFrom, aTo, aSeed] = gpu.attributes;
      gl.bindBuffer(gl.ARRAY_BUFFER, from);
      gl.vertexAttribPointer(aFrom, 3, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 16, 12);
      gl.bindBuffer(gl.ARRAY_BUFFER, to);
      gl.vertexAttribPointer(aTo, 3, gl.FLOAT, false, 16, 0);
      for (const attribute of gpu.attributes) gl.enableVertexAttribArray(attribute);
    }

    let width = 0;
    let height = 0;
    let scale = 1;
    function resizeBuffer() {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      if (!width || !height) return;
      scale = Math.min(window.devicePixelRatio || 1, 1.75, gpu.limit[0] / width,
        gpu.limit[1] / height, Math.sqrt(3200000 / (width * height)));
      const pixelWidth = Math.max(1, Math.floor(width * scale));
      const pixelHeight = Math.max(1, Math.floor(height * scale));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        const oldWidth = canvas.width;
        const oldHeight = canvas.height;
        if (oldWidth !== pixelWidth) canvas.width = pixelWidth;
        if (oldHeight !== pixelHeight) canvas.height = pixelHeight;
        // An intrinsically sized canvas uses the buffer dimensions for layout.
        // Keep its original size rather than multiplying it on every resize.
        const updated = canvas.getBoundingClientRect();
        if (Math.abs(updated.width - width) > 0.5 || Math.abs(updated.height - height) > 0.5) {
          if (canvas.width !== oldWidth) canvas.width = oldWidth;
          if (canvas.height !== oldHeight) canvas.height = oldHeight;
        }
      }
      scale = Math.min(gl.drawingBufferWidth / width, gl.drawingBufferHeight / height);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }

    function draw(time) {
      frame = null;
      if (!canRender()) return;
      const delta = lastTime === null ? 0 : Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;
      const staticFrame = motion.matches;
      if (measureBuffer) {
        resizeBuffer();
        measureBuffer = false;
      }
      if (measure) {
        target = readProgress();
        if (!elapsed) scene = target;
        measure = false;
      }
      if (!width || !height) return;
      elapsed += staticFrame ? 0 : delta;
      scene += (target - scene) * (staticFrame ? 1 : 1 - Math.exp(-delta * 9));
      const index = Math.floor(scene);
      const fraction = scene - index;
      const mix = fraction * fraction * (3 - 2 * fraction);
      const from = index % points.length;
      const to = Math.min(index + 1, Math.max(0, sections.length - 1)) % points.length;
      if (previousScene !== index) {
        upload(gpu.from, points[from]);
        upload(gpu.to, points[to]);
        previousScene = index;
      }

      if (staticFrame) pointer.force = 0;
      else if (time > pointer.expires) pointer.force *= Math.exp(-delta * 4.8);
      const uniforms = gpu.uniforms;
      const first = colors[from];
      const second = colors[to];
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniforms.time, staticFrame ? 0 : elapsed);
      gl.uniform1f(uniforms.aspect, width / height);
      gl.uniform1f(uniforms.size, scale * (width < 620 ? 2.3 : 3.0));
      gl.uniform1f(uniforms.stars, 1);
      gl.uniform3f(uniforms.color, 0.44, 0.58, 0.83);
      bindPoints(gpu.stars, gpu.stars);
      gl.drawArrays(gl.POINTS, 0, starCount);
      gl.uniform1f(uniforms.stars, 0);
      gl.uniform1f(uniforms.mix, mix);
      gl.uniform1f(uniforms.force, pointer.force);
      gl.uniform2f(uniforms.pointer, pointer.x, pointer.y);
      gl.uniform3f(uniforms.color, first[0] + (second[0] - first[0]) * mix,
        first[1] + (second[1] - first[1]) * mix, first[2] + (second[2] - first[2]) * mix);
      bindPoints(gpu.from, gpu.to);
      gl.drawArrays(gl.POINTS, 0, count);
      if (!staticFrame) requestDraw();
    }

    function canRender() {
      return gpu && !destroyed && !paused && inView && !document.hidden && !gl.isContextLost();
    }

    function requestDraw() {
      if (frame === null && canRender()) frame = window.requestAnimationFrame(draw);
    }

    function stop() {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      lastTime = null;
    }

    function invalidate() {
      measureBuffer = true;
      invalidateProgress();
    }

    function invalidateProgress() {
      measure = true;
      requestDraw();
    }

    function move(event) {
      if (motion.matches || !event.isPrimary || !canRender()) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height || event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) return;
      pointer.x = 2 * (event.clientX - rect.left) / rect.width - 1;
      pointer.y = 1 - 2 * (event.clientY - rect.top) / rect.height;
      pointer.force = 1;
      pointer.expires = window.performance.now() + (event.pointerType === 'touch' ? 145 : 90);
      requestDraw();
    }

    listen(window, 'pointermove', move, { passive: true });
    listen(window, 'pointerdown', move, { passive: true });
    listen(window, 'scroll', invalidateProgress, { passive: true, capture: true });
    listen(window, 'resize', invalidate, { passive: true });
    listen(document, 'visibilitychange', () => {
      if (document.hidden) stop();
      else invalidate();
    });
    listen(motion, 'change', () => {
      stop();
      invalidate();
    });
    listen(canvas, 'webglcontextlost', (event) => {
      event.preventDefault();
      stop();
      gpu = null;
      flagFallback(canvas, true);
    });
    listen(canvas, 'webglcontextrestored', () => {
      const restored = initialize();
      flagFallback(canvas, !restored);
      if (restored) invalidate();
    });
    if ('ResizeObserver' in window) {
      const observer = new window.ResizeObserver(invalidate);
      observer.observe(canvas);
      sections.forEach((section) => observer.observe(section));
      cleanups.push(() => observer.disconnect());
    }
    if ('IntersectionObserver' in window) {
      const observer = new window.IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) invalidate();
        else stop();
      });
      observer.observe(canvas);
      cleanups.push(() => observer.disconnect());
    }

    requestDraw();
    return {
      resize: invalidate,
      pause() {
        paused = true;
        stop();
      },
      resume() {
        paused = false;
        invalidate();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        stop();
        cleanups.forEach((cleanup) => cleanup());
        if (!gl.isContextLost()) {
          gl.clear(gl.COLOR_BUFFER_BIT);
          release();
        }
        flagFallback(canvas, false);
      },
    };
  };
})(window);
