// worlds.js — one function per world + the portal. World coordinates ≈ screen at zoom 1 (1080×1920).
import { hash, vnoise, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, dot, text, bands } from './toon.js';

export const GLOW = { rim: '#29d3e6', arm1: '#8ff4ff', arm2: '#119fb5', core: '#e0fdff', wash: 'rgba(80,230,255,' };
export const FLOOR = 1480;

// The portal: the only thing that glows (cyan). Lumpy rim, spiral arms, pale core, sparks, drips.
export function portal(cx, cy, r, t, { open = 1, sx = .74, spin = 1 } = {}) {
  if (open <= .001) return;
  const R = r * open;
  push(); translate(cx, cy); scale(sx, 1);
  fillOnly(ell(0, 0, R * 1.55, R * 1.45, 48), GLOW.wash + '.14)', { boil: .6 });
  fillOnly(ell(0, 0, R * 1.28, R * 1.22, 48), GLOW.wash + '.18)', { boil: .6 });
  const rim = []; const N = 20;
  for (let i = 0; i < N; i++) { const a = i / N * TAU, k = 1 + .1 * (vnoise(i * 1.9 + t * 3) - .5) * 2 + .05 * Math.sin(a * 4 + t * 5); rim.push([Math.cos(a) * R * k, Math.sin(a) * R * k]); }
  shape(spline(rim), {
    fill: GLOW.rim, lw: 8, shade: () => {
      fillOnly(ell(0, 0, R * .9, R * .9, 40), '#5fe6f2', { boil: .3 });
      const arms = 4;
      for (let k = 0; k < arms; k++) {
        const pts = [], pts2 = [];
        for (let j = 0; j <= 22; j++) {
          const u = j / 22, rr_ = R * (1 - u) * .95, a = k / arms * TAU - u * 4 - t * 2.8 * spin;
          pts.push([Math.cos(a) * rr_, Math.sin(a) * rr_]);
          const a2 = a - .7 * (1 - u * .7); pts2.push([Math.cos(a2) * rr_, Math.sin(a2) * rr_]);
        }
        fillOnly([...pts, ...pts2.reverse()], k % 2 ? GLOW.arm1 : GLOW.arm2, { boil: .4 });
      }
      fillOnly(ell(0, 0, R * .3, R * .3, 24), GLOW.core, { boil: .5 });
      fillOnly(ell(0, 0, R * .13, R * .13, 16), '#ffffff', { boil: .5 });
    }
  });
  for (let i = 0; i < 10; i++) {
    const a = hash(i) * TAU - t * (1.5 + hash(i + 4) * 2), d = R * (1.06 + .25 * ((t * .8 + hash(i + 9)) % 1));
    dot(Math.cos(a) * d, Math.sin(a) * d, 5 + hash(i + 2) * 4, i % 3 ? GLOW.arm1 : '#ffffff');
  }
  if (open > .6) for (let i = 0; i < 2; i++) {
    const u = (t * .8 + i / 2) % 1, x = (-.3 + i * .6) * R, y0 = R * .92;
    shape(spline([[x - 10, y0], [x + 10, y0], [x + 7, y0 + 20 + u * 40], [x, y0 + 32 + u * 50], [x - 7, y0 + 20 + u * 40]]), { fill: GLOW.rim, lw: 6 });
  }
  pop();
}
export const washScreen = (g, W, H, a) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = GLOW.wash + a + ')'; g.fillRect(0, 0, W, H); };

