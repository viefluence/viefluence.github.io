// chars.js — the cast of "Toaster-Exil": Ottokar (deadpan), Benno (panic), the toaster, and the extras
// Local coordinates, origin at the feet, y down. face = 1 looks right, -1 mirrors.
// eye / mouth / hand helpers adapted from the Lemo-Opuscar scifi-toon demo (MIT).
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';

export const PAL = {
  skinO: '#f1c7a1', skinOs: '#d6a37c', robe: '#6f7f2c', robeS: '#4f5c1c', tie: '#d9452b', tieS: '#a93220', shade: '#e8b630', shadeS: '#c08d1c', fringe: '#8c4f1d', slip: '#7b4a2d', brow: '#3a3340',
  knit: '#ff8f7a', knitS: '#e2685a', pom: '#fff1cf', pomS: '#e6cf9c', skinB: '#c98e62', skinBs: '#a76f47',
  toast: '#d8432f', toastS: '#a92f20', chrome: '#e9edf2', chromeS: '#b5bdc8', bread: '#e7b26a', breadS: '#c38a45', hair: '#ffd24a', hairS: '#e0a722',
  mouthIn: '#4a1a2a', tongue: '#e8637a', white: '#ffffff',
};

// —— face parts ——
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = PAL.skinO, closed = false, lw = 6, jitter = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: PAL.white, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
    }
  });
}
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) { stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw); return; }
  const h = o * mw * .62;
  const up = quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), dn = quad(rc, [cx, cy + h + sm * k * .6], lc, 14);
  shape([...up, ...dn], {
    fill: PAL.mouthIn, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + 6), PAL.white, { boil: .3 });
      fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), PAL.tongue, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 21, col = PAL.skinO, { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  stroke([[r * .2, -r * .15], [r * .75, -r * .45]], lw * .6);
  pop();
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });

