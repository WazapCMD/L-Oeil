'use strict';
// L’œil en caractères : le même dessin pour le logo, l’accueil, l’attente et l’ouverture.
const Oeil = (() => {
  const { sin, cos, exp, hypot, abs, min, max, atan2, floor, PI } = Math;
  const borne = (x, a = 0, b = 1) => min(b, max(a, x)), lisse = x => (x = borne(x), x * x * (3 - 2 * x));
  const GLY = ['    ', ".,'`", '-:;~', '+=/|', 'vxoa', 'ZXC%', 'KHNO', 'A8WM', 'W##M', '@M@W', '@#@8', '@@@#', '@@@@'];
  // Sur noir, la lumière est blanche. Sur blanc, c’est l’encre qui fait l’ombre.
  const ENCRES = { blanc: [0, .32, .42, .52, .6, .68, .76, .84, .9, .95, 1, 1, 1].map(a => `rgba(255,255,255,${a})`), noir: [0, .22, .32, .42, .52, .62, .7, .78, .86, .92, .96, 1, 1].map(a => `rgba(10,10,11,${a})`) };
  const calme = matchMedia('(prefers-reduced-motion:reduce)');
  const alea = (i, j) => (((i * 314159 + j * 27183 + i * j * 139) ^ ((i + j) * 997)) >>> 0) % 997 / 997;

  function planche(ton, W, H) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 52 * W; c.height = H;
    g.font = `600 ${H * .84}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 4; i < 52; i++) { g.fillStyle = ENCRES[ton][i >> 2]; if (i >> 2 > 8) { g.globalAlpha = (ton === 'noir' ? .24 : .16) * ((i >> 2) - 8); g.fillRect(i * W, 0, W, H); g.globalAlpha = 1; } g.fillText(GLY[i >> 2][i % 4], i * W + W / 2, H / 2 + H * .03); }
    return c;
  }
  // Une case de l’œil : ce qui ne change jamais est calculé une fois
  const case_ = (x, y, n) => { const a = 1 - x * x; if (a <= 0 || abs(y) > .62) return null; const v = abs(sin(y * 21 + sin(11 * x) * 1.75 + sin(23 * x) * .48 + 3 * x)); return [a, n, hypot(x + .085, (y + .085) * 1.05) < .036 ? 12 : 0, 3.1 * exp(-34 * ((x + .1) ** 2 + (y + .1) ** 2)), 1.6 + 2.6 * abs(x) - 1.4 * max(0, 1 - v * 4)]; };
  // Luminosité de 0 à 12. e : paupière p, regard x y, pupille r, rotation t
  function niveau(x, y, c, e, encre) {
    const [a, n, eclat, halo, blanc] = c, haut = (-.352 + .426 * e.p) * a, bas = (.303 - .229 * e.p) * a; let v = 0;
    if (haut < y && y < bas) {
      const u = x - e.x, z = y - e.y, r = hypot(u, z), d = r / e.r;
      if (d < 1) v = encre ? 12 : max(0, halo * .47 - 1.1);
      else if (r < .46) {
        const th = atan2(z, u) + e.t * (.46 - r) * 6, an = th + .038 * sin(12 * th + 6 * r) + .015 * sin(34 * th - 8 * r), an2 = .276 + .015 * sin(17 * an) + .008 * cos(29 * th);
        v = 4.2 + (sin(38 * an) + .8 * sin(71 * an + 9 * r) + .55 * cos(117 * an - 3 * r)) * .91 + n * .9 + 1.45 * cos(24 * an + 4 * r) + 2.1 * exp(-(((r - an2) / .022) ** 2)) + 1.2 * sin(52 * r + sin(9 * th));
        if (r > .414) v *= encre ? 1.25 : .7; if (d < 1.12) v += 1.8;
        v += 2.6 * exp(-(((d - 1.25) / .3) ** 2)) - .5; v = v * min(1, (.46 - r) * 19) + (encre ? 0 : halo * .51);
      } else v = encre ? blanc * .5 + n * .8 : blanc * .88 + n;
      v *= min(1, a * 2.7, (y - haut) * 14, (bas - y) * 32);
      if (bas - y < .024 && a > .25) v = max(v, 4 + 4 * n);
      if (eclat) v = encre ? 0 : 12;
    } else { v = max(5.1 - abs(y - haut + .126 * a) * 55 / a, 4.6 - abs(y - bas - .055 * a) * 49 / a, 2.4 - abs(y - bas - .171 * a) * 24 / a); v = (v + n * 1.95 - 1) * min(1, a * 2); }
    return max(0, min(12, floor(v)));
  }
  const repos = () => ({ p: 0, x: 0, y: 0, r: .2, t: 0 });

  // ── Un œil posé dans la page. Il ne se redessine que s’il bouge.
  const tous = new Set(); let souris = null, veille = 0;
  addEventListener('pointermove', e => { souris = [e.clientX, e.clientY]; reveiller(); }, { passive: true });
  document.addEventListener('mouseleave', () => { souris = null; reveiller(); });
  function reveiller() { if (!veille && !document.hidden) veille = requestAnimationFrame(tourner); }
  document.addEventListener('visibilitychange', reveiller);
  let avant = 0;
  function tourner(t) {
    veille = 0; if (t - avant < 32) return reveiller(); const dt = min(.08, (t - avant) / 1000); avant = t; let encore = false;
    for (const o of tous) { if (!o.toile.isConnected) { tous.delete(o); o.guet.disconnect(); clearTimeout(o.cil); continue; } if (o.vu && o.avancer(dt)) encore = true; }
    if (encore) reveiller();
  }
  function poser(toile, { ton = 'blanc', cols = 110, suit = true, vivant = true, etat = {} } = {}) {
    const R = Math.round(cols * .27), W = 8, H = 16, g = toile.getContext('2d'), pl = planche(ton, W, H), cases = [], s = cols / 2.06; toile.width = cols * W; toile.height = R * H;
    for (let j = 0; j < R; j++) for (let i = 0; i < cols; i++) { const x = (i + .5 - cols / 2) / s, y = (j + .5 - R / 2) * 2 / s, y2 = y + .071 * x, c = case_(x, y2, alea(i, j)); if (c) cases.push([i * W, j * H, x, y2, c]); }
    const e = { ...repos(), ...etat }, o = { toile, vu: true, but: { p: e.p, x: 0, y: 0, r: e.r }, cligne: 0, regarde: null };
    const peindre = () => { g.clearRect(0, 0, toile.width, toile.height); const q = o.cligne ? { ...e, p: max(e.p, sin(o.cligne * PI)) } : e; for (const [X, Y, x, y, c] of cases) { const l = niveau(x, y, c, q, ton === 'noir'); if (l) g.drawImage(pl, (l * 4 + floor(c[1] * 4)) * W, 0, W, H, X, Y, W, H); } };
    o.avancer = dt => {
      if (o.regarde) [o.but.x, o.but.y] = o.regarde;
      else if (suit && souris && !calme.matches) { const b = toile.getBoundingClientRect(); o.but.x = borne((souris[0] - b.left - b.width / 2) / innerWidth * .7, -.27, .27); o.but.y = borne((souris[1] - b.top - b.height / 2) / innerHeight * .3, -.12, .1); }
      else o.but.x = o.but.y = 0;
      let bouge = false; const k = calme.matches ? 1 : 1 - exp(-dt * 11);
      for (const c of ['p', 'x', 'y', 'r']) { const d = o.but[c] - e[c]; if (abs(d) > .003) { e[c] += d * k; bouge = true; } else e[c] = o.but[c]; }
      if (o.cligne) { o.cligne += dt / .26; if (o.cligne >= 1) o.cligne = 0; bouge = true; }
      if (bouge) peindre(); return bouge;
    };
    o.vers = b => { Object.assign(o.but, b); reveiller(); }; o.fixer = r => { o.regarde = r; reveiller(); };
    o.cligner = () => { if (!calme.matches && o.but.p < .5) { o.cligne = .01; reveiller(); } };
    const bientot = () => { o.cil = setTimeout(() => { if (o.vu && !document.hidden) o.cligner(); bientot(); }, 3500 + Math.random() * 5000); };
    o.guet = new IntersectionObserver(l => { o.vu = l[l.length - 1].isIntersecting; if (o.vu) reveiller(); }); o.guet.observe(toile);
    peindre(); tous.add(o); if (vivant) bientot(); return o;
  }

  // ── L’ouverture : un point éclot en œil, le vent l’emporte, le nom reste, une onde ouvre la page
  function ouverture(toile, fini, { nom = 'L’ŒIL', jour = false } = {}) {
    if (calme.matches) { toile.remove(); fini(); return { passer() {} }; }
    const D = min(2, devicePixelRatio || 1), LX = innerWidth, LY = innerHeight, w = max(4.5, min(8, LX / 176)), hh = w * 1.9, C = Math.ceil(LX / w), R = Math.ceil(LY / hh);
    toile.width = LX * D; toile.height = LY * D; const g = toile.getContext('2d'), W = Math.round(w * D), H = Math.round(hh * D), pl = planche(jour ? 'noir' : 'blanc', W, H), larg = min(LX * .84, LY * 1.55) / 2.06;
    // le nom, lu dans une image pour suivre la même grille
    const m = document.createElement('canvas'), q = m.getContext('2d', { willReadFrequently: true }); m.width = C * 2; m.height = R * 4; q.scale(2 / w, 4 / hh); q.font = '800 100px "Helvetica Neue",Arial,sans-serif'; const taille = min(LX * .62 / q.measureText(nom).width * 100, LY * .46); q.font = `800 ${taille}px "Helvetica Neue",Arial,sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(nom, LX / 2, LY / 2);
    const px = q.getImageData(0, 0, m.width, m.height).data, grille = [];
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { let s = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 2; a++) s += px[((j * 4 + b) * m.width + i * 2 + a) * 4 + 3]; grille.push({ i, j, X: (i + .5) * w, Y: (j + .5) * hh, n: alea(i, j), t: s / 2040 }); }
    const mettre = (X, Y, l, n, a = 1) => { if (l < 1) return; g.globalAlpha = a; g.drawImage(pl, (min(12, l | 0) * 4 + floor(n * 4) % 4) * W, 0, W, H, (X - w / 2) * D, (Y - hh / 2) * D, w * D, hh * D); };
    const T = { eclot: .45, tient: 2.15, vent: 2.75, nom: 4.05, onde: 4.45, fin: 5.35 }; let t0 = 0, grains = null, clos = false, saut = 0;
    const etatA = t => { const k = lisse((t - T.eclot) / 1.5); return { p: 1 - lisse((t - 1.05) / .6), x: t > T.tient ? .17 * lisse((t - T.tient) / .22) : 0, y: 0, r: .2 - .1 * (1 - lisse((t - 1.3) / .6)), t: (1 - k) * 5, k }; };
    const oeilEn = (c, e, s) => { const x = (c.X - LX / 2) / larg / s, y = (c.Y - LY / 2) / larg / s + .071 * x; if (abs(x) >= 1) return 0; const z = case_(x, y, c.n); return z ? niveau(x, y, z, e, jour) : 0; };
    const fermer = () => { if (clos) return; clos = true; toile.remove(); removeEventListener('keydown', passer); fini(); };
    const passer = () => { if (!saut) saut = -1; }; toile.addEventListener('pointerdown', passer); addEventListener('keydown', passer);
    function image(now) {
      if (clos) return; t0 ||= now; let t = (now - t0) / 1000; if (saut === -1) { saut = 1; if (t < T.onde) t0 = now - (T.onde * 1000), t = T.onde; } if (t >= T.fin) return fermer(); requestAnimationFrame(image);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = jour ? '#fff' : '#080809'; g.fillRect(0, 0, toile.width, toile.height);
      if (t < T.vent) {
        const e = etatA(t), monte = lisse(t / 1.1), s = .03 + .97 * lisse((t - T.eclot) / 1.6), cy = (1 - monte) * LY * .3;
        const lueur = g.createRadialGradient(LX / 2 * D, (LY / 2 + cy) * D, 0, LX / 2 * D, (LY / 2 + cy) * D, larg * D * (.1 + s)); lueur.addColorStop(0, `rgba(255,255,255,${jour ? 0 : .1 * min(1, t * 3)})`); lueur.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lueur; g.fillRect(0, 0, toile.width, toile.height);
        for (const c of grille) { const d = { X: c.X, Y: c.Y - cy, n: c.n }; let l = oeilEn(d, e, s); if (s < .1 && hypot(d.X - LX / 2, d.Y - LY / 2) < 5 + 60 * s) l = 9 + 3 * sin(t * 18 + c.n * 6); if (l && s < .75) l += 3 * (1 - s); mettre(c.X, c.Y, l, l > 3 && e.k < 1 ? c.n + floor(t * 14) * .25 : c.n); }
      } else if (t < T.onde) {
        if (!grains) { const e = etatA(T.vent); grains = grille.map(c => [c, oeilEn(c, e, 1)]).filter(x => x[1]).map(([c, l]) => ({ c, l, v: .5 + c.n * 1.1, h: alea(c.j + 7, c.i + 3) - .5 })); }
        const f = -LX * .1 + LX * 1.25 * ((t - T.vent) / .95) ** 1.35;
        for (const c of grille) if (c.t > .3 && f > c.X) { const proche = borne(1 - (f - c.X) / 130); mettre(c.X, c.Y, 5 + c.t * 5 + proche * 3, c.n); }
        for (const p of grains) { const loin = (f - p.c.X - p.h * 70) / LX; if (loin <= 0) { mettre(p.c.X, p.c.Y, p.l, p.c.n); continue; } const X = p.c.X + loin * LX * p.v * 1.5 + 20 * loin, Y = p.c.Y + loin * LY * p.h * .9 + sin(X / 60 + p.h * 9) * 26 * min(1, loin * 5), a = 1 - loin * 1.7; if (a > 0 && X < LX + 20) mettre(X, Y, max(2, p.l), p.c.n + floor(loin * 30) * .25, a); }
      } else {
        const k = (t - T.onde) / (T.fin - T.onde), coin = hypot(LX, LY) / 2, r = coin * 1.25 * k ** 1.7, ep = 60 + 190 * k;
        for (const c of grille) { const dx = c.X - LX / 2, dy = c.Y - LY / 2, d = hypot(dx, dy); if (d < r - ep * .5) continue; let l = 0; if (c.t > .3 && d > r) l = 5 + c.t * 5; const bord = 1 - abs(d - r) / ep; if (bord > 0) { const rai = .5 + .5 * sin(atan2(dy, dx) * 46 + c.n * 2); l = max(l, bord * 13 * (.35 + .65 * rai) - c.n * 3); } mettre(c.X, c.Y, l, c.n + floor(t * 20) * .25); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(LX / 2 * D, LY / 2 * D, max(0, r - ep * .45) * D, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    requestAnimationFrame(image); return { passer, a: s => { t0 = performance.now() - s * 1000; } };
  }
  return { poser, ouverture, calme, lettres: GLY };
})();