// —— home: the lab (sage, olive, brown) ——
export function lab(t, { clock = 0 } = {}) {
  bands(['#b7c6a3', '#adbd98', '#a3b48e'], -600, FLOOR - 40);
  fillOnly(rect(-1200, FLOOR - 40, 3600, 1600), '#7d7a46', { boil: 0 });
  shape(rect(-1200, FLOOR - 40, 3600, 22), { fill: '#6a6538', lw: 6 });   // skirting board
  for (let i = -6; i < 12; i++) stroke([[i * 160, FLOOR + 40], [i * 160 - 120, FLOOR + 600]], 4, { line: '#6a6538' });
  // ceiling lamp
  stroke([[540, -600], [540, 140]], 5);
  shape(rr(380, 140, 320, 46, 16), { fill: '#e9edf2', lw: 6, shade: () => fillOnly(rect(380, 170, 320, 20), '#c9d0d8', { boil: .3 }) });
  // chalkboard with nonsense
  shape(rr(430, 330, 560, 340, 18), { fill: '#3b5240', lw: 7, shade: () => fillOnly(rect(430, 620, 560, 60), '#2f4334', { boil: .3 }) });
  const ch = (s, x, y, sz = 40, r = 0) => text(s, x, y, { font: `700 ${sz}px "Baloo 2"`, fill: '#e9f0dc', rot: r });
  ch('TOAST + SOCKE = ?', 700, 420, 44, -.04); ch('E = mc² ?', 610, 500, 40, .03); ch('Toaster / Bürger', 720, 580, 36, -.02);
  stroke(spline([[860, 470], [930, 440], [950, 520], [880, 540]], false), 4, { line: '#e9f0dc' });
  // shelf with jars and junk
  shape(rr(60, 1010, 300, 20, 6), { fill: '#8a5a33', lw: 6 });
  shape(rr(80, 920, 70, 90, 14), { fill: '#d7e9e2', lw: 6, shade: () => fillOnly(rect(80, 960, 70, 50), '#e88b3a', { boil: .3 }) });
  shape(rr(170, 950, 60, 60, 10), { fill: '#d7e9e2', lw: 6, shade: () => fillOnly(rect(170, 980, 60, 30), '#7b4a2d', { boil: .3 }) });
  shape(spline([[250, 1010], [250, 960], [290, 930], [330, 960], [330, 1010]]), { fill: '#c9b36b', lw: 6 });   // a rubber duck-ish lump
  dot(300, 958, 5);
  // wall clock
  shape(ell(920, 860, 70, 70, 36), { fill: '#f4efe2', lw: 7 });
  const a = (t + clock) * .8; stroke([[920, 860], [920 + Math.cos(a) * 46, 860 + Math.sin(a) * 46]], 5); stroke([[920, 860], [920, 822]], 6);
}

// —— sock universe (magenta, lime) ——
export function sockWorld(t) {
  bands(['#c2186e', '#d92a84', '#ee4f9e', '#ff7cb8'], -900, 1250);
  fillOnly(rect(-1200, 1200, 3600, 1600), '#b8f03c', { boil: 0 });
  shape(spline([[-600, 1260], [100, 1150], [600, 1230], [1300, 1140], [1900, 1260], [1900, 2400], [-600, 2400]]), { fill: '#9bd62a', lw: 7 });
  // hanging socks on washing lines in the sky
  for (const [y0, ph] of [[180, 0], [420, 1.3]]) {
    stroke(spline([[-200, y0], [540, y0 + 60], [1300, y0]], false), 5);
    for (let i = 0; i < 6; i++) {
      const x = -60 + i * 230 + (ph * 60), y = y0 + 60 - Math.abs(x - 540) * .08 + 10;
      push(); translate(x, y); rotate(Math.sin(t * 2 + i + ph) * .12);
      shape(spline([[-14, 0], [14, 0], [16, 70], [40, 92], [34, 108], [-6, 100], [-16, 70]]), { fill: i % 2 ? '#ffffff' : '#b8f03c', lw: 5, shade: () => fillOnly(rect(-30, 20, 80, 16), i % 2 ? '#b8f03c' : '#ffffff', { boil: .3 }) });
      pop();
    }
  }
  // heart arch
  const hx = 540, hy = 900;
  shape(spline([[hx, hy + 120], [hx - 330, hy - 160], [hx - 240, hy - 400], [hx - 40, hy - 380], [hx, hy - 290], [hx + 40, hy - 380], [hx + 240, hy - 400], [hx + 330, hy - 160]]), { fill: '#ffd6ea', lw: 8 });
  shape(spline([[hx, hy + 40], [hx - 250, hy - 160], [hx - 190, hy - 320], [hx - 40, hy - 310], [hx, hy - 230], [hx + 40, hy - 310], [hx + 190, hy - 320], [hx + 250, hy - 160]]), { fill: '#ee4f9e', lw: 6 });
  stroke([[hx - 300, hy - 120], [hx - 330, 1300]], 10); stroke([[hx + 300, hy - 120], [hx + 330, 1300]], 10);
}
export function hearts(t, t0) {
  for (let i = 0; i < 7; i++) {
    const u = ((t - t0) * .35 + hash(i * 3)) % 1, x = 140 + hash(i) * 800 + Math.sin(t * 3 + i) * 20, y = 1200 - u * 900, s = 22 + hash(i + 1) * 18;
    push(); translate(x, y); scale(s / 30);
    shape(spline([[0, 26], [-30, 0], [-24, -22], [-6, -22], [0, -10], [6, -22], [24, -22], [30, 0]]), { fill: i % 2 ? '#ffffff' : '#b8f03c', lw: 5 });
    pop();
  }
}