// —— Ottokar: tall, olive bathrobe with a tie, a lampshade for a hat ——
// P: {x,y,s,face,sq,lean,lid,look,brow,mouth,blink,armF:{h,bend},armB, headTilt, twitch}
export function otto(P) {
  const f = P.face ?? 1;
  push(); translate(P.x, P.y); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  // hairy shins + slippers
  for (const sx of [-1, 1]) {
    const hip = [sx * 24, -150], ank = [sx * 30, -26];
    shape(noodle(hip, ank, sx * -4, 26, 22), { fill: PAL.skinO, lw: 7 });
    for (let k = 0; k < 4; k++) stroke([[ank[0] - 8 + k * 5, -100 + k * 14], [ank[0] - 2 + k * 5, -110 + k * 14]], 3);
    shape(spline([[ank[0] - 28, ank[1] + 26], [ank[0] - 24, ank[1] + 2], [ank[0] + 12, ank[1] - 2], [ank[0] + 44, ank[1] + 12], [ank[0] + 38, ank[1] + 28]]), { fill: PAL.slip, lw: 7 });
  }
  push(); rotate(P.lean ?? .04);
  const shB = [-56, -360], shF = [50, -358];
  const armB = P.armB || { h: [-20, 175], bend: -18 }, armF = P.armF || { h: [26, 172], bend: 18 };
  const drawArm = (sh, arm) => {
    const hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    shape(noodle(sh, hp, arm.bend ?? 0, 44, 36), { fill: PAL.robe, lw: 7 });
    const ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
    hand(hp[0] + Math.cos(ang) * 6, hp[1] + Math.sin(ang) * 6, ang, 20, PAL.skinO, { fist: !!arm.fist });
  };
  drawArm(shB, armB);
  // robe
  const robe = spline([[-30, -396], [-82, -372], [-96, -270], [-100, -132], [0, -120], [98, -130], [94, -240], [80, -350], [30, -396]]);
  shape(robe, {
    fill: PAL.robe, lw: 7, shade: () => {
      fillOnly(spline([[-120, -400], [-44, -380], [-60, -260], [-50, -110], [-130, -110]]), PAL.robeS, { boil: .4 });
      fillOnly([[-14, -396], [30, -396], [14, -280], [2, -280]], '#f4efe2', { boil: .4 });   // shirt V
    }
  });
  stroke([[-16, -396], [6, -280], [26, -130]], 6); stroke([[32, -396], [12, -280]], 6);
  // tie
  shape([[2, -392], [20, -392], [16, -372], [24, -300], [10, -282], [-2, -300], [6, -372]], { fill: PAL.tie, lw: 5, shade: () => fillOnly(rect(12, -400, 20, 130), PAL.tieS, { boil: .3 }) });
  // belt
  shape(spline([[-96, -236], [0, -228], [94, -240], [92, -216], [0, -204], [-98, -212]]), { fill: PAL.robeS, lw: 6 });
  shape(noodle([36, -220], [26, -166], 8, 16, 12), { fill: PAL.robeS, lw: 5 });
  shape(noodle([44, -220], [58, -170], -6, 16, 12), { fill: PAL.robeS, lw: 5 });
  // neck + head
  shape(noodle([12, -392], [22, -424], 4, 30, 30), { fill: PAL.skinO, lw: 6 });
  push(); translate(34, -500); rotate(P.headTilt ?? .06);
  head_otto(P);
  pop();
  drawArm(shF, armF);
  pop();
  pop();
}
function head_otto(P) {
  shape(ell(-66, 8, 16, 24, 18), { fill: PAL.skinO, lw: 6, shade: () => fillOnly(ell(-62, 10, 7, 12, 12), PAL.skinOs, { boil: .3 }) });
  // long face
  const HD = spline([[-10, -98], [50, -94], [80, -50], [84, 20], [78, 84], [48, 118], [4, 122], [-40, 100], [-72, 46], [-78, -24], [-54, -84]]);
  shape(HD, { fill: PAL.skinO, lw: 7, shade: () => fillOnly(spline([[-100, -20], [-60, -100], [-110, -110]]), PAL.skinOs, { boil: .3 }) });
  // lampshade hat with fringe
  const sh = [[-70, -70], [90, -78], [56, -176], [-30, -170]];
  shape(sh, { fill: PAL.shade, lw: 7, shade: () => { fillOnly([[30, -180], [100, -180], [100, -60], [60, -60]], PAL.shadeS, { boil: .3 }); for (let k = 0; k < 3; k++) stroke([[-56 + k * 4, -100 - k * 24], [82 - k * 9, -106 - k * 24]], 3, { line: PAL.shadeS }); } });
  for (let i = 0; i < 9; i++) { const x = -66 + i * 19, y = -72 - i * .9; shape(noodle([x, y], [x + 1, y + 20], 0, 7, 9), { fill: PAL.fringe, lw: 4 }); }
  dot(12, -178, 7);    // the bulb socket peeking out
  // eyes (touching), heavy lids
  const lid = P.blink ? 1 : clamp((P.lid ?? .5) + (P.twitch ? (Math.floor(P.twitch * 12) % 2 ? .18 : 0) : 0), 0, 1), look = P.look || [0, 0];
  eye(6, -14, 30, 33, { lid, look, pupil: 4.5 });
  eye(54, -16, 24, 29, { lid, look, pupil: 4 });
  for (const [ex, rx] of [[6, 24], [54, 18]]) stroke(arc(ex, 24, rx, 8, Math.PI * .15, Math.PI * .85, 10), 4);
  // two separate flat brows
  const br = P.brow ?? 0;
  stroke([[-22, -54 - br * 4], [26, -58 - br * 10]], 7); stroke([[36, -58 - br * 10], [76, -54 - br * 4]], 7);
  // nose: long, drooping
  shape(spline([[30, -14], [44, 30], [74, 54], [62, 70], [34, 62], [26, 44]]), { fill: PAL.skinO, lw: 6, shade: () => fillOnly(ell(60, 64, 14, 8, 12), PAL.skinOs, { boil: .3 }) });
  // moustache: thin and very straight
  shape([[8, 80], [84, 76], [80, 88], [12, 92]], { fill: PAL.brow, lw: 4 });
  const m = P.mouth || {};
  mouth(44, 102, 56, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.2, skew: m.skew || 0, lw: 6 });
}

