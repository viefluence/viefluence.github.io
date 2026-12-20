// Toaster-Exil — Sci-Fi Sitcom Toon, 1080×1920, 24 fps
import { clamp, lerp, seg, ss, eo, ei, back, hash, TAU } from '/core/lib.js';
import { W, H, INK, init, frame, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, dot, text, screenRect, reset } from './toon.js';
import { otto, benno, toaster, sockBride, fridge, kangaroo, cake, chair, PAL } from './chars.js';
import * as Wd from './worlds.js';

init(document.getElementById('c'));
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const vdur = id => DURS[id] ?? LINE[id].text.length * .07;
const q = t => Math.floor(t * 12 + 1e-6) / 12;   // characters on twos

// ———————————— timeline (single source of truth) ————————————
export const DUR = 24.8;
export const VO = { L1: .45, L2: 3.12, L3: 4.2, L4: 7.15, L5: 10.4, L6: 12.3, L7: 15.1, L8: 16.82, L9: 18.15, L10: 20.6 };
const SHOTS = [[0, 3.05, 'open'], [3.05, 4.12, 'bennoCU1'], [4.12, 6.85, 'ottoCU'], [6.85, 10.25, 'socks'], [10.25, 12.1, 'bennoCU2'], [12.1, 15.0, 'mayor'],
  [15.0, 16.75, 'roo'], [16.75, 18.08, 'cake'], [18.08, 19.7, 'chair'], [19.7, DUR, 'end']];
const WIPES = [[6.85, .32], [15.0, .22], [16.75, .16], [18.08, .16], [19.7, .22]];
const TAGS = [[.15, 2.9, 'LABOR', 'Erde-7, Küche', '#2f4334', '#d8f0b8'], [6.98, 9.9, 'SOCKENUNIVERSUM', 'Dimension 44', '#5a0a35', '#ffd6ea'],
  [15.06, 16.7, 'KÄNGURU-EBENE', '', '#1f2d5c', '#ffbd6e'], [16.82, 18.04, 'TORTEN-DIMENSION', '', '#2a0e55', '#ffe066'], [18.14, 19.66, 'KLAPPSTUHL-SEKTOR', '', '#7a2a22', '#fff1d6'],
  [19.85, 21.8, 'LABOR', 'wieder da. leider.', '#2f4334', '#d8f0b8']];
const T = { sock: [.35, .85], sockOff: [3.08, 3.45], rush: 6.45, kiss: 8.75, handsUp: 10.3, fehler: 11.12, whip: [12.1, 12.3], present: 13.3, glint: 13.95,
  spit: [19.8, 20.15], close: [20.35, 20.7], pling: 23.85, twitch: [23.05, 23.4], silence: 19.7 };
// music cues: first beat is the cut
export const CUES = [{ name: 'theme', t0: 0, t1: 6.85 }, { name: 'polka', t0: 6.85, t1: 10.25 }, { name: 'themeLow', t0: 12.1, t1: 15.0 },
  { name: 'sting1', t0: 15.0, t1: 16.75 }, { name: 'sting2', t0: 16.75, t1: 18.08 }, { name: 'sting3', t0: 18.08, t1: 19.7 }];

const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

// lip sync
function talk(who, t) {
  const tq = q(t);
  for (const [id, t0] of Object.entries(VO)) {
    const L = LINE[id]; if (L.who !== who) continue;
    if (tq >= t0 && tq < t0 + vdur(id)) {
      const k = Math.floor((tq - t0) * 24), lp = LIPS[id];
      const o = lp ? (lp.o[k] ?? 0) : .5, b = lp ? (lp.b[k] ?? .5) : .5;
      return { o, w: .8 + .45 * b - .2 * o, talking: true };
    }
  }
  return { o: 0, w: 1, talking: false };
}
const blinkAt = (t, list, d = .12) => list.some(b => t >= b && t < b + d);
function cam(cx, cy, z, shake = 0, t = 0) {
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  scale(z); translate(-cx, -cy);
}
const landSq = (t, tl) => { const u = t - tl; if (u < 0 || u > .5) return 1; return 1 - .22 * Math.exp(-u * 9) * Math.cos(u * 30); };
const arcPos = (t, t0, t1, a, b, h) => { const u = clamp((t - t0) / (t1 - t0)); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * h]; };

