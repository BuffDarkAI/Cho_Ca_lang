// Plays the real game code without a browser: node check.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k in t ? t[k] : any(), set: () => true, apply: () => any() });
const els = {}, el = id => els[id] ||= { style: {}, setAttribute() {}, focus() {}, blur() {}, addEventListener() {}, getContext: any, clientWidth: 400, toDataURL: () => 'data:x' };
const saved = {}, on = {};
const game = (w, h) => new Function('document', 'window', 'matchMedia', 'localStorage', 'addEventListener', 'requestAnimationFrame', 'innerWidth', 'innerHeight', 'devicePixelRatio',
  src + ';return{S,step,draw,begin,drop,layout,THINGS,anger,toGecko,chat,SONGS,ajar,CUTS,hold:v=>{hold=v},sideways,tilt,view:()=>({W,H,ROAD})};')({ getElementById: el, createElement: () => el('made'), addEventListener() {} }, {}, () => ({ matches: false }), { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }, (n, f) => { on[n] = f; }, () => {}, w, h, 1);
const G = game(390, 844), { S } = G, dt = 1 / 60, fly = 0.33;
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
for (const n of [1, 6, 15, 30]) for (const side of [-1, 1]) {
  G.begin(); S.stack = Array.from({ length: n }, (_, i) => ({ k: Object.values(G.THINGS)[i % 13], dx: 0, squash: 0 })); S.zoom = 0.25; S.tilt = 0.7 * side; G.step(dt); const at = new Map(), t = () => S.bodies.map(b => [b, b.x, b.y]);
  while (S.mode === 'crash') { for (const [b, x, y] of t()) at.set(b, [x, y]); G.step(dt); for (const [b, x, y] of t()) assert(Math.hypot(x - at.get(b)[0], y - at.get(b)[1]) < 40, 'nobody jumps'); assert(S.t < 6); }
  assert(S.mode === 'over' && S.bodies.length === n && S.bodies.every(b => b.rest && Math.abs(Math.sin(2 * b.a)) < 0.05 && b.y < 36 && b.y > -50), 'everybody ends up lying on the road, on one side or another');
}