// —— Benno: short and round, a knitted salmon onesie with a pompom hood ——
// P: {x,y,s,face,t,nerv,sq,lean,look,blink,brow,mouth,armF,armB,eyeS,sweat,headTilt,lid}
export function benno(P) {
  const f = P.face ?? 1, ner = P.nerv ?? 0;
  const jit = ner ? (hash(Math.floor((P.t || 0) * 12) * 3.3) - .5) * 8 * ner : 0;
  push(); translate(P.x + jit, P.y); scale((P.s ?? 1) * f, (P.s ?? 1) * (P.sq ?? 1));
  for (const sx of [-1, 1]) {   // stubby knitted feet
    shape(spline([[sx * 30 - 34, 0], [sx * 30 - 30, -34], [sx * 30 + 6, -40], [sx * 30 + 40, -20], [sx * 30 + 36, 0]]), { fill: PAL.knit, lw: 7, shade: () => fillOnly(rect(-200, -12, 400, 20), PAL.knitS, { boil: .3 }) });
  }
  push(); rotate(P.lean ?? 0);
  const shB = [-74, -190], shF = [70, -192];
  const armB = P.armB || { h: [-20, 80], bend: -16 }, armF = P.armF || { h: [20, 80], bend: 16 };
  const drawArm = (sh, arm) => {
    const hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    shape(noodle(sh, hp, arm.bend ?? 0, 34, 28), { fill: PAL.knit, lw: 7, shade: () => fillOnly(ell(hp[0], hp[1], 22, 22, 14), PAL.knitS, { boil: .3 }) });
    hand(hp[0], hp[1], Math.atan2(hp[1] - sh[1], hp[0] - sh[0]), 16, PAL.skinB, { fist: arm.fist });
  };
  drawArm(shB, armB);
  // round body with knit ribs
  const body = spline([[0, -240], [70, -226], [96, -150], [86, -60], [0, -28], [-86, -60], [-96, -150], [-70, -226]]);
  shape(body, {
    fill: PAL.knit, lw: 7, shade: () => {
      fillOnly(spline([[30, -250], [100, -230], [116, -150], [100, -40], [50, -40], [80, -150]]), PAL.knitS, { boil: .4 });
      for (let k = 0; k < 6; k++) stroke(arc(0, -190 + k * 26, 110, 14, Math.PI * .05, Math.PI * .95, 16), 3, { line: PAL.knitS });
    }
  });
  for (let k = 0; k < 3; k++) shape(ell(0, -170 + k * 40, 8, 8, 10), { fill: PAL.pom, lw: 4 });   // buttons
  // head in a hood
  push(); translate(0, -300); rotate(P.headTilt ?? 0);
  head_benno(P, ner);
  pop();
  drawArm(shF, armF);
  pop();
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-96, -420 + u * 40, 1); sweat(100, -400 + ((u + .5) % 1) * 40, .8); }
  pop();
}
function head_benno(P, ner) {
  // hood
  shape(spline([[0, -128], [86, -104], [118, -10], [96, 84], [0, 110], [-96, 84], [-118, -10], [-86, -104]]), { fill: PAL.knit, lw: 7, shade: () => fillOnly(ell(70, 0, 50, 110, 20), PAL.knitS, { boil: .3 }) });
  // pompom
  shape(spline([[0, -176], [26, -168], [34, -140], [18, -118], [-18, -118], [-34, -140], [-26, -168]]), { fill: PAL.pom, lw: 6, shade: () => fillOnly(ell(16, -140, 14, 22, 12), PAL.pomS, { boil: .3 }) });
  // face opening
  shape(ell(0, 6, 82, 82, 48), { fill: PAL.skinB, lw: 7, shade: () => fillOnly(ell(46, 30, 50, 66, 24), PAL.skinBs, { boil: .3 }) });
  const br = P.brow ?? 1;   // worried: inner ends up
  stroke([[-62, -34 + br * 2], [-20, -46 - br * 9]], 7); stroke([[62, -34 + br * 2], [20, -46 - br * 9]], 7);
  const look = P.look || [0, 0], shake = ner ? (hash(Math.floor((P.t || 0) * 24) * 1.7) - .5) * 3.4 * ner : 0;
  const es = P.eyeS ?? 1;
  eye(-30, -4, 32 * es, 36 * es, { lid: P.blink ? 1 : (P.lid ?? 0), look, pupil: 4, skin: PAL.skinB, jitter: shake });
  eye(30, -4, 32 * es, 36 * es, { lid: P.blink ? 1 : (P.lid ?? 0), look, pupil: 4, skin: PAL.skinB, jitter: shake });
  shape(ell(2, 38, 9, 8, 12), { fill: PAL.skinBs, lw: 5 });
  const m = P.mouth || {};
  mouth(0, 60, 40 * (m.s ?? 1), { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.6, skew: m.skew || 0, lw: 5 });
}

