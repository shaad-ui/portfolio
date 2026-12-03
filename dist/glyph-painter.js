(() => {
  const vertex = `
    attribute vec4 dot;
    uniform vec2 resolution;
    varying float opacity;
    void main() {
      vec2 uv = dot.xy / resolution;
      gl_Position = vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.0, 1.0);
      gl_PointSize = dot.z;
      opacity = dot.w;
    }`;
  const fragment = `
    precision mediump float;
    uniform vec3 ink;
    varying float opacity;
    void main() {
      float radius = distance(gl_PointCoord, vec2(0.5));
      float energy = 1.0 - smoothstep(0.10, 0.50, radius);
      gl_FragColor = vec4(ink, energy * opacity);
    }`;

  window.createGlyphPainter = canvas => {
    const gl = canvas.getContext('webgl', {alpha:true, antialias:false});
    if (!gl) return null;
    function compile(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    }
    const vs = compile(gl.VERTEX_SHADER, vertex);
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    const dot = gl.getAttribLocation(program, 'dot');
    const resolution = gl.getUniformLocation(program, 'resolution');
    const ink = gl.getUniformLocation(program, 'ink');
    const buffer = gl.createBuffer();
    let storage = new Float32Array(16384);
    let length = 0;
    let ratio = 1;
    let padding = 0;
    let capacity = 0;

    return {
      begin(dpr, inset) {
        ratio = dpr;
        padding = inset;
        length = 0;
      },
      point(x, y, size, opacity) {
        if (length + 4 > storage.length) {
          const next = new Float32Array(storage.length * 2);
          next.set(storage);
          storage = next;
        }
        storage[length++] = (x + padding + size / 2) * ratio;
        storage[length++] = (y + padding + size / 2) * ratio;
        storage[length++] = size * ratio;
        storage[length++] = opacity;
      },
      draw(light, warm) {
        if (gl.isContextLost()) return;
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform2f(resolution,canvas.width,canvas.height);
        if (warm && !light) gl.uniform3f(ink,1,.76,.43);
        else if (warm) gl.uniform3f(ink,.38,.20,.07);
        else if (light) gl.uniform3f(ink,.12,.22,.42);
        else gl.uniform3f(ink,.89,.95,1);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        if (capacity !== storage.byteLength) {
          gl.bufferData(gl.ARRAY_BUFFER,storage.byteLength,gl.DYNAMIC_DRAW);
          capacity = storage.byteLength;
        }
        gl.bufferSubData(gl.ARRAY_BUFFER,0,storage.subarray(0,length));
        gl.enableVertexAttribArray(dot);
        gl.vertexAttribPointer(dot,4,gl.FLOAT,false,0,0);
        gl.drawArrays(gl.POINTS,0,length / 4);
      }
    };
  };
})();
