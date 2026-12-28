// Plays the real game code without a browser: node check.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 1 : k in t ? t[k] : any(), set: () => true, apply: () => any() });
const els = {}, el = id => els[id] ||= { style: { setProperty() {} }, setAttribute() {}, classList: { toggle() {} }, focus() {}, blur() {}, addEventListener() {}, getContext: any, clientWidth: 400, toDataURL: () => 'data:x' };
const saved = {}, on = {};
const game = (w, h) => new Function('document', 'window', 'matchMedia', 'localStorage', 'addEventListener', 'requestAnimationFrame', 'innerWidth', 'innerHeight', 'devicePixelRatio',
  src + ';return{S,step,draw,begin,drop,layout,THINGS,anger,toGecko,chat,SONGS,ajar,CUTS,press:way=>{keys.left=way<0;keys.right=way>0},view:()=>({W,H,ROAD})};')({ getElementById: el, createElement: () => el('made'), addEventListener() {} }, {}, () => ({ matches: false }), { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }, (n, f) => { on[n] = f; }, () => {}, w, h, 1);
const G = game(390, 844), { S } = G, dt = 1 / 60, fly = 0.33;
/** What a sensible player presses: whichever side it is falling to, and nothing while it is about right. */
const drive = (g, tilt = g.S.tilt, spin = g.S.spin) => { const want = tilt * 2.6 + spin * 1.7 + g.S.com / 105 * 0.6; g.press(want > 0.2 ? 1 : want < -0.2 ? -1 : 0); };
let drops = 0, landed = 0, misses;
/** One game by a made-up player: lag = reaction time in seconds, aim = how sloppy the drop is, steer = does it balance at all */
function play({ lag, aim, steer }) {
  G.begin(); const seen = []; let want = null;
  while (S.mode === 'play' && S.t < 400) {
    seen.push([S.tilt, S.spin]); const [tilt, spin] = seen[Math.max(0, seen.length - 1 - Math.round(lag / dt))];
    if (steer) drive(G, tilt, spin);
    const h = S.hang; if (h && !h.falling) { want ??= (Math.random() + Math.random() - 1) * aim; const off = h.x - G.layout().x; if (Math.abs(off - want) < 5 && h.age > 0.5) { G.drop(); want = null; drops++; } }
    G.step(dt);
  }
  const n = S.count ?? S.stack.length; landed += n; misses = 1 - landed / drops; while (S.mode === 'crash') G.step(dt); if (S.t < 400) assert.equal(S.mode, 'over'); return n;
}
const series = p => { const r = Array.from({ length: 150 }, () => play(p)).sort((a, b) => a - b); return { thap: r[15], giua: r[75], cao: r[135] }; };
const lazy = series({ lag: 0, aim: 25, steer: false }), new_ = series({ lag: 0.38, aim: 34, steer: true }), ok = series({ lag: 0.25, aim: 22, steer: true }), pro = series({ lag: 0.17, aim: 9, steer: true });
assert(misses < 0.15, 'a careful aim lands: ' + misses); console.log({ 'khong giu thang bang': lazy, 'moi choi': new_, 'choi quen': ok, 'cao thu': pro });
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
let cast = 0; for (let g = 0; g < 40; g++) { G.begin(); while (S.mode === 'play' && !S.asked && S.t < 25) { S.tilt = S.spin = 0; if (S.hang && !S.hang.falling && S.hang.age > 0.5 && Math.abs(S.hang.x - G.layout().x) < 6) G.drop(); G.step(dt); } cast += S.asked; } assert(cast >= 36, 'the boy and granny are aboard when the hotel comes: ' + cast + '/40');
G.draw(); 
for (const [w, h] of [[844, 390], [667, 331], [1024, 768], [768, 1024], [1920, 1080]]) { // a phone on its side, tablets, a computer: the top of the pile and whoever comes next stay in the picture
  const L = game(w, h), Z = L.S; L.begin(); let most = 0; const { W, H, ROAD } = L.view(); assert(Math.abs(W / H - w / h) < 0.02, 'the picture fills the screen');
  for (let i = 0; i < 120 * 60 && most < 25; i++) {
    if (Z.mode !== 'play') L.begin(); drive(L); const c = Z.hang; if (c && !c.falling && c.age > 0.5 && Math.abs(c.x - L.layout().x) < 5) L.drop(); L.step(dt); most = Math.max(most, Z.stack.length);
    if (Z.mode === 'play' && Z.hang && !Z.hang.falling && Z.hang.age > 1) { const at = y => H - ROAD + (y + Z.lift) * Z.zoom, top = at(L.layout().y); assert(top > 60 && top < H - 40, `${w}x${h}: top of the pile at ${top}`); assert(at(Z.hang.y) > 20, `${w}x${h}: the next one is out of the picture`); }
  }
  assert(most >= 8, `${w}x${h}: played too little (${most})`);
}
/** So many passengers and one pedal held down for so many seconds, with nothing else going on. */
const pedal = (n, way, seconds) => { G.begin(); S.stack = Array.from({ length: n }, (_, i) => ({ k: all[i % 13], dx: 0, squash: 0 })); S.com = 0; Object.assign(S, { wait: 1e9, holeAt: 1e9, rage: 1e9 }); G.press(way); let up = 0; for (let i = 0; i < seconds / dt && S.mode === 'play'; i++) { G.step(dt); G.draw(); up = Math.max(up, S.nose); } G.press(0); return up; };
pedal(6, 1, 0.15); assert(S.tilt < 0 && S.speed > 1.05, 'gas throws the pile back'); pedal(6, -1, 0.15); assert(S.tilt > 0 && S.speed < 0.95, 'the brake throws it forward');
assert.equal(pedal(6, 1, 0.3), 0, 'a touch of gas keeps both wheels down'); assert.equal(pedal(6, -1, 2), 0, 'nor does braking lift it'); pedal(6, 1, 3); let peak = 0; assert(S.mode === 'crash' && S.tilt < 0, 'too much gas: over backwards');
for (let i = 0; i < 130; i++) { G.step(dt); G.draw(); peak = Math.max(peak, S.nose); } assert(peak > 0.35 && peak < 0.9 && S.nose === 0, 'the bike rears up and comes down again: ' + peak);
pedal(6, 0, 0); S.tilt = 0.4; G.press(1); for (peak = 0; S.tilt > -0.5 && S.mode === 'play';) { G.step(dt); peak = Math.max(peak, S.nose); } assert(peak > 0.1, 'or while everybody is still aboard: ' + peak); assert(pedal(0, 1, 4) > 0.3 && S.mode === 'play', 'an empty bike cannot fall'); for (let i = 0; i < 90; i++) G.step(dt); assert(S.nose === 0);
pedal(8, 0, 0); S.tilt = 0.3; { const o = G.layout().out; assert(Math.abs(o[0].a) < 0.05 && o[7].a > 0.3, 'the first passenger stays put, the top sways'); }
pedal(1, 0, 0); S.stack[0].dx = 30; S.com = 30; S.tilt = 0.2; for (let i = 0; i < 1200; i++) G.step(dt); assert(S.mode === 'play' && Math.abs(S.tilt) < 0.02, 'a single passenger needs no balancing');
/** Weather: rain weakens the brakes and the uncle says so, wind blows both ways high up, and the moon waits above that. */
const slam = wet => { pedal(6, 0, 0); Object.assign(S, { wet, rain: !!wet, shower: 1e9 }); G.press(-1); for (let i = 0; i < 0.4 / dt; i++) G.step(dt); G.press(0); return S; };
const dry = { ...slam(0) }, soaked = { ...slam(1) }; assert(soaked.speed > dry.speed + 0.15 && soaked.tilt > 0 && soaked.tilt < dry.tilt * 0.75, 'brakes grip badly in the wet');
const RAIN = G.THINGS.uncle.rain[0], drizzle = names => { let said = 0, wet = 0; ride(names, 25, () => { if (S.bubble && S.bubble !== was) { was = S.bubble; said += was.text === RAIN; } wet = Math.max(wet, S.wet); G.draw(); }, { shower: 1 }); assert(wet === 1 && !S.rain && !S.wet, 'it rains, then clears up'); return said; };
assert.equal(drizzle(['bed', 'uncle', 'hen']), 1, 'the uncle warns once a shower'); assert.equal(drizzle(['bed', 'hen']), 0); ride(['bed', 'hen'], 4, () => {}, { shower: 0, wait: 2 }); assert.equal(S.hang.k.name, 'uncle', 'he turns up when it rains without him');
const tall = n => Array.from({ length: n }, (_, i) => all[i % 13].name), winds = n => { const w = []; ride(tall(n), 30, () => w.push(S.gust)); return w; };
assert(winds(8).every(w => !w), 'no wind low down'); { const w = winds(18), still = w.filter(v => !v).length / w.length; assert(Math.min(...w) < -0.9 && Math.max(...w) > 0.9, 'high up it blows from both sides'); assert(still > 0.45 && still < 0.8, 'in gusts, with calm between: ' + still); assert(w.every((v, i) => !i || Math.abs(v - w[i - 1]) < 0.02), 'that swell and die down gently'); }
ride(tall(10), 2, () => {}); assert(!S.moon); ride(tall(19), 4, () => G.draw(), { shower: 0 }); assert(S.moon && !S.rain, 'the moon is above the rain');
console.log('ok');
