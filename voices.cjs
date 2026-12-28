// The characters' recorded voices: node voices.cjs (needs ffmpeg)
//   am_thanh/<character>/ holds one file per line, named after the line. Whatever is new there goes into the game (voice.mp3 and CUTS in index.html),
//   and loi-thoai.html is written afresh with only the lines that still have to be recorded. am_thanh/DOC_TRUOC.txt tells the owner how to add some.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const page = path.join(__dirname, 'index.html'), HOME = path.join(__dirname, 'am_thanh'), html = fs.readFileSync(page, 'utf8');
const LINES = new Function('return ' + html.match(/const LINES = (\{[\s\S]*?\n\});/)[1])();
const linesOf = k => ['say', 'eek', 'ick', 'mad', 'poo', 'hotel', 'trick', 'rip', 'rain'].flatMap(kind => (LINES[k][kind] || []).map((text, i) => ({ kind, text, i })));

const FOLDER = { granny: 'ba_hang_xom', uncle: 'ong_chu', buffalo: 'trau', baby: 'thang_nho', pig: 'lon', hen: 'ga', cat: 'meo', fridge: 'tu_lanh', tv: 'tivi', speaker: 'loa', rice: 'bao_gao', tree: 'cay_quat', bed: 'tam_nem' };
const KIND = { say: 'noi', eek: 'so', ick: 'dinh_phan', mad: 'gian', poo: 'i_xong', hotel: 'khach_san', trick: 'hoi_meo', rip: 'bi_cao', rain: 'troi_mua' }; // when a line is said, as the owner reads it in the file name

// who: [name on the page, the voice to ask for, how the everyday lines are said, in turn]
const WHO = {
  granny: ['Bà hàng xóm', 'An elderly Vietnamese woman in her seventies, a chatty village neighbour who never stops talking. Warm, slightly raspy and shaky voice, lively and funny, quick gossipy rhythm. Natural Vietnamese accent. Studio quality.', ['[happily]', '[curious]', '[mischievously]', '[excited]']],
  uncle: ['Ông chú ba lỗ', 'A cocky middle-aged Vietnamese man, a street-corner know-it-all with a moustache. Deep, loud, gravelly voice, swaggering and comedic, always sure he has a clever trick. Natural Vietnamese accent. Studio quality.', ['[mischievously]', '[happily]', '[excited]']],
  buffalo: ['Con trâu', 'A huge grumpy cartoon buffalo that talks. Extremely deep, slow, rumbling male voice, short-tempered like a street tough, funny. Natural Vietnamese accent. Studio quality.', ['[sighs]', '[happily]', '[excited]']],
  baby: ['Thằng nhỏ', 'A tiny cheerful cartoon mouse mascot, performed by an adult voice actress. High, squeaky, bright and playful voice, comedic cartoon style. Speaks Vietnamese. Studio quality.', ['[excited]', '[laughs]', '[happily]']],
  pig: ['Con lợn', 'A chubby greedy cartoon pig that talks. Nasal, snorty, squeaky male voice, silly and lazy. Natural Vietnamese accent. Studio quality.', ['[snorts]', '[excited]']],
  hen: ['Con gà', 'A panicky cartoon chicken that talks. Very high, fast, clucking female voice, nervous and funny. Natural Vietnamese accent. Studio quality.', ['[excited]', '[happily]']],
  fridge: ['Tủ lạnh', 'A cheerful talking refrigerator in a cartoon. Cool, crisp, polite young female voice, like a shop assistant with a slightly robotic tone. Natural Vietnamese accent. Studio quality.', ['[happily]', '[excited]']],
  tv: ['Tivi', 'An old television set that talks, in the voice of an over-excited Vietnamese TV presenter. Bright, theatrical middle-aged male voice. Natural Vietnamese accent. Studio quality.', ['[excited]', '[happily]']],
  speaker: ['Loa karaoke', 'A karaoke party loudspeaker that talks. Booming, hyped-up young male voice, like a wedding MC. Natural Vietnamese accent. Studio quality.', ['[excited]']],
  rice: ['Bao gạo', 'A heavy sack of rice that talks. Low, slow, honest countryside male voice, a crybaby who sobs easily, funny. Natural Vietnamese accent. Studio quality.', ['[happily]', '[sighs]']],
  tree: ['Cây quất Tết', 'A proud little kumquat tree that talks. Sweet, sing-song young female voice, festive and delicate. Natural Vietnamese accent. Studio quality.', ['[happily]', '[excited]']],
  bed: ['Tấm nệm', 'A soft mattress that talks. Very relaxed, dreamy, yawning male voice, almost falling asleep. Natural Vietnamese accent. Studio quality.', ['[sighs]', '[whispers]']],
};
const MOOD = { eek: '[shouts]', ick: '[angry]', mad: '[angry]', poo: '[laughs]', hotel: '', trick: '[curious]', rip: '[crying]', rain: '[shouts]' };
// A cat has no words, so its lines are sound effects: what to ask for, by when they are heard.
const CAT = { say: 'A cute house cat meows once, short, sweet and clear', gu: 'A happy house cat purring loudly, deep and steady', eek: 'A frightened house cat meows quickly several times', ick: 'A disgusted house cat lets out one long whining meow', mad: 'An angry house cat growls low, then lets out one loud yowling meow' };
const askCat = l => `${/^gừ/i.test(l.text) && l.kind === 'say' ? CAT.gu : CAT[l.kind]}, close-up microphone, dry studio recording, no background noise, no music, no human voice`;
const script = (k, lines) => lines.map(({ kind, text, i }) => `${kind === 'say' ? WHO[k][2][i % WHO[k][2].length] : MOOD[kind]} ${text.replace('17', 'mười bảy')}`.trim()).join('\n\n[long pause]\n\n');

