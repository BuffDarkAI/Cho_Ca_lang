// Plays the real game code without a browser: node check.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k in t ? t[k] : any(), set: () => true, apply: () => any() });
const els = {}, el = id => els[id] ||= { style: {}, setAttribute() {}, focus() {}, blur() {}, addEventListener() {}, getContext: any, clientWidth: 400, toDataURL: () => 'data:x' };
const saved = {}, on = {};
const G = new Function('document', 'window', 'matchMedia', 'localStorage', 'addEventListener', 'requestAnimationFrame', 'innerWidth', 'innerHeight', 'devicePixelRatio',
  src + ';return{S,step,draw,begin,drop,layout,THINGS,hold:v=>{hold=v}};')({ getElementById: el, createElement: () => el('made'), addEventListener() {} }, {}, () => ({ matches: false }), { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }, (n, f) => { on[n] = f; }, () => {}, 390, 844, 1);
const { S } = G, dt = 1 / 60, fly = 0.33;
/** One game by a made-up player: lag = reaction time in seconds, aim = how sloppy the drop is, steer = does it balance at all */
function play({ lag, aim, steer }) {
  G.begin(); G.hold(true); const seen = []; let want = null;
  while (S.mode === 'play' && S.t < 400) {
    seen.push([S.tilt, S.spin]); const [tilt, spin] = seen[Math.max(0, seen.length - 1 - Math.round(lag / dt))];
    S.lean = steer ? Math.max(-1, Math.min(1, -(tilt * 2.6 + spin * 1.7 + S.com / 105 * 0.6))) : 0;
    const h = S.hang; if (h && !h.falling) { want ??= (Math.random() + Math.random() - 1) * aim; const off = h.x - G.layout().x; if (Math.abs(off - want) < 5 && h.age > 0.5) { G.drop(); want = null; } }
    G.step(dt);
  }
  const n = S.count ?? S.stack.length; while (S.mode === 'crash') G.step(dt); if (S.t < 400) assert.equal(S.mode, 'over'); return n;
}
const series = p => { const r = Array.from({ length: 150 }, () => play(p)).sort((a, b) => a - b); return { thap: r[15], giua: r[75], cao: r[135] }; };
const lazy = series({ lag: 0, aim: 25, steer: false }), new_ = series({ lag: 0.38, aim: 34, steer: true }), ok = series({ lag: 0.25, aim: 22, steer: true }), pro = series({ lag: 0.17, aim: 9, steer: true });
console.log({ 'khong giu thang bang': lazy, 'moi choi': new_, 'choi quen': ok, 'cao thu': pro });
if (!process.argv.includes('--tune')) { assert(lazy.giua < new_.giua && new_.giua < ok.giua && ok.giua < pro.giua, 'better play carries more'); assert(new_.giua >= 4 && pro.cao < 80, 'a beginner gets going, and even the best falls'); }

G.begin(); for (let i = 0; i < 60 && !S.hang; i++) G.step(dt); S.hang.x = 0; const h = S.hang; h.falling = true; h.vy = 60; h.x = 200; while (S.hang) G.step(dt); assert.equal(S.stack.length, 0, 'a drop beside the bike does not count');
G.begin(); S.stack = Array.from({ length: 30 }, (_, i) => ({ k: Object.values(G.THINGS)[i % 13], dx: 0, squash: 0 })); S.zoom = 0.25; S.tilt = 0.7; do G.step(dt); while (S.mode === 'crash');
assert.equal(S.mode, 'over'); assert(S.bodies.length === 30 && S.bodies.every(b => b.rest && Math.cos(b.a) > 0.95 && Math.abs(b.x) < 190), 'after a fall everyone is sitting up and in the picture');
G.draw(); console.log('ok');