// —— the toaster (creature, non-verbal) ——
// o: {s, look, blink, hat, hair, t, lean, toast (0..1 pop height), sq, love}
export function toaster(x, y, o = {}) {
  const s = o.s ?? 1, t = o.t || 0;
  push(); translate(x, y); rotate(o.lean || 0); scale(s, s * (o.sq ?? 1));
  // toast popping out (behind the body)
  if (o.toast > 0) for (const sx of [-34, 34]) {
    const ty = -150 - o.toast * 240;
    push(); translate(sx, ty); rotate(o.toast * (sx > 0 ? .6 : -.4) * Math.min(1, o.toast * 2));
    shape(rr(-30, -46, 60, 92, 18), { fill: PAL.bread, lw: 6, shade: () => fillOnly(rr(-22, -38, 44, 76, 14), '#f3d49a', { boil: .3 }) });
    pop();
  }
  // tiny legs
  for (const sx of [-1, 1]) shape(noodle([sx * 46, -10], [sx * 52, 0], 0, 12, 12), { fill: INK, lw: 4 });
  // long golden hair behind
  if (o.hair) {
    const wv = Math.sin(t * 3) * 6;
    shape(spline([[-80, -150], [-120, -110], [-140, -10], [-110, 40], [-90, -20], [90, -20], [110, 40], [140, -10], [120, -110], [80, -150]]), { fill: PAL.hair, lw: 7, shade: () => { for (const hx of [-118, 118]) stroke(spline([[hx, -100], [hx + wv * .5, -40], [hx - wv * .3, 20]], false), 4, { line: PAL.hairS }); } });
  }
  // body
  shape(rr(-90, -150, 180, 150, 34), {
    fill: PAL.toast, lw: 7, shade: () => {
      fillOnly(rect(40, -160, 70, 170), PAL.toastS, { boil: .3 });
      fillOnly(rr(-74, -100, 148, 70, 14), PAL.chrome, { boil: .3 });
      fillOnly(rect(46, -100, 40, 70), PAL.chromeS, { boil: .3 });
    }
  });
  // slots
  for (const sx of [-34, 34]) shape(rr(sx - 26, -158, 52, 14, 6), { fill: '#3a2a2a', lw: 5 });
  // side lever
  shape(rr(88, -112, 24, 16, 5), { fill: INK, lw: 4 });
  // face on the chrome panel
  const look = o.look || [0, 0];
  if (o.blink) { stroke([[-46, -68], [-18, -68]], 6); stroke([[18, -68], [46, -68]], 6); }
  else { eye(-32, -68, 20, 22, { look, pupil: 4, lid: o.lid ?? 0, skin: PAL.chrome }); eye(32, -68, 20, 22, { look, pupil: 4, lid: o.lid ?? 0, skin: PAL.chrome }); }
  if (o.love) mouth(0, -42, 22, { o: 0, sm: .9, lw: 5 }); else mouth(0, -42, 22, { o: o.mo || 0, sm: o.sm ?? 0, lw: 5, teeth: false });
  // hair fringe on top (over the slots)
  if (o.hair) {
    shape(spline([[-96, -140], [-70, -186], [0, -200], [70, -186], [96, -140], [60, -156], [20, -140], [-20, -156], [-60, -140]]), { fill: PAL.hair, lw: 7, shade: () => fillOnly(ell(50, -170, 40, 18, 14), PAL.hairS, { boil: .3 }) });
    shape(spline([[-40, -196], [-20, -232], [10, -226], [-6, -206]]), { fill: PAL.hair, lw: 5 });   // a single proud curl
  }
  // top hat
  if (o.hat) {
    push(); translate(-24, -160); rotate(-.18);
    shape(rr(-48, -10, 96, 18, 8), { fill: '#2b2233', lw: 6 });
    shape(rr(-30, -86, 60, 80, 6), { fill: '#2b2233', lw: 6, shade: () => fillOnly(rect(-34, -34, 70, 14), '#ff4f9a', { boil: .3 }) });
    pop();
  }
  pop();
}