// —— cast defaults ——
const FL = Wd.FLOOR, BX = 330, OX = 790, PX = 210, PY = 760, PR = 165;
function O(t, o = {}) {
  const m = talk('OTTO', t), tq = q(t);
  return { x: OX, y: FL, s: 1.1, face: -1, lid: .52, look: [.6, 0], mouth: { o: m.o, w: m.w, sm: -.2 }, sq: 1 + .008 * Math.sin(tq * 2.3), headTilt: .06 + (m.talking ? (m.o - .3) * .06 : 0), ...o };
}
function B(t, o = {}) {
  const m = talk('BENNO', t), tq = q(t);
  return { x: BX, y: FL, s: 1.05, face: 1, t, nerv: .35, look: [.7, -.2], mouth: { o: m.o * 1.2, w: m.w, sm: -.6 }, sq: 1 + .012 * Math.sin(tq * 3.1),
    headTilt: m.talking ? (m.o - .3) * .1 : Math.sin(tq * 1.7) * .03, blink: blinkAt(tq, [1.9, 5.0, 13.0, 21.2]), ...o };
}
function sockProp(x, y, a, s = 1) {
  push(); translate(x, y); rotate(a); scale(s);
  shape([[-20, -60], [20, -60], [22, 20], [56, 42], [48, 64], [-6, 56], [-22, 22]], { fill: '#ffffff', lw: 6, shade: () => { fillOnly(rect(-40, -40, 120, 18), '#b8f03c', { boil: .3 }); fillOnly(rect(-40, 0, 120, 18), '#b8f03c', { boil: .3 }); } });
  pop();
}

