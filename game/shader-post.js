// One WebGL fragment post-pass over the 2D depth-stack: cold-warm split
// tone, vignette, house glow, light-shaft shimmer. HUD draws above it.
// Automatic 2D fallback: if WebGL is unavailable the scene canvas shows.
const VERT = `attribute vec2 p; varying vec2 uv;
void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision mediump float; varying vec2 uv;
uniform sampler2D tex; uniform float t;
void main(){
  vec2 u = vec2(uv.x, 1.0 - uv.y);
  vec3 c = texture2D(tex, u).rgb;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, c * vec3(1.06, 0.99, 0.88), smoothstep(0.45, 1.0, lum));   // warm highlights (dawn)
  c = mix(c, c * vec3(0.92, 1.0, 1.08), smoothstep(0.45, 0.0, lum));    // cold shadows (ice)
  float shaft = sin((u.x * 1.4 + u.y * 2.2) * 9.0 + t * 0.35) * 0.5 + 0.5;
  c += vec3(1.0, 0.82, 0.55) * shaft * 0.035 * smoothstep(0.75, 0.0, u.y);
  vec2 d = u - vec2(0.73, 0.44);                                        // house glow
  c += vec3(1.0, 0.9, 0.65) * exp(-dot(d, d) * 26.0) * 0.16;
  float vig = smoothstep(1.25, 0.45, length(u - 0.5) * 1.6);
  c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.12); // saturation
  c *= mix(0.74, 1.0, vig);
  gl_FragColor = vec4(c, 1.0);
}`;
export function createShaderPost(glCanvas, sceneCanvas) {
  let gl = null;
  try { gl = glCanvas.getContext("webgl", { preserveDrawingBuffer: true }); } catch { gl = null; }
  if (!gl) return { ok: false, draw() {} };
  const compile = (type, src) => {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return { ok: false, draw() {} };
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { ok: false, draw() {} };
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const tLoc = gl.getUniformLocation(prog, "t");
  return {
    ok: true,
    draw(t) {
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCanvas);
      gl.uniform1f(tLoc, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