// —— the sock bride ——
export function sockBride(x, y, o = {}) {
  const s = o.s ?? 1, t = o.t || 0;
  push(); translate(x, y); rotate(o.lean || 0); scale(s);
  // sock: leg up, foot to the left
  const P = spline([[-40, -330], [40, -330], [44, -80], [30, -10], [-80, 0], [-120, -20], [-110, -60], [-40, -80]]);
  shape(P, {
    fill: '#ffffff', lw: 7, shade: () => {
      for (let k = 0; k < 5; k++) fillOnly(rect(-200, -320 + k * 52, 400, 24), '#b8f03c', { boil: .3 });
      fillOnly(ell(-110, -30, 36, 30, 16), '#b8f03c', { boil: .3 });   // toe cap
    }
  });
  shape(rr(-46, -346, 92, 26, 10), { fill: '#ffffff', lw: 6 });   // cuff
  // veil
  const wv = Math.sin(t * 2.4) * 8;
  shape(spline([[-30, -350], [30, -356], [70, -300], [90 + wv, -170], [60 + wv, -150], [20, -250], [-30, -290]]), { fill: 'rgba(255,255,255,.72)', lw: 5 });
  for (let i = 0; i < 5; i++) dot(-26 + i * 13, -352 - Math.sin(i) * 3, 6, '#ffe066');   // tiara
  // face
  const look = o.look || [-1, 0];
  if (o.blink) { stroke([[-30, -250], [-8, -250]], 6); stroke([[6, -250], [28, -250]], 6); }
  else { eye(-18, -250, 16, 20, { look, pupil: 4 }); eye(18, -250, 16, 20, { look, pupil: 4 }); }
  for (const ex of [-18, 18]) for (let k = 0; k < 3; k++) stroke([[ex - 10 + k * 9, -272], [ex - 13 + k * 9, -282]], 3);   // lashes
  mouth(0, -210, 22, { o: 0, sm: .9, lw: 5 });
  shape(ell(-36, -222, 10, 6, 10), { fill: '#ff8fb8', lw: 0, stroke: false }); shape(ell(36, -222, 10, 6, 10), { fill: '#ff8fb8', stroke: false });
  pop();
}

// —— the fridge mayor ——
export function fridge(x, y, o = {}) {
  const s = o.s ?? 1;
  push(); translate(x, y); scale(s);
  shape(rr(-110, -560, 220, 560, 26), { fill: '#efe6cf', lw: 7, shade: () => { fillOnly(rect(60, -580, 70, 600), '#d6caa9', { boil: .3 }); } });
  stroke([[-110, -380], [110, -380]], 6);   // door split
  shape(rr(78, -350, 16, 120, 6), { fill: '#b9b2a0', lw: 5 }); shape(rr(78, -540, 16, 120, 6), { fill: '#b9b2a0', lw: 5 });
  // face on the freezer door
  const look = o.look || [-.6, 0];
  if (o.blink) { stroke([[-62, -470], [-26, -470]], 6); stroke([[6, -470], [42, -470]], 6); }
  else { eye(-44, -470, 22, 26, { look, pupil: 4, lid: .45, skin: '#efe6cf' }); eye(24, -470, 22, 26, { look, pupil: 4, lid: .45, skin: '#efe6cf' }); }
  shape(spline([[-70, -420], [-20, -432], [-10, -424], [0, -432], [50, -420], [30, -408], [-10, -414], [-50, -408]]), { fill: '#3a3340', lw: 4 });   // walrus moustache
  // mayor's sash (diagonal) + medal
  shape([[-110, -360], [-70, -380], [110, -120], [110, -70]], { fill: '#d9452b', lw: 6, shade: () => fillOnly([[-110, -340], [-80, -356], [110, -100], [110, -86]], '#f2c14e', { boil: .3 }) });
  text('BÜRGERMEISTER', 0, -230, { font: '800 22px "Baloo 2"', fill: '#fff', rot: .96 });
  stroke(spline([[-60, -380], [0, -330], [60, -380]], false), 5, { line: '#e8b630' });
  shape(ell(0, -316, 24, 24, 20), { fill: '#f2c14e', lw: 5 }); text('1', 0, -314, { font: '800 26px "Baloo 2"', fill: INK });
  if (o.glint) { const r = 30 * o.glint; shape([[30, -346 - r], [36, -352], [30 + r, -346], [36, -340], [30, -346 + r], [24, -340], [30 - r, -346], [24, -352]], { fill: '#fffbe0', lw: 4 }); }
  // magnets
  shape(ell(-60, -200, 16, 16, 12), { fill: '#3b6fd6', lw: 4 }); shape(rr(-30, -150, 40, 30, 6), { fill: '#2bb673', lw: 4 });
  pop();
}

