'use strict';
// L’œil de l’intro, en 3D : son relief est calculé case par case, puis écrit en caractères.
// Aucune bibliothèque. On ne redessine que si quelque chose bouge.
const Scene = (() => {
  const { min, max, abs, exp, sin, hypot, PI } = Math, borne = (x, a = 0, b = 1) => min(b, max(a, x)), doux = x => (x = borne(x), x * x * (3 - 2 * x));
  const COMMUN = `#version 300 es
precision highp float;
uniform vec2 uC; uniform float uS, uOuvert, uPupille, uReflet, uJour; uniform vec2 uRegard, uTourne;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
const vec3 GLOBE = vec3(0., 0., -.3);
// L’ouverture des paupières, vue de face
float fente(vec2 p){ float q = 1. - p.x * p.x / 1.5; float h = mix(-.29, .6, uOuvert), b = mix(.3, .46, uOuvert); return max(p.y - h * q, -p.y - b * q); }
float oeil(vec3 p){
  float e = (length(p / vec3(1.78, 1.02, .8)) - 1.) * .72, trou = fente(p.xy) * .62;
  float peau = max(max(e, -(e + .11)), -trou); peau = max(peau, -p.z - .1);
  peau -= .02 * smoothstep(.1, 0., abs(trou - .03));
  return min(peau, length(p - GLOBE) - .98);
}
vec3 ici(vec3 p){ p.yz = rot(uTourne.y * .55) * p.yz; p.xz = rot(uTourne.x * .55) * p.xz; return p; }
float monde(vec3 p){ return oeil(ici(p)); }
float grain(vec2 p){ return fract(sin(dot(floor(p), vec2(41.3, 289.1))) * 4375.5); }
// → force du caractère, de 0 à 1 (lumière sur noir, encre sur blanc)
float peindre(vec3 q, vec3 n){
  vec3 lum = normalize(vec3(-.5, .75, .85)); float l = max(0., dot(n, lum)); vec3 p = ici(q);
    vec3 g = p - GLOBE; float t = fente(p.xy);
    if (length(g) < 1.012) {
      vec3 d = normalize(g), v = normalize(vec3(uRegard, 1.)); float a = acos(clamp(dot(d, v), -1., 1.)), ombre = smoothstep(.0, -.22, t);
      vec3 X = normalize(cross(vec3(0., 1., 0.), v)), Y = cross(v, X); float th = atan(dot(d, Y), dot(d, X)), c = (.45 + .55 * l) * (.66 + .08 * grain(d.xy * 60.));
      if (a < .5) {
        float f1 = sin(th * 38. + sin(a * 22.) * 1.6) * .5 + .5, f2 = sin(th * 71. - a * 14.) * .5 + .5, r = (a - uPupille) / max(.02, .5 - uPupille);
        c = .3 + .3 * f1 * f2 + .42 * exp(-pow((r - .22) / .16, 2.)) + .16 * f1; c *= smoothstep(1., .78, r); c *= .6 + .6 * l;
        if (a < uPupille) c = 0.;
      }
      c *= .12 + .88 * ombre;
      // sur blanc, on dessine à l’encre : la pupille devient le plus sombre, puis s’efface quand on y plonge
      c = mix(c, a < uPupille ? uReflet : clamp(1.02 - c * 1.25, 0., 1.) * (.35 + .65 * uReflet), uJour);
      vec3 e = normalize(vec3(-.3, .34, 1.)); vec2 s = abs(d.xy / d.z - e.xy / e.z); c = mix(c, mix(1.15, 0., uJour), uReflet * step(max(s.x, s.y * .9), .085)); s = abs(d.xy / d.z - vec2(.2, -.24)); c = mix(c, mix(.75, .1, uJour), uReflet * step(max(s.x, s.y), .035));
      return c;
    }
    float bord = smoothstep(.1, .8, n.z), plis = .5 + .5 * sin(t * 34. + sin(p.x * 5.) * .9), cil = smoothstep(.09, .05, t);
    float loin = smoothstep(.62, .1, t); return cil > .5 ? 1. : ((.07 + .3 * l * plis * plis) * loin * step(.13, t) + .5 * exp(-pow((t - .27) / .03, 2.)) * step(0., p.y)) * bord;
}
// → force, présence
vec2 rayon(vec2 px){
  vec2 v = (px - uC) / uS; if (abs(v.x) > 2.1 || abs(v.y) > 2.1) return vec2(0.);
  vec3 o = vec3(0., 0., 4.6), d = normalize(vec3(v, -4.6)), p; float t = 2.6; bool touche = false;
  for (int i = 0; i < 64; i++) { p = o + d * t; float h = monde(p); if (h < .004) { touche = true; break; } t += h * .8; if (t > 7.) break; }
  if (!touche) return vec2(0.);
  vec2 e = vec2(.004, -.004); vec3 n = normalize(e.xyy * monde(p + e.xyy) + e.yyx * monde(p + e.yyx) + e.yxy * monde(p + e.yxy) + e.xxx * monde(p + e.xxx));
  return vec2(peindre(p, n), 1.);
}`;
  const PLAN = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const CASES = COMMUN + `
uniform vec2 uCase; out vec4 sortie;
void main(){
  vec2 px = (floor(gl_FragCoord.xy) + .5) * uCase, h = vec2(0., uCase.y * .22), m = (rayon(px + h) + rayon(px - h)) * .5; sortie = vec4(min(m.x, 1.), m.y, 0., 1.);
}`;
  const PAGE = COMMUN + `
uniform sampler2D uImage, uLettres; uniform vec2 uCase, uLoupe; uniform float uRayon, uD; out vec4 sortie;
void main(){
  vec2 px = gl_FragCoord.xy / uD, c = floor(px / uCase), f = fract(px / uCase); vec4 v = texelFetch(uImage, ivec2(c), 0);
  vec3 encre = mix(vec3(1.), vec3(.03, .03, .035), uJour), fond = mix(vec3(.031, .031, .035), vec3(1.), uJour);
  float dl = distance(px, uLoupe);
  if (uRayon > 1. && dl < uRayon) {
    vec2 r = rayon(px); vec3 nu = mix(fond, mix(vec3(.97), vec3(.06), uJour), r.y * pow(min(r.x, 1.), .85)); float b = smoothstep(uRayon - 1.6, uRayon - .4, dl); sortie = vec4(mix(nu, encre, b), 1.); return;
  }
  float d = v.x, n = floor(clamp(d, 0., 1.) * 12.99); if (n < 1.) { sortie = vec4(0.); return; }
  float g = floor(fract(sin(dot(c, vec2(39.34, 11.13))) * 24634.6) * 4.), a = texture(uLettres, vec2((n * 4. + g + f.x) / 52., 1. - f.y)).r;
  a = max(a, max(0., n - 8.) * .07) * mix(.34 + .66 * d, .3 + .7 * d, uJour); sortie = vec4(encre * a, a);
}`;

  function lancer(toile, lieu) {
    const gl = toile.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
    const prog = src => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, PLAN], [gl.FRAGMENT_SHADER, src]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('scène 3D non prise en charge'); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    let A, B; try { A = prog(CASES); B = prog(PAGE); } catch { return null; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const lettres = tex(), image = tex(), fbo = gl.createFramebuffer(); let D, LX, LY, cw, ch, C, R, lente = 0;
    function mesurer() {
      LX = document.documentElement.clientWidth; LY = toile.clientHeight; D = min(2, devicePixelRatio || 1); cw = LX < 760 ? 4.5 : LX > 1900 ? 8 : 6.4; ch = cw * 1.8; C = Math.ceil(LX / cw); R = Math.ceil(LY / ch); toile.width = LX * D; toile.height = LY * D;
      const W = Math.ceil(cw * D) * 2, H = Math.ceil(ch * D) * 2, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 52 * W; c.height = H; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, H); g.fillStyle = '#fff'; g.font = `700 ${H * .82}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; Oeil.lettres.forEach((l, n) => { for (let i = 0; i < 4; i++) g.fillText(l[i], (n * 4 + i + .5) * W, H * .54); });
      gl.bindTexture(gl.TEXTURE_2D, lettres); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.bindTexture(gl.TEXTURE_2D, image); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, C, R, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0); reveiller();
    }
    // Ce qui bouge en douceur, et vers quoi
    const e = { x: 0, y: 0, tx: 0, ty: 0, rayon: 0 }, but = { ...e }, calme = Oeil.calme, S = { plonge: 0, jour: 0 };
    let souris = null, cligne = 0, demande = 0, avant = 0, vus = '';
    const fin = matchMedia('(hover:hover) and (pointer:fine)').matches;
    addEventListener('pointermove', ev => { if (ev.pointerType === 'touch') return; souris = [ev.clientX, ev.clientY]; reveiller(); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { souris = null; reveiller(); });
    addEventListener('scroll', reveiller, { passive: true }); addEventListener('resize', mesurer); document.addEventListener('visibilitychange', reveiller);
    toile.addEventListener('webglcontextlost', ev => { ev.preventDefault(); toile.hidden = true; });
    function reveiller() { if (!demande && !document.hidden) demande = requestAnimationFrame(image_); }
    function image_(t) {
      demande = 0; const dt = min(.05, (t - avant) / 1000 || .016); avant = t; S.avant && S.avant();
      const b = lieu.getBoundingClientRect(), k = doux(S.plonge), cx = b.left + b.width / 2;
      if (b.bottom < 0 || S.plonge >= 1) { if (vus) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); vus = ''; } return; }
      let cy = b.top + b.height / 2, s = min(b.width / 3.75, b.height / 2.2); cy += (LY / 2 - cy) * k; s *= (1.75 * hypot(LX, LY) / s) ** k;
      const cible = calme.matches ? null : souris, libre = 1 - doux(S.plonge * 1.6);
      but.x = cible ? borne((cible[0] - cx) / LX * 1.3, -.5, .5) * libre : 0; but.y = cible ? borne((cy - cible[1]) / LY * .8, -.26, .26) * libre : 0; but.tx = but.x * .75; but.ty = but.y * .5;
      but.rayon = fin && souris && !lente && S.plonge < .05 && abs(souris[0] - cx) < s * 1.75 && abs(souris[1] - cy) < s * 1.05 ? min(130, s * .4) : 0;
      let bouge = false; for (const c in e) { const d = but[c] - e[c]; if (abs(d) > (c === 'rayon' ? .5 : .002)) { e[c] += d * (1 - exp(-dt * 9)); bouge = true; } else e[c] = but[c]; }
      let ouvert = 1; if (cligne) { cligne += dt / .28; if (cligne >= 1) cligne = 0; else ouvert = 1 - sin(cligne * PI); bouge = true; }
      const vu = [cx, cy, s, S.jour, ouvert, e.rayon ? souris : 0, ...Object.values(e)].join(); if (vu !== vus) { vus = vu; dessiner(cx, cy, s, ouvert); } if (bouge) reveiller();
    }
    function dessiner(cx, cy, s, ouvert) {
      const debut = performance.now();
      for (const q of [A, B]) {
        gl.useProgram(q.p); const u = q.u; gl.uniform2f(u.uC, cx, LY - cy); gl.uniform1f(u.uS, s); gl.uniform1f(u.uOuvert, ouvert); gl.uniform1f(u.uPupille, .19 + .16 * doux(S.plonge)); gl.uniform1f(u.uReflet, 1 - doux(S.plonge * 2.2)); gl.uniform1f(u.uJour, S.jour); gl.uniform2f(u.uRegard, e.x, e.y); gl.uniform2f(u.uTourne, e.tx, -e.ty); gl.uniform2f(u.uCase, cw, ch);
        if (q === A) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, C, R); }
        else { gl.uniform1f(u.uD, D); gl.uniform1f(u.uRayon, souris ? e.rayon : 0); if (souris) gl.uniform2f(u.uLoupe, souris[0], LY - souris[1]); gl.uniform1i(u.uImage, 0); gl.uniform1i(u.uLettres, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lettres); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, image); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height); }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (performance.now() - debut > 60) lente = 1; // sans carte graphique : pas de loupe
    }
    S.cligner = () => { if (!calme.matches && !cligne) { cligne = .01; reveiller(); } }; S.reveiller = reveiller;
    (function bientot() { setTimeout(() => { if (!document.hidden && !S.plonge && vus) S.cligner(); bientot(); }, 4000 + Math.random() * 5000); })();
    mesurer(); return S;
  }
  return { lancer };
})();