// ———————————— shots ————————————
const SH = {};
SH.open = (t, tq) => {
  const u = ss(seg(t, 0, 3.05));
  cam(lerp(560, 570, u), lerp(1130, 1160, u), lerp(1.28, 1.36, u));
  Wd.lab(t);
  Wd.portal(PX, PY, PR, t, { open: 1 });
  const hit = t >= T.sock[1];
  const flail = hit ? Math.sin(tq * 26) : 0;
  benno(B(t, {
    nerv: hit ? 1 : .3, look: hit ? [0, 0] : [-.8, -.7], eyeS: hit ? 1.15 : 1, mouth: { o: hit ? .55 : 0, sm: -1, s: 1.2 },
    armF: hit ? { h: [40 + flail * 20, -150], bend: 20 } : undefined, armB: hit ? { h: [-50 - flail * 20, -140], bend: -20 } : undefined, sq: landSq(t, T.sock[1]),
  }));
  otto(O(t, { look: hit ? [.9, .2] : [.5, -.3], blink: blinkAt(tq, [2.25]) }));
  // the sock flies out and slaps Benno's face
  const face = [BX, FL - 294 * 1.05];
  if (t >= T.sock[0] && t < T.sock[1]) { const p = arcPos(t, T.sock[0], T.sock[1], [PX, PY], face, 60); sockProp(p[0], p[1], t * 14, .9); }
  else if (hit) sockProp(face[0] + Math.sin(tq * 9) * 4, face[1] + 10, .15, 1.15);
  Wd.washScreen(g, W, H, .07);
};
SH.bennoCU1 = (t, tq) => {
  const sh = t > 3.15 && t < 3.42 ? 16 : 0;
  cam(BX, 1150, 2.3, sh, t);
  Wd.lab(t);
  Wd.portal(PX, PY, PR, t);
  benno(B(t, { nerv: .9, look: [.6, 0], eyeS: 1.2, brow: 1.6, mouth: { ...talk('BENNO', t), o: talk('BENNO', t).o * 1.6, s: 1.3, sm: -1 } }));
  const face = [BX, FL - 294 * 1.05], u = ei(seg(t, T.sockOff[0], T.sockOff[1]));
  if (u < 1) sockProp(face[0] + u * 30, face[1] + 10 + u * 420, .15 + u * 1.2, 1.15);
  Wd.washScreen(g, W, H, .07);
};
SH.ottoCU = (t, tq) => {
  const r = ei(seg(t, T.rush, 6.85));
  cam(745 - r * 260, 990 - r * 120, 2.2 * (1 + r * 2.5));
  Wd.lab(t);
  Wd.portal(PX, PY, PR, t);
  benno(B(t));
  otto(O(t, { look: t > 6.2 ? [1, -.3] : [.15, 0], lid: .56, blink: blinkAt(tq, [5.35]) }));
  Wd.washScreen(g, W, H, .07 + r * .3);
};
SH.socks = (t, tq) => {
  const u = eo(seg(t, 6.85, 10.25));
  cam(560, lerp(1150, 1090, u), lerp(1.75, 1.42, u));
  Wd.sockWorld(t);
  const k = ss(seg(t, T.kiss, T.kiss + .3)) * (1 - ss(seg(t, 9.6, 9.9)));
  toaster(420 + k * 40, 1330, { s: 1.0, hat: true, look: [1, -.3], love: true, t, lean: k * .18, blink: blinkAt(tq, [7.9]) });
  sockBride(700 - k * 30, 1330, { s: .95, look: [-1, .1], t, lean: -k * .15, blink: blinkAt(tq, [8.2]) });
  Wd.hearts(t, 6.85);
  if (t > T.kiss + .2) for (let i = 0; i < 5; i++) {   // a burst of tiny hearts at the kiss
    const a = i / 5 * TAU - Math.PI / 2, d = 60 + (t - T.kiss) * 160;
    if (d > 400) break;
    push(); translate(560 + Math.cos(a) * d, 1000 + Math.sin(a) * d); scale(.8);
    shape(spline([[0, 26], [-30, 0], [-24, -22], [-6, -22], [0, -10], [6, -22], [24, -22], [30, 0]]), { fill: '#ffffff', lw: 5 }); pop();
  }
};
SH.bennoCU2 = (t, tq) => {
  const sh = t > T.fehler && t < T.fehler + .34 ? 18 : 0;
  cam(BX + 20, 1080, 1.9, sh, t);
  Wd.lab(t);
  const ant = seg(t, 10.25, T.handsUp), up = back(seg(t, T.handsUp, T.handsUp + .2), 1.6);
  const m = talk('BENNO', t);
  benno(B(t, {
    nerv: 1, look: [0, 0], eyeS: 1.25, brow: 1.8, sq: 1 - .08 * Math.sin(ant * Math.PI) + (t > T.handsUp ? .04 * (1 - up) : 0),
    armF: { h: [lerp(20, 70, up), lerp(80, -170, up)], bend: 20 }, armB: { h: [lerp(-20, -80, up), lerp(80, -165, up)], bend: -20 },
    mouth: { o: m.o * 1.8, w: m.w, sm: -1, s: 1.4 }, sweat: t * 1.5,
  }));
};
SH.mayor = (t, tq) => {
  const w = ei(seg(t, T.whip[0], T.whip[1]));
  cam(lerp(BX, 720, w), lerp(1080, 1110, w), lerp(1.9, 1.32, w));
  Wd.lab(t);
  if (w < .5) benno(B(t, { x: BX, nerv: .8, armF: { h: [70, -170], bend: 20 }, armB: { h: [-80, -165], bend: -20 }, look: [.7, 0], eyeS: 1.15 }));
  const p = back(seg(t, T.present, T.present + .25), 1.4);
  fridge(905, FL, { s: 1.02, look: [-.7, .1], blink: blinkAt(tq, [13.15, 14.5]), glint: env1(t, T.glint, .35) });
  otto(O(t, { x: 600, face: 1, look: [-.4, 0], armF: { h: [lerp(26, 150, p), lerp(172, 30, p)], bend: lerp(18, -10, p) }, blink: blinkAt(tq, [12.7]) }));
  if (w < 1 && w > 0) { reset(); g.globalAlpha = .5 * Math.sin(w * Math.PI); for (let i = 0; i < 18; i++) { const y = hash(i) * H; stroke([[0, y], [W, y]], 4 + hash(i + 3) * 10, { line: '#f4efe2', boil: 0 }); } g.globalAlpha = 1; }
};
const env1 = (t, t0, d) => (t < t0 || t > t0 + d) ? 0 : Math.sin((t - t0) / d * Math.PI);
function mgShot(kind, t, tq, { holding = false, chairX = null } = {}) {
  cam(540, 1060, 1.22);
  Wd.mgWorld(kind, t);
  const ky = 1340;
  if (chairX != null) {
    const cx = chairX;
    for (let i = 0; i < 4; i++) stroke([[cx + 180 + i * 10, 1180 + i * 40], [cx + 300 + i * 30, 1180 + i * 40]], 6, { line: 'rgba(255,255,255,.8)' });   // speed lines
    chair(cx, ky, 1.25);
    kangaroo(cx - 10, ky - 175, { s: .82, sit: 1, t, armsHold: 1, look: [.2, 0], blink: blinkAt(tq, [18.9]) });
    cake(cx + 2, ky - 175 - 150, .8, t);
  } else {
    kangaroo(500, ky, { s: .95, t, armsHold: holding ? 1 : 0, ear: 1, look: [.3, .1], blink: blinkAt(tq, [15.8, 17.5]) });
    if (holding) cake(512, ky - 215, .95, t);
  }
}
SH.roo = (t, tq) => mgShot('roo', t, tq);
SH.cake = (t, tq) => mgShot('cake', t, tq, { holding: true });
SH.chair = (t, tq) => mgShot('chair', t, tq, { chairX: lerp(720, 380, eo(seg(t, 18.08, 19.4))) });
SH.end = (t, tq) => {
  const u = ss(seg(t, 20.2, DUR));
  cam(lerp(560, 560, u), lerp(1150, 1250, u), lerp(1.3, 1.5, u));
  Wd.lab(t);
  const op = 1 - ei(seg(t, T.close[0], T.close[1]));
  Wd.portal(PX, PY, PR, t, { open: op });
  const landed = t >= T.spit[1];
  const pop_ = t >= T.pling ? eo(seg(t, T.pling, T.pling + .25)) : 0;
  const flinch = t >= T.pling + .05 ? back(seg(t, T.pling + .05, T.pling + .25), 2) * (1 - seg(t, T.pling + .6, T.pling + .9)) : 0;
  const tw = (t > T.twitch[0] && t < T.twitch[0] + .1) || (t > T.twitch[1] && t < T.twitch[1] + .1);
  benno(B(t, { nerv: .25 + flinch * .8, look: landed ? [.9, .7] : [-.8, -.7], eyeS: 1 + flinch * .25, lid: tw ? .35 : 0, mouth: { o: landed ? .18 : .4, sm: -1, s: 1.1 }, sq: 1 + flinch * .08, y: FL - flinch * 60 }));
  otto(O(t, { look: t > 21.6 ? [0, 0] : [.9, .5], lid: .55, blink: blinkAt(tq, [21.3]) }));
  // the toaster comes back, with hair
  if (t >= T.spit[0]) {
    const p = landed ? [565, FL] : arcPos(t, T.spit[0], T.spit[1], [PX, PY + 60], [565, FL], 160);
    toaster(p[0], p[1], { s: .9, hair: true, t, lean: landed ? 0 : (t - T.spit[0]) * 9, sq: landSq(t, T.spit[1]), look: t > 22.0 ? [0, 0] : [-.8, -.3], blink: blinkAt(tq, [21.5, 22.7]), toast: pop_ });
  }
  if (op > 0) Wd.washScreen(g, W, H, .07 * op);
};