const RATE = 44100, STEP = RATE / 100;
const ffmpeg = (args, input) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 1 << 29 }); if (r.error || r.status) throw new Error('ffmpeg: ' + (r.error?.message || r.stderr)); return r.stdout; };
/** The recording cut at its longest silences into exactly `count` lines, each brought to the same loudness. */
function cut(file, count) {
  const raw = ffmpeg(['-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-']), pcm = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - raw.length % 4));
  const loud = Array.from({ length: Math.floor(pcm.length / STEP) }, (_, i) => { let e = 0; for (let j = i * STEP; j < (i + 1) * STEP; j++) e += pcm[j] ** 2; return Math.sqrt(e / STEP); });
  const quiet = Math.max(...loud) * 0.03, first = loud.findIndex(v => v > quiet), last = loud.findLastIndex(v => v > quiet), gaps = [];
  for (let i = first, from = -1; i <= last; i++) { if (loud[i] <= quiet) { if (from < 0) from = i; } else if (from >= 0) { if (i - from >= 25) gaps.push([from, i]); from = -1; } }
  if (gaps.length < count - 1) throw new Error(`nghe được ${gaps.length + 1} câu, đang thiếu ${count} câu`);
  const at = gaps.sort((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, count - 1).sort((a, b) => a[0] - b[0]);
  return Array.from({ length: count }, (_, i) => {
    const part = pcm.slice(Math.max(0, (i ? at[i - 1][1] : first) - 3) * STEP, ((i < count - 1 ? at[i][0] : last + 1) + 6) * STEP); let e = 0, top = 0; for (const v of part) { e += v * v; top = Math.max(top, Math.abs(v)); }
    const k = Math.min(0.12 / Math.sqrt(e / part.length), 0.95 / top); return part.map(v => v * k);
  });
}