// —— the machine-gun worlds: same framing, new palette each time ——
const MG = {
  roo: { sky: ['#ff7a1a', '#ff8f33', '#ffa64f', '#ffbd6e'], ground: '#1f2d5c', ground2: '#2b3c78', deco: '#1f2d5c', name: 'KÄNGURU-EBENE' },
  cake: { sky: ['#3c1678', '#4b1f94', '#5b2bb0', '#6d3ac8'], ground: '#e8b630', ground2: '#c99a1c', deco: '#ffe066', name: 'TORTEN-DIMENSION' },
  chair: { sky: ['#ff6f61', '#ff8576', '#ff9b8c', '#ffb1a3'], ground: '#fff1d6', ground2: '#f0dcb4', deco: '#fff1d6', name: 'KLAPPSTUHL-SEKTOR' },
};
export function mgWorld(kind, t) {
  const P = MG[kind];
  bands(P.sky, -900, 1300);
  fillOnly(rect(-1200, 1260, 3600, 1600), P.ground, { boil: 0 });
  shape(spline([[-600, 1300], [200, 1230], [800, 1290], [1700, 1220], [1700, 2400], [-600, 2400]]), { fill: P.ground2, lw: 7 });
  if (kind === 'roo') {   // a navy sun and cacti
    shape(ell(820, 420, 150, 150, 40), { fill: '#ffe0a8', lw: 7 });
    for (const [x, h] of [[120, 300], [960, 220]]) { shape(rr(x - 30, 1270 - h, 60, h, 30), { fill: P.deco, lw: 7 }); shape(noodle([x + 20, 1270 - h * .6], [x + 80, 1270 - h * .9], -20, 30, 26), { fill: P.deco, lw: 6 }); }
  } else if (kind === 'cake') {   // gold stars, a floating fork
    for (let i = 0; i < 9; i++) { const x = hash(i * 5) * 1080, y = 120 + hash(i * 7) * 800, r = 14 + 10 * Math.sin(t * 6 + i); shape([[x, y - r], [x + r * .3, y - r * .3], [x + r, y], [x + r * .3, y + r * .3], [x, y + r], [x - r * .3, y + r * .3], [x - r, y], [x - r * .3, y - r * .3]], { fill: P.deco, lw: 4 }); }
    push(); translate(880, 380 + Math.sin(t * 2) * 20); rotate(.5);
    shape(rr(-12, 0, 24, 200, 10), { fill: '#e9edf2', lw: 6 }); for (const fx of [-24, 0, 24]) shape(rr(fx - 6, -90, 12, 100, 6), { fill: '#e9edf2', lw: 5 });
    pop();
  } else {   // cream polka dots, a lonely umbrella
    for (let i = 0; i < 14; i++) dot(hash(i * 11) * 1080, 100 + hash(i * 13) * 1000, 18 + hash(i) * 14, 'rgba(255,241,214,.55)');
    stroke([[160, 1280], [160, 1000]], 8);
    shape([...arc(160, 1000, 150, 110, Math.PI, TAU, 24), [310, 1000], [10, 1000]], { fill: '#2bb673', lw: 7 });
  }
  return P.name;
}