/** A steady pile with nothing new arriving, played for so many seconds; look() sees every step. */
function ride(names, seconds, look, start = {}) {
  G.begin(); S.stack = names.map(k => ({ k: G.THINGS[k], dx: 0, squash: 0 })); Object.assign(S, { wait: 1e9, holeAt: 1e9 }, start);
  for (let i = 0; i < seconds / dt; i++) { S.tilt = S.spin = 0; G.step(dt); look(i * dt); }
}
const all = Object.values(G.THINGS); for (const k of all) { assert(k.voice && ['say', 'eek', 'ick', 'mad'].every(c => k[c].length), k.name + ' has a voice and a line for every mood'); assert.equal(new Set(k.lines).size, k.lines.length); for (const l of k.lines) assert.equal(l.match(/.{1,17}(\s|$)/g).join(''), l, 'fits its bubble: ' + l); }
for (const k in G.CUTS) { assert.equal(G.CUTS[k].length, G.THINGS[k].lines.filter(l => l !== G.THINGS.tv.film[0]).length, 'voice.mp3 is out of step with the lines, run voices.cjs: ' + k); } let said = {}, was; ride(['uncle', 'granny', 'pig', 'fridge'], 240, () => { if (S.bubble && S.bubble !== was) { was = S.bubble; said[was.s.k.name] = (said[was.s.k.name] || 0) + 1; } }); assert(said.granny > 48 && said.granny > 60 / 100 * Object.values(said).reduce((a, b) => a + b), 'granny does most of the talking');
let road = 0, seen; ride(['bed', 'uncle', 'granny', 'buffalo'], 90, () => { S.rage = 9; if (S.plop?.rest && S.plop !== seen) { seen = S.plop; road++; } }); assert(S.stack.some(s => s.poo) && !S.stack[3].poo && S.stack.length === 4, 'droppings land on those below'); assert(road > 0, 'and on the road');
S.tilt = 0.7; G.step(dt); assert(S.mode === 'crash' && S.bodies.some(b => b.poo) && !S.plop, 'they stay on after the fall');
for (const [names, gone] of [[['bed', 'buffalo', 'fridge', 'cat'], 'fridge'], [['bed', 'pig', 'buffalo'], 'pig']]) { let once = false; ride(names, 5, () => { S.poo = 9; S.rage = 9; if (!once) { once = true; G.anger(S.stack.find(s => s.k.name === 'buffalo')); assert.equal(S.bubble.text, 'Bảo thằng nào tuổi 17?'); } }); assert.deepEqual(S.stack.map(s => s.k.name), names.filter(n => n !== gone)); assert(S.stack.every(s => !s.gap) && Number.isFinite(S.com), 'the rest drop into the gap'); }
const heard = []; ride(['bed', 'baby', 'granny', 'buffalo'], 22, () => { S.rage = S.skit ? 0.01 : 9; if (S.bubble && S.bubble !== was) { was = S.bubble; heard.push(was.text); } }); const ask = heard.indexOf('Bà ơi, kia là gì thế?'); assert(ask >= 0 && heard[ask + 1] === 'Thằn lằn bám kính đấy cháu!', 'the scene at the hotel is not interrupted: ' + heard);
heard.length = 0; ride(['uncle', 'granny'], 40, () => { if (S.bubble && S.bubble !== was) { was = S.bubble; heard.push(was.text); } }); const trick = heard.indexOf('Tao có mẹo đấy!'); assert(trick >= 0 && heard[trick + 1] === 'Mẹo gì thế, kể bà nghe!', 'granny wants to hear the trick: ' + heard);
const kinds = names => names.map(k => S.stack.find(s => s.k.name === k)); const first = (name, start) => { const s = kinds([name])[0]; if (!start.done) { start.done = true; G.chat(s, s.k.say[0]); } return s; };
let once = {}, shown = 0; heard.length = 0; ride(['bed', 'pig', 'tv'], 9, () => { shown += first('tv', once).show > 0; S.turn = 9; if (S.bubble && S.bubble !== was) { was = S.bubble; heard.push(was.text); } G.draw(); }); assert.deepEqual(heard.slice(0, 3), ['Ai xem phim heo không?', 'Ụt ịt, ụt ịt!', 'Éc éc!'], 'the film, then the pig'); assert(shown > 300 && !S.stack[2].show, 'the film ends');
once = {}; shown = 0; ride(['bed', 'uncle', 'fridge', 'hen'], 8, () => { shown = Math.max(shown, G.ajar(first('fridge', once))); S.turn = 9; G.draw(); }); assert(shown === 1 && !G.ajar(S.stack[2]), 'the fridge opens and shuts');
for (const l of G.THINGS.cat.lines) assert(/^((m[eéo]+|gừ)[ .,!]*)+$/i.test(l), 'a cat only meows and purrs: ' + l);
shown = 0; ride(['bed', 'cat', 'rice', 'hen'], 8, () => { shown += !!S.claw; G.draw(); }); assert(shown > 60 && !S.claw && S.stack[2].torn && S.stack.length === 4, 'the cat rips the sack above it'); S.tilt = 0.7; G.step(dt); assert(S.bodies.some(b => b.torn)); G.draw();
ride(['bed', 'rice', 'cat', 'hen'], 8, () => { assert(!S.claw, 'but not the one below'); });
for (const t of G.SONGS) { assert([t.kick, t.clap, t.hat, t.bass.split(' '), t.lead.split(' ')].every(l => l.length === 16), 'sixteen steps a bar'); assert(t.turn.length * 16 * t.pace < 11); } once = {}; const tunes = new Set(); for (let i = 0; i < 12; i++) { once = {}; ride(['bed', 'speaker'], 12, () => { first('speaker', once); S.turn = 9; if (S.song) tunes.add(S.song.tune); }); assert(!S.song, 'a song ends'); } assert(tunes.size > 2, 'not always the same song');
let butts = 0, size = 0; ride(['bed', 'buffalo', 'pig', 'fridge', 'hen', 'tree', 'rice', 'speaker'], 170, () => { if (S.stack.length < size) butts++; size = S.stack.length; }); assert(butts >= 1 && butts <= 4, 'the buffalo butts only now and then: ' + butts);
let cast = 0; for (let g = 0; g < 40; g++) { G.begin(); G.hold(true); while (S.mode === 'play' && !S.asked && S.t < 25) { S.tilt = S.spin = 0; if (S.hang && !S.hang.falling && S.hang.age > 0.5 && Math.abs(S.hang.x - G.layout().x) < 6) G.drop(); G.step(dt); } cast += S.asked; } assert(cast >= 36, 'the boy and granny are aboard when the hotel comes: ' + cast + '/40');
G.draw(); 
for (const [w, h] of [[844, 390], [667, 331], [1024, 768], [768, 1024], [1920, 1080]]) { // a phone on its side, tablets, a computer: the top of the pile and whoever comes next stay in the picture
  const L = game(w, h), Z = L.S; L.begin(); L.hold(true); let most = 0; const { W, H, ROAD } = L.view(); assert(Math.abs(W / H - w / h) < 0.02, 'the picture fills the screen');
  for (let i = 0; i < 120 * 60 && most < 25; i++) {
    if (Z.mode !== 'play') { L.begin(); L.hold(true); } Z.lean = Math.max(-1, Math.min(1, -(Z.tilt * 2.6 + Z.spin * 1.7 + Z.com / 105 * 0.6))); const c = Z.hang; if (c && !c.falling && c.age > 0.5 && Math.abs(c.x - L.layout().x) < 5) L.drop(); L.step(dt); most = Math.max(most, Z.stack.length);
    if (Z.mode === 'play' && Z.hang && !Z.hang.falling && Z.hang.age > 1) { const at = y => H - ROAD + (y + Z.lift) * Z.zoom, top = at(L.layout().y); assert(top > 60 && top < H - 40, `${w}x${h}: top of the pile at ${top}`); assert(at(Z.hang.y) > 20, `${w}x${h}: the next one is out of the picture`); }
  }
  assert(most >= 8, `${w}x${h}: played too little (${most})`);
}
for (const turn of [0, 90, -90, 270]) for (const back of [90, 60, 45, 30]) for (const a of [-40, -20, 0, 20, 40]) { // the phone as a steering wheel: held up (90) or leaned back, any side up
  const R = Math.PI / 180, c = Math.cos(turn * R), s = Math.sin(turn * R), right = Math.sin(back * R) * Math.sin(a * R), down = -Math.sin(back * R) * Math.cos(a * R), x = right * c + down * s, y = down * c - right * s;
  const got = G.sideways(Math.asin(-y) / R, Math.atan2(x, Math.cos(back * R)) / R, turn); if (back === 90) assert(Math.abs(got - a) < 0.01, 'held up, it is the angle of the wheel'); assert(Math.sign(Math.round(got)) === Math.sign(a) && Math.abs(got) >= Math.abs(a) * 0.7, `leaned back ${back}, turned ${a}: only ${got}`);
}
assert(G.sideways(0, 25) > 30 && G.sideways(0, -25) < -30, 'lying flat, it is tipped to one side'); // on a table or in bed
G.begin(); G.hold(false); G.tilt.live = true; for (const [deg, lean] of [[20, 0.5], [40, 1], [-60, -1]]) { G.tilt.now = deg; for (let i = 0; i < 40; i++) G.step(dt); assert(Math.abs(S.lean - lean) < 0.02, 'it takes a real swing to lean all the way'); } G.tilt.live = false;
console.log('ok');