// —— kangaroo, cake, folding chair ——
export function cake(x, y, s = 1, t = 0) {
  push(); translate(x, y); scale(s);
  shape(rr(-80, -60, 160, 60, 12), { fill: '#ff9ecb', lw: 6, shade: () => fillOnly(rect(40, -70, 60, 80), '#e57aa8', { boil: .3 }) });
  shape(rr(-60, -110, 120, 54, 12), { fill: '#fff3d6', lw: 6, shade: () => fillOnly(rect(30, -120, 40, 70), '#ead8b0', { boil: .3 }) });
  for (let i = 0; i < 5; i++) shape(spline([[-76 + i * 34, -60], [-62 + i * 34, -60], [-66 + i * 34, -40], [-70 + i * 34, -38]]), { fill: '#fff3d6', lw: 4 });   // icing drips
  for (const cx of [-30, 0, 30]) {
    shape(rr(cx - 6, -150, 12, 42, 4), { fill: '#ffe066', lw: 4 });
    const fl = 1 + .18 * Math.sin(Math.floor(t * 12) * 2.1 + cx);
    shape(spline([[cx, -152 - 30 * fl], [cx + 9, -164], [cx, -152], [cx - 9, -164]]), { fill: '#ff8a2a', lw: 4 });
  }
  shape(ell(0, -110, 10, 10, 10), { fill: '#d9452b', lw: 4 });   // cherry
  pop();
}
export function chair(x, y, s = 1) {
  push(); translate(x, y); scale(s);
  stroke([[-70, 0], [50, -150]], 9); stroke([[60, 0], [-40, -150]], 9);   // crossed legs
  stroke([[-40, -150], [-50, -300]], 9);   // back post
  shape([[-100, -160], [90, -160], [80, -136], [-96, -136]], { fill: '#6f8fd6', lw: 6 });   // seat
  shape([[-70, -300], [-40, -302], [-34, -220], [-60, -218]], { fill: '#6f8fd6', lw: 6 });   // back slat
  pop();
}
// pose: {s, look, blink, armsHold (0..1), sit (0..1), t, ear}
export function kangaroo(x, y, o = {}) {
  const s = o.s ?? 1, t = o.t || 0, sit = o.sit || 0;
  push(); translate(x, y); scale(s);
  const fur = '#c98a4b', furS = '#a86d34', belly = '#f0d2a2';
  // tail
  shape(noodle([40, -120], [190, -6], -30, 56, 18), { fill: fur, lw: 7 });
  // big feet
  shape(spline([[-30, -30], [80, -18], [110, 0], [-40, 0]]), { fill: fur, lw: 7 });
  // body (pear)
  const by = sit * 40;
  shape(spline([[0, -460 + by], [70, -420 + by], [100, -250], [110, -110], [60, -30], [-60, -30], [-100, -110], [-80, -260], [-50, -420 + by]]), {
    fill: fur, lw: 7, shade: () => { fillOnly(spline([[20, -360 + by], [70, -260], [70, -80], [-20, -60], [-40, -260]]), belly, { boil: .3 }); fillOnly(ell(110, -200, 40, 200, 16), furS, { boil: .3 }); }
  });
  stroke(arc(10, -150, 50, 26, Math.PI * .1, Math.PI * .9, 12), 5);   // pouch
  // head
  push(); translate(-20, -480 + by); rotate(-.08 + Math.sin(t * 2) * .03);
  for (const [ex, ang] of [[-34, -.3], [20, .25]]) { push(); translate(ex, -50); rotate(ang + (o.ear || 0) * Math.sin(t * 14) * .15); shape(spline([[-18, 0], [-10, -90], [0, -110], [12, -90], [18, 0]]), { fill: fur, lw: 6, shade: () => fillOnly(spline([[-6, -10], [0, -86], [6, -10]]), '#f3b2a0', { boil: .3 }) }); pop(); }
  shape(spline([[-60, -50], [20, -64], [60, -30], [120, -6], [124, 24], [80, 40], [0, 50], [-56, 20]]), { fill: fur, lw: 7 });
  dot(124, 6, 12);
  const look = o.look || [.3, 0];
  if (o.blink) { stroke([[-34, -14], [-6, -14]], 6); stroke([[6, -16], [34, -16]], 6); }
  else { eye(-20, -14, 18, 22, { look, pupil: 4, lid: .4, skin: fur }); eye(20, -16, 16, 20, { look, pupil: 4, lid: .4, skin: fur }); }
  mouth(80, 30, 30, { o: 0, sm: -.3, lw: 5 });
  pop();
  // short arms (holding a cake at the chest when armsHold > 0)
  const hy = -300 + by + (o.armsHold || 0) * 45;
  for (const sx of [-1, 1]) shape(noodle([sx * 50, -360 + by], [sx * 26 + 10, hy], sx * 10, 26, 20), { fill: fur, lw: 6 });
  pop();
}