const words = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd').match(/[a-z0-9]+/g) || [], key = t => words(t).join('');
const nameOf = l => `${KIND[l.kind]} - ${l.text.replace(/[?!.:"*<>|/\\]/g, '').trim()}.mp3`, isSound = f => /\.(mp3|wav|m4a|flac|ogg)$/i.test(f), bare = f => f.replace(/\.\w+$/, '');
const move = (from, to) => { const { dir, name, ext } = path.parse(to); for (let n = 2; fs.existsSync(to); n++) to = path.join(dir, `${name}_${n}${ext}`); fs.renameSync(from, to); }; // nothing is ever overwritten
/** Which file holds which line of a character. A recording under any other name is taken to hold the missing lines, in order: it is cut into files of their own and kept in _goc. */
function sortOut(k) {
  const dir = path.join(HOME, FOLDER[k]), lines = linesOf(k), have = lines.map(() => null), strange = [];
  for (const f of fs.readdirSync(dir).filter(isSound).sort()) { const i = lines.findIndex(l => key(l.text) === key(bare(f).replace(/^\w+ - /, ''))); if (i >= 0) have[i] ||= path.join(dir, f); else strange.push(f); }
  for (const f of strange) {
    const from = path.join(dir, f), empty = lines.flatMap((_, i) => have[i] ? [] : [i]); let why = '';
    if (/^\w+ - /.test(f)) why = 'game không còn câu này'; // one of our own names: the line was changed or taken out
    else if (!empty.length) why = 'nhân vật này đã đủ câu, muốn thay câu nào thì đặt tên file đúng câu đó';
    else if (strange.length > 1) why = 'có nhiều file lạ cùng lúc, hãy đặt tên từng file theo câu';
    else try {
      cut(from, empty.length).forEach((part, n) => { const i = empty[n]; have[i] = path.join(dir, nameOf(lines[i])); ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-b:a', '192k', have[i]], bytes([part])); });
      move(from, path.join(HOME, '_goc', `${FOLDER[k]}__${f}`)); console.log(`  ${FOLDER[k]}/${f}: tách thành ${empty.length} câu`); continue;
    } catch (e) { why = e.message; }
    console.log(`  ?? ${FOLDER[k]}/${f}: ${why}`);
  }
  return have;
}
const bytes = parts => Buffer.concat(parts.map(p => Buffer.from(p.buffer, p.byteOffset, p.byteLength)));
function build() {
  const CUTS = {}, parts = [], gap = new Float32Array(RATE / 5); let at = 0;
  for (const k in FOLDER) fs.mkdirSync(path.join(HOME, FOLDER[k]), { recursive: true }); fs.mkdirSync(path.join(HOME, '_goc'), { recursive: true });
  for (const f of fs.readdirSync(HOME).filter(isSound)) { // dropped beside the folders: the name may still begin with one of theirs
    const w = words(bare(f)), to = Object.values(FOLDER).find(d => d.split('_').every((x, i) => w[i] === x)); if (to) move(path.join(HOME, f), path.join(HOME, to, f)); else console.log(`  ?? ${f}: chưa biết của ai, hãy bỏ vào thư mục nhân vật`);
  }
  for (const k in FOLDER) {
    const lines = linesOf(k), have = sortOut(k), left = lines.filter((_, i) => !have[i]); console.log(`${FOLDER[k]}: ${lines.length - left.length}/${lines.length} câu${left.length ? ', thiếu: ' + left.map(l => l.text).join(' | ') : ''}`);
    if (left.length === lines.length) continue;
    CUTS[k] = have.map((file, i) => {
      if (!file) return null; const [part] = cut(file, 1), secs = part.length / RATE; if (secs > 1.5 + lines[i].text.length * 0.12 || secs < lines[i].text.length * 0.025) console.log(`  nghe lại câu này: ${path.basename(file)} (${secs.toFixed(1)} giây)`);
      parts.push(part, gap); const from = at / RATE; at += part.length + gap.length; return [+from.toFixed(3), +(secs + 0.06).toFixed(3)]; // the file format may shift things by a few hundredths
    });
  }
  if (!parts.length) { console.log('chưa có tiếng nào trong am_thanh, giữ nguyên game'); return JSON.parse(html.match(/const CUTS = (\{.*\});/)[1]); }
  ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-b:a', '80k', path.join(__dirname, 'voice.mp3')], bytes(parts));
  fs.writeFileSync(page, html.replace(/const CUTS = \{.*\};/, () => `const CUTS = ${JSON.stringify(CUTS)};`)); console.log(`voice.mp3: ${(at / RATE).toFixed(0)} giây`); return CUTS;
}

const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const sheet = CUTS => { const left = Object.keys(FOLDER).map(k => [k, linesOf(k).filter((_, i) => !CUTS[k]?.[i])]).filter(([, l]) => l.length); return `<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lời thoại Chở Cả Xóm</title>
<style>
body{margin:0;background:#fff6e2;color:#3b2430;font:17px/1.5 system-ui,"Segoe UI",sans-serif}
main{max-width:820px;margin:auto;padding:28px 18px 60px}
h1{margin:0 0 6px;font-size:30px;color:#d93a32}h2{margin:0;font-size:22px}
ol{padding-left:22px}li{margin:6px 0}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0}nav a{padding:6px 12px;border:2px solid #3b2430;border-radius:99px;background:#fff;color:inherit;font-weight:700;text-decoration:none}
section{margin:22px 0;padding:18px;border:3px solid #3b2430;border-radius:18px;background:#fff;scroll-margin-top:12px}
header{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;justify-content:space-between}code{padding:2px 8px;border-radius:6px;background:#ffe9b0;font-size:16px}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:16px 0 6px;font-weight:700}
textarea{display:block;width:100%;box-sizing:border-box;padding:12px;border:2px solid #3b243055;border-radius:10px;background:#fffdf8;color:inherit;font:15px/1.5 ui-monospace,Consolas,monospace;resize:vertical}
button{min-width:88px;padding:9px 16px;border:2px solid #3b2430;border-radius:10px;background:#ffc933;color:inherit;font:inherit;font-weight:800;cursor:pointer}
:is(a,button,textarea):focus-visible{outline:3px solid #1f6fd0;outline-offset:2px}
</style><main>
<h1>Lời thoại Chở Cả Xóm</h1>${left.length ? `<p>Còn <b>${left.reduce((n, [, l]) => n + l.length, 0)} câu</b> chưa có tiếng. Mỗi nhân vật chỉ cần <b>một file</b>, đọc hết các câu dưới đây theo đúng thứ tự.</p>
<ol><li>Trong ElevenLabs, mở <b>Text to Speech</b>, chọn giọng của nhân vật và model <b>Eleven v4</b> (không có thì dùng v3), dán ô “Lời đọc” rồi bấm tạo. Nhân vật chưa có giọng thì tạo trước bằng <b>Voice Design</b> với ô “Tả giọng”.</li>
<li>Nghe lại: đủ câu, có khoảng nghỉ giữa các câu. Chữ trong ngoặc vuông là cách diễn, không được đọc thành tiếng.</li>
<li>Tải MP3 về, bỏ vào đúng thư mục ghi chữ vàng trong <code>am_thanh</code>, tên file đặt gì cũng được, rồi nhắn Claude ghép.</li></ol>
<nav>${left.map(([k]) => `<a href="#${k}">${WHO[k]?.[0] || 'Con mèo'}</a>`).join('')}</nav>
${left.map(([k, lines]) => `<section id="${k}"><header><h2>${WHO[k]?.[0] || 'Con mèo'}</h2><span>Bỏ vào thư mục <code>${FOLDER[k]}</code>, ${lines.length} câu</span></header>
${k === 'cat' ? '<p>Mèo dùng mục <b>Sound Effects</b>, mỗi tiếng một file, đặt tên file theo chữ trên nút.</p>' : ''}${(k === 'cat' ? lines.map(l => [bare(nameOf(l)), askCat(l), 3]) : [['Tả giọng', WHO[k][1], 4], ['Lời đọc', script(k, lines), 12]]).map(([t, v, n], i) => `<div class="row"><label for="${k}${i}">${t}</label><button type="button" data-for="${k}${i}" aria-label="Chép ${esc(t.toLowerCase())}">Chép</button></div><textarea id="${k}${i}" rows="${n}" readonly>${esc(v)}</textarea>`).join('\n')}</section>`).join('\n')}` : '<p>Tất cả nhân vật đã có tiếng, không còn câu nào phải thu.</p>'}
</main><script>
for (const b of document.querySelectorAll('button')) b.onclick = async () => { const t = document.getElementById(b.dataset.for); t.select(); try { await navigator.clipboard.writeText(t.value); } catch { document.execCommand('copy'); } b.textContent = 'Đã chép'; setTimeout(() => { b.textContent = 'Chép'; }, 1500); };
</script></html>`; };
const GUIDE = `CÁCH THÊM ÂM THANH CHO CHỞ CẢ XÓM

Mỗi nhân vật một thư mục, mỗi câu một file. Tên file gồm: lúc nào nói - câu nói.
${Object.keys(FOLDER).map(k => `  ${FOLDER[k].padEnd(12)} ${WHO[k]?.[0] || 'Con mèo'}`).join('\n')}

Lúc nào nói:
  noi: lúc bình thường    so: lúc sợ, sắp đổ     gian: lúc tức
  dinh_phan: bị phân trâu rơi trúng              i_xong: trâu vừa ị xong
  khach_san: cảnh thằn lằn ở khách sạn           hoi_meo: bà đáp ông chú
  bi_cao: bao gạo bị mèo cào                     troi_mua: ông chú nhắc trời mưa

MUỐN THAY MỘT CÂU: xóa file cũ, bỏ file mới vào, đặt đúng tên file cũ.
MUỐN THÊM CÂU MỚI: nhắn Claude câu nói và nhân vật. Câu đó sẽ hiện trong loi-thoai.html.
  Thu xong bỏ file vào thư mục nhân vật, tên gì cũng được. Một file đọc nhiều câu cũng được.
Bỏ file xong thì nhắn Claude "ghép âm thanh".

Thư mục _goc giữ các bản thu gốc, game không dùng tới.
`;

for (const k in FOLDER) { const keys = linesOf(k).map(l => key(l.text)); if (new Set(keys).size < keys.length) throw new Error(k + ': two lines would get the same file name'); }
if (Object.keys(LINES).some(k => !FOLDER[k] || !WHO[k] && k !== 'cat')) throw new Error('a character has lines but no folder or voice description');
const cuts = build(); fs.writeFileSync(path.join(HOME, 'DOC_TRUOC.txt'), '\ufeff' + GUIDE.replace(/\n/g, '\r\n')); fs.writeFileSync(path.join(__dirname, 'loi-thoai.html'), sheet(cuts));