// ———————————— screen layer ————————————
function wipe(t) {
  for (const [tc, hw] of WIPES) {
    const d = Math.abs(t - tc); if (d > hw) continue;
    const u = 1 - d / hw, R = 1300 * Math.pow(u, .6);
    reset(); Wd.portal(W / 2, H / 2, R, t, { open: 1, sx: 1, spin: 2.4 });
    if (d < .03) screenRect('#e0fdff', .7);
  }
}
function tag(t) {
  for (const [a, b, id, desc, bg, fg] of TAGS) {
    if (t < a || t >= b) continue;
    const u = t - a, n = Math.floor(u * (b - a < 1.6 ? 90 : 36)), s1 = id.slice(0, n), s2 = desc.slice(0, Math.max(0, n - id.length));
    reset();
    const pp = back(seg(t, a, a + .18), 2.2);
    push(); translate(54, 96); scale(pp);
    g.font = '400 56px VT323'; const w1 = Math.max(g.measureText('▶ ' + id).width, g.measureText(desc).width * 40 / 56) + 60;
    shape(rr(0, 0, Math.max(300, w1), desc ? 116 : 76, 12), { fill: bg, lw: 7 });
    text('▶ ' + s1 + (n < id.length && Math.floor(t * 6) % 2 ? '█' : ''), 22, 38, { font: '400 56px VT323', fill: fg, align: 'left' });
    if (desc) text(s2, 24, 86, { font: '400 40px VT323', fill: fg, align: 'left' });
    pop();
  }
}
const WHO_COL = { OTTO: PAL.robe, BENNO: PAL.knitS }, WHO_NAME = { OTTO: 'OTTOKAR', BENNO: 'BENNO' };
const CUTS = SHOTS.map(s => s[0]).filter(x => x > 0);
export const SUBS = Object.entries(VO).map(([id, t0]) => {
  const L = LINE[id], d = vdur(id);
  let t1 = t0 + Math.max(d + .35, .9 + L.text.length / 17);
  const cut = CUTS.find(c => c > t0 + .1); if (cut && t1 > cut) t1 = Math.max(cut - .02, t0 + d + .2);
  return { id, t0, t1, who: L.who, text: L.text };
});
const FS = 62, MAXW = 900;
function wrapSub(str) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = `800 ${FS}px "Baloo 2"`;
  if (g.measureText(str).width < MAXW) return [str];
  const mid = str.length / 2; let best = -1;
  for (let i = 0; i < str.length; i++) if (str[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return [str.slice(0, best), str.slice(best + 1)];
}
function subs(t) {
  const act = SUBS.filter(s => t >= s.t0 && t < s.t1).slice(-1);
  for (const s of act) {
    const lines = wrapSub(s.text), pp = back(seg(t, s.t0, s.t0 + .12), 2);
    const y0 = H - 250 - (lines.length - 1) * 78;
    reset();
    g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 30px "Baloo 2"'; const nw = g.measureText(WHO_NAME[s.who]).width + 40;
    push(); translate(W / 2, y0 - 74); scale(pp);
    shape(rr(-nw / 2, -24, nw, 48, 16), { fill: WHO_COL[s.who], lw: 5 });
    text(WHO_NAME[s.who], 0, 3, { font: '800 30px "Baloo 2"', fill: '#fff' });
    pop();
    lines.forEach((l, k) => text(l, W / 2, y0 + k * 78, { font: `800 ${FS}px "Baloo 2"`, fill: '#fff', outlineW: 13 }));
  }
}

function render(t) {
  frame(t);
  screenRect('#000');
  const [, , name] = shotAt(t);
  SH[name](t, q(t));
  wipe(t);
  tag(t);
  subs(t);
}

// ———————————— sound events ————————————
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const [id, t0] of Object.entries(VO)) add('vo', t0, { id, who: LINE[id].who });
  for (const c of CUES) add('cue', c.t0, c);
  for (const [a, b, n] of SHOTS) add('shot', a, { name: n, d: +(b - a).toFixed(3) });
  add('portalHum', 0, { d: 6.85 });
  add('whoosh', T.sock[0]); add('slap', T.sock[1]); add('squeak', T.sock[1] + .12, { v: .6 });
  add('slide', T.sockOff[0], { v: .6 }); add('thud', T.sockOff[1], { v: .4 });
  add('riser', T.rush, { d: .4 });
  for (const [tc] of WIPES) add('portalWhoosh', tc - .18);
  add('bell', 7.0); add('bell', T.kiss + .2, { v: .7 }); add('boing', 9.9, { v: .5 });
  add('cloth', T.handsUp); add('rumble', T.fehler, { d: .35 });
  add('whip', T.whip[0]); add('ding', T.glint, { v: .6 }); add('blip', 13.15, { v: .5 }); add('cloth', T.present, { v: .6 });
  add('boing', 15.25, { v: .6 }); add('kazoo', 16.0); add('squish', 17.0, { v: .6 }); add('slideWhistle', 18.15, { d: 1.2 }); add('squeak', 18.4, { v: .5 });
  add('portalHum', 19.7, { d: .7, v: .7 }); add('pop', T.spit[0]); add('thud', T.spit[1]); add('boing', T.spit[1] + .02, { v: .4 }); add('portalClose', T.close[0]);
  add('blip', 21.5, { v: .35 }); add('blip', 22.7, { v: .35 }); add('tic', T.twitch[0]); add('tic', T.twitch[1]);
  add('pling', T.pling); add('squeak', T.pling + .08, { v: .7 });
  add('silence', T.silence);
  for (const s of SUBS) add('sub', s.t0, { t1: +s.t1.toFixed(3), text: s.text });
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render; window.DUR = DUR; window.EV = events(); window.SUBS = SUBS;
window.TEXTS = t => SUBS.filter(s => t >= s.t0 && t < s.t1).map(s => ({ id: s.id, text: s.text, x0: 90, y0: H - 330, x1: W - 90, y1: H - 160 }));
for (const f of [`800 ${FS}px "Baloo 2"`, '400 40px VT323']) await document.fonts.load(f);
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '1.5'));
window.READY = true;
