const $ = s => document.querySelector(s);
const COL = ['#ffb8c8', '#ffd2a1', '#fff0a0', '#b8f0c0', '#a8e4ff', '#c8c0ff', '#f2b8ff', '#e0e0e8'];
const MIN = 4, MAP = MimiEngine.MAP, TK = MAP.TASKS;
const ROLE = { mafia: ['🔪', '마피아', '시민을 몰래 없애고 미션을 방해해요. 벤트로 이동하고, 회의에서는 들키지 않게 연기해요.'], citizen: ['🧸', '시민', '맵을 돌아다니며 미션을 끝내요. 시체를 발견하면 신고하고, 회의에서 마피아를 찾아내요.'] };
const EMO = { happy: '😊', wow: '😮', think: '🤔', angry: '😠', sad: '😭' };
const PH = { lobby: '🏠 대기실', play: '🚀 임무 중', talk: '💬 긴급회의 · 토론', vote: '🗳️ 투표', result: '📢 회의 결과', end: '🏆 게임 종료' };
const tok = sessionStorage.mm_tok || (sessionStorage.mm_tok = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
let prof = JSON.parse(localStorage.mm_prof || 'null') || { name: '', look: { body: 0, hue: 0, hat: 0, glass: 0 }, calm: false };
const save = () => localStorage.mm_prof = JSON.stringify(prof);
const savedServer = (localStorage.mm_server || '').trim().replace(/\/$/, '');
const isStaticHost = location.protocol === 'file:' || /(^|\\.)github\\.io$/i.test(location.hostname);
const socket = typeof io === 'function'
  ? (savedServer ? io(savedServer, { transports: ['websocket', 'polling'] }) : (isStaticHost ? (window.localSocket || null) : io()))
  : (window.localSocket || null); // 정적 페이지는 서버 주소 설정 전까지 오프라인 모드
const sOn = (e, f) => socket && socket.on(e, f);
let S = null, SN = null, seen = 0, shownGid = 0, CUR = {}; const bub = {}, E = {};

/* ---------- pixel characters ---------- */
const lighten = h => '#' + [1, 3, 5].map(i => Math.round((parseInt(h.substr(i, 2), 16) + 255) / 2).toString(16).padStart(2, '0')).join('');
const EARS = [
  [[4, 0, 2, 5, 'b'], [10, 0, 2, 5, 'b'], [5, 1, 1, 3, 'i'], [10, 1, 1, 3, 'i']],
  [[2, 2, 3, 3, 'b'], [3, 1, 1, 1, 'b'], [11, 2, 3, 3, 'b'], [12, 1, 1, 1, 'b'], [3, 3, 1, 1, 'i'], [12, 3, 1, 1, 'i']],
  [[2, 2, 3, 3, 'b'], [11, 2, 3, 3, 'b'], [3, 3, 1, 1, 'i'], [12, 3, 1, 1, 'i']],
  [[3, 2, 3, 3, 'b'], [10, 2, 3, 3, 'b']],
  [[2, 1, 2, 4, 'b'], [3, 0, 1, 1, 'b'], [12, 1, 2, 4, 'b'], [12, 0, 1, 1, 'b'], [3, 3, 1, 2, 'i'], [12, 3, 1, 2, 'i']],
  [[7, 1, 1, 3, 'b'], [8, 2, 1, 2, 'b'], [6, 2, 1, 1, 'b']]];
const HATS = [[],
  [[7, 0, 2, 1, '#ffe27a'], [7, 1, 2, 1, '#ff8fb1'], [6, 2, 4, 1, '#ff8fb1'], [5, 3, 6, 1, '#ff8fb1'], [4, 4, 8, 1, '#ffe27a']],
  [[4, 3, 8, 2, '#ffd34a'], [4, 2, 1, 1, '#ffd34a'], [7, 1, 2, 2, '#ffd34a'], [11, 2, 1, 1, '#ffd34a'], [7, 3, 2, 1, '#ff6b6b']],
  [[5, 2, 6, 1, '#7aa8ff'], [4, 3, 8, 2, '#7aa8ff'], [7, 1, 2, 1, '#ffffff'], [4, 4, 8, 1, '#5b86e0']],
  [[11, 3, 1, 1, '#ff8fb1'], [13, 3, 1, 1, '#ff8fb1'], [12, 2, 1, 1, '#ff8fb1'], [12, 4, 1, 1, '#ff8fb1'], [12, 3, 1, 1, '#ffe27a']],
  [[10, 3, 1, 3, '#ff8fb1'], [13, 3, 1, 3, '#ff8fb1'], [11, 3, 2, 3, '#ff5c8a']]];
const MOUTH = { happy: [[6, 12], [9, 12], [7, 13], [8, 13]], sad: [[6, 13], [9, 13], [7, 12], [8, 12]], angry: [[6, 13], [7, 13], [8, 13], [9, 13]], think: [[7, 13], [8, 13], [9, 12]], sleep: [[7, 13], [8, 13]], wow: [[7, 12], [8, 12], [7, 13], [8, 13]] };
MOUTH.dead = MOUTH.sad;
function mimi(l, emo, sz) {
  const N = 18, g = {}, INK = '#3b2f4a', PK = '#ff8fb1', W = '#ffffff', B = COL[l.hue];
  const set = (x, y, c) => { x++; y++; if (x >= 0 && y >= 0 && x < N && y < N) g[x + ',' + y] = c; };
  const rect = (x, y, w, h, c, dy = 0) => { c = c === 'b' ? B : c === 'i' ? '#ffb0c4' : c; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) set(x + i, y + j + dy, c); };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (((x - 7.5) / 6.5) ** 2 + ((y - 9.5) / 5.5) ** 2 <= 1) set(x, y, B);
  for (let y = 10; y < 15; y++) for (let x = 5; x < 11; x++) if (((x - 7.5) / 3.2) ** 2 + ((y - 12) / 2.4) ** 2 <= 1) set(x, y, lighten(B));
  EARS[l.body].forEach(r => rect(...r)); HATS[l.hat].forEach(r => rect(r[0], r[1], r[2], r[3], r[4], 1));
  const o = {};
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[x + ',' + y] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[(x + a) + ',' + (y + b)])) o[x + ',' + y] = INK;
  Object.assign(g, o);
  set(3, 11, PK); set(12, 11, PK);
  if (l.body === 4) { rect(2, 11, 2, 2, W); rect(12, 11, 2, 2, W); }
  if (l.body === 1) { rect(0, 11, 2, 1, INK); rect(14, 11, 2, 1, INK); }
  if (l.body === 5) rect(7, 11, 2, 1, '#ffa94d');
  [4, 10].forEach(x => {
    if (emo === 'sleep') rect(x, 10, 2, 1, INK);
    else if (emo === 'dead') { set(x, 9, INK); set(x + 2, 9, INK); set(x + 1, 10, INK); set(x, 11, INK); set(x + 2, 11, INK); }
    else { rect(x, 9, 2, emo === 'wow' ? 3 : 2, INK); set(x, 9, W); }
  });
  if (emo === 'angry') [[3, 7], [4, 8], [12, 7], [11, 8]].forEach(p => set(p[0], p[1], INK));
  if (emo === 'think') [[10, 7], [11, 7], [12, 6]].forEach(p => set(p[0], p[1], INK));
  if (emo === 'sad') [[3, 8], [4, 7], [12, 8], [11, 7]].forEach(p => set(p[0], p[1], INK));
  (MOUTH[emo] || MOUTH.happy).forEach(p => set(p[0], p[1], INK));
  if (l.glass === 1) { [[3, 8, 4, 1], [3, 11, 4, 1], [3, 9, 1, 2], [6, 9, 1, 2], [9, 8, 4, 1], [9, 11, 4, 1], [9, 9, 1, 2], [12, 9, 1, 2], [7, 9, 2, 1]].forEach(r => rect(r[0], r[1], r[2], r[3], INK)); }
  if (l.glass === 2) { rect(3, 8, 4, 3, '#2b2236'); rect(9, 8, 4, 3, '#2b2236'); rect(7, 9, 2, 1, INK); }
  if (l.glass === 3) { rect(3, 8, 4, 3, '#ff6b8b'); rect(9, 8, 4, 3, '#ff6b8b'); rect(3, 8, 4, 1, INK); rect(9, 8, 4, 1, INK); rect(7, 9, 2, 1, INK); }
  if (emo === 'sleep') [[13, 0], [14, 0], [15, 0], [14, 1], [13, 2], [14, 2], [15, 2]].forEach(p => set(p[0], p[1], '#8a7fff'));
  let r = ''; for (const k in g) { const [x, y] = k.split(','); r += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${g[k]}"/>`; }
  return `<svg viewBox="0 0 ${N} ${N}" width="${sz}" height="${sz}" class="mimi" shape-rendering="crispEdges">${r}</svg>`;
}
const IMG = {}; // 캔버스용 스프라이트 캐시
function spr(l, emo) {
  const k = [l.body, l.hue, l.hat, l.glass, emo].join();
  if (!IMG[k]) { const i = new Image(); i.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(mimi(l, emo, 18).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); IMG[k] = i; }
  return IMG[k];
}

/* ---------- helpers ---------- */
const em = (ev, d, cb) => { if (!socket || !socket.connected) return noConn(); socket.emit(ev, d, r => { if (r && r.ok === false && r.err) toast(r.err); cb && cb(r); }); };
const tx = (ev, d) => socket && socket.connected && socket.emit(ev, d); // 게임 중 가벼운 전송 (오류 창 없음)
function setConn() { const e = $('#conn'), ok = socket && socket.connected; e.className = ok ? 'ok' : ''; e.textContent = ok ? (socket.offline ? '● 오프라인 모드 · AI와 플레이' : '● 서버 연결됨') : socket ? '● 서버에 연결 중…' : '● 서버 없음'; }
function noConn() { setConn(); modal(`<h2>서버에 연결되지 않았어요</h2><p>MIMI MAFIA는 게임 서버가 필요해요. ${socket ? '잠시 후 다시 시도하거나 서버가 켜져 있는지 확인하세요.' : 'index.html을 파일로 직접 열면 안 되고, 서버를 켠 뒤 주소로 접속해야 해요.'}</p><p>폴더의 <b>start.bat</b>(맥은 <b>start.command</b>)을 더블클릭하면 서버가 켜지고 브라우저가 자동으로 열려요.<br>또는 <b>npm start</b> 후 <b>http://localhost:3000</b> 접속</p><button class="b p" onclick="closeModal()" style="width:100%">확인</button>`); }
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); }
function go(id) { document.querySelectorAll('.scr').forEach(e => e.classList.toggle('on', e.id === id)); if (id !== 'play') document.body.classList.remove('night'); }
function modal(h, mount) { const m = $('#modal'); m.innerHTML = `<div class="mc">${h}</div>`; m.onclick = e => { if (e.target === m) closeModal(); }; mount && mount(); }
function closeModal() { clearInterval(window.mgIv); $('#modal').innerHTML = ''; }
const me0 = () => ({ tok, name: prof.name, look: prof.look });
function addMsg(m) {
  const c = $('#chat'), d = document.createElement('div');
  if (m.sys) { d.className = 'msg sys'; d.textContent = m.text; }
  else {
    d.className = 'msg ' + (m.ch === 'all' ? '' : m.ch);
    const b = document.createElement('b'); b.textContent = m.name + (m.ch === 'dead' ? ' 👻' : '');
    const t = document.createElement('span'); t.textContent = (m.text || '') + (m.emo ? ' ' + EMO[m.emo] : '');
    const i = document.createElement('i'); i.textContent = new Date(m.ts).toTimeString().slice(0, 5);
    d.append(b, t, i);
  }
  c.appendChild(d); c.scrollTop = c.scrollHeight;
}
const tname = id => (S.players.find(p => p.id === id) || {}).name || '?';

/* ---------- socket events ---------- */
sOn('connect', () => { setConn(); seen = 0; $('#chat').innerHTML = ''; socket.emit('rejoin', tok, r => { if (!r.ok && S) { S = null; go('menu'); } }); });
sOn('disconnect', () => { setConn(); toast('연결이 끊겼어요. 다시 연결 중…'); });
sOn('connect_error', setConn);
sOn('state', s => {
  const pv = S; S = s; if (!$('#play').classList.contains('on')) go('play');
  if (s.log.length < seen) { seen = 0; $('#chat').innerHTML = ''; }
  for (; seen < s.log.length; seen++) addMsg({ sys: 1, text: s.log[seen] });
  if (s.phase === 'play' && (!pv || pv.phase !== 'play')) { sendDir(true); closeModal(); }
  if (s.phase === 'play' && s.gid !== shownGid) { shownGid = s.gid; splash(); }
  if (pv && pv.phase === 'play' && s.phase === 'play' && pv.me.alive && !s.me.alive) toast('😵 마피아에게 당했어요! 유령이 되어도 미션을 도울 수 있어요');
  render();
});
sOn('snap', d => {
  SN = d; const seenIds = new Set();
  d.ps.forEach(a => { seenIds.add(a[0]); const e = E[a[0]] || (E[a[0]] = { x: a[1], y: a[2] }); e.tx = a[1]; e.ty = a[2]; e.f = a[3]; e.al = a[4]; });
  Object.keys(E).forEach(k => { if (!seenIds.has(k) && !(S && k === S.me.id)) delete E[k]; });
  if (S) { const e = E[S.me.id] || (E[S.me.id] = { x: d.x, y: d.y }); e.tx = d.x; e.ty = d.y; e.f = d.f; e.al = S.me.alive ? 1 : 0; }
});
sOn('chat', m => { addMsg(m); if (m.emo && S) { bub[m.id] = { emo: m.emo, until: Date.now() + 3000 }; render(); setTimeout(() => S && render(), 3100); } });
sOn('toast', toast);
setInterval(() => { const s = S; $('#tm').textContent = s && s.tEnd > Date.now() && ['talk', 'vote', 'result'].includes(s.phase) ? Math.ceil((s.tEnd - Date.now()) / 1000) + 's' : ''; }, 250);

/* ---------- 입력: 키보드 / 조이스틱 ---------- */
const KEY = {}, JOY = { x: 0, y: 0 }; let lastDir = '';
function sendDir(force) {
  const k = (a, b) => (KEY[a] || KEY[b] ? 1 : 0);
  let x = k('d', 'ArrowRight') - k('a', 'ArrowLeft'), y = k('s', 'ArrowDown') - k('w', 'ArrowUp'); if (!x && !y) { x = JOY.x; y = JOY.y; }
  const s = x.toFixed(2) + ',' + y.toFixed(2); if (s !== lastDir || force) { lastDir = s; tx('mv', { x, y }); }
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !S || S.phase !== 'play') return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'e' || k === ' ') act('use'); else if (k === 'q') act('kill'); else if (k === 'r') act('rep'); else if (k === 'v') act('vent'); else if (k === 'f') act('sab');
  if (e.key.startsWith('Arrow') || k === ' ') e.preventDefault(); KEY[k] = 1; sendDir();
});
addEventListener('keyup', e => { delete KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; sendDir(); });
addEventListener('blur', () => { for (const k in KEY) delete KEY[k]; sendDir(); });
(function () {
  const j = $('#joy'), kn = j.firstElementChild;
  const mv = e => { const r = j.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(dx, dy) || 1, s = Math.min(1, l);
    JOY.x = l < .25 ? 0 : dx / l * s; JOY.y = l < .25 ? 0 : dy / l * s; kn.style.transform = `translate(${dx / l * s * 32}px,${dy / l * s * 32}px)`; sendDir(); };
  j.onpointerdown = e => { j.setPointerCapture(e.pointerId); mv(e); };
  j.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') mv(e); };
  j.onpointerup = j.onpointercancel = () => { JOY.x = JOY.y = 0; kn.style.transform = ''; sendDir(); };
})();

/* ---------- 미니게임 ---------- */
function openTask(id, fake) {
  const t = TK[id]; tx('topen', id); const done = () => { closeModal(); if (!fake) tx('tdone', id); toast(fake ? '😏 미션하는 척 했어요' : '✅ 미션 완료!'); };
  const hd = `<h2>${t.name}</h2>`, x = `<button class="b s" onclick="closeModal()" style="margin-top:12px">닫기</button>`;
  if (t.kind === 'seq') {
    const nums = [1, 2, 3, 4, 5].sort(() => Math.random() - .5); let nx = 1;
    modal(hd + '<p>1부터 5까지 순서대로 눌러요!</p><div class="opts" id="sq">' + nums.map(n => `<button class="opt big" data-n="${n}">${n}</button>`).join('') + '</div>' + x, () => {
      $('#sq').onclick = e => { const b = e.target.closest('.opt'); if (!b) return; if (+b.dataset.n === nx) { b.classList.add('on'); b.disabled = true; if (++nx > 5) done(); } else { nx = 1; document.querySelectorAll('#sq .opt').forEach(o => { o.classList.remove('on'); o.disabled = false; }); toast('앗, 처음부터!'); } };
    });
  } else if (t.kind === 'time') {
    let p = 0, d = 1.6; const lo = 38 + Math.random() * 14;
    modal(hd + '<p>막대가 초록 칸에 있을 때 눌러요!</p><div class="tbar2"><div class="zone" style="left:' + lo + '%"></div><i id="mk"></i></div><button class="b p" id="st2" style="width:100%">멈춰!</button>' + x, () => {
      window.mgIv = setInterval(() => { p += d; if (p > 96 || p < 0) d = -d; $('#mk').style.left = p + '%'; }, 16);
      $('#st2').onclick = () => { if (p >= lo - 2 && p <= lo + 20) done(); else toast('아쉬워요, 다시!'); };
    });
  } else {
    let v = 0;
    modal(hd + '<p>버튼을 꾹 누르고 있어요!</p><div class="tbar2"><i id="hf" class="fill"></i></div><button class="b p" id="hb" style="width:100%">꾹 누르기</button>' + x, () => {
      const b = $('#hb'); let on = 0; window.mgIv = setInterval(() => { v = on ? v + 1.1 : Math.max(0, v - 2); $('#hf').style.width = Math.min(100, v) + '%'; if (v >= 100) done(); }, 30);
      b.onpointerdown = () => on = 1; b.onpointerup = b.onpointerleave = b.onpointercancel = () => on = 0;
    });
  }
}
function sabMenu() {
  modal(`<h2>💥 방해 공작</h2><div class="col"><button class="b" id="sl">🔦 정전<br><small>시민의 시야가 좁아져요</small></button><button class="b" id="sr">☢️ 원자로 위기<br><small>35초 안에 못 고치면 마피아 승리!</small></button><button class="b s" onclick="closeModal()">취소</button></div>`, () => {
    $('#sl').onclick = () => { tx('sab', 'lights'); closeModal(); }; $('#sr').onclick = () => { tx('sab', 'reactor'); closeModal(); }; });
}
function act(n) {
  if (!S || S.phase !== 'play' || !SN || $('#modal').innerHTML) return; const c = CUR[n]; if (!c) return;
  if (n === 'use') { if (c.t === 'fix') tx('fix', c.k); else if (c.t === 'emg') tx('emg'); else openTask(c.id, c.t === 'fake'); }
  else if (n === 'sab') sabMenu(); else tx(n === 'rep' ? 'report' : n);
}
['use', 'kill', 'rep', 'vent', 'sab'].forEach(n => $('#b' + n).onclick = () => act(n));
$('#glv').onclick = () => { tx('leave'); S = null; go('menu'); };
function splash() {
  const m = S.me, r = ROLE[m.role], mates = S.players.filter(p => p.role === 'mafia' && p.id !== m.id).map(p => p.name).join(', ');
  modal(`<div class="role r-${m.role}" style="font-size:22px;text-align:center">${r[0]} 나는 ${r[1]}</div><p>${r[2]}</p>${m.role === 'mafia' ? `<p>동료: <b>${mates || '없음'}</b></p>` : ''}<p style="color:var(--mut);font-size:13px">이동: WASD / 방향키 · 사용: E · 킬: Q · 신고: R · 벤트: V · 방해: F</p><button class="b p" style="width:100%" onclick="closeModal()">시작!</button>`);
  const g = shownGid; setTimeout(() => { if (shownGid === g && $('.mc .role')) closeModal(); }, 5000);
}

/* ---------- 게임 화면 (캔버스) ---------- */
const cvs = $('#cv'), cx = cvs.getContext('2d'), dk = document.createElement('canvas'), dx = dk.getContext('2d');
function fit() { cvs.width = dk.width = innerWidth; cvs.height = dk.height = innerHeight; }
addEventListener('resize', fit); fit();
const near = (o, r) => SN && Math.hypot(o.x - SN.x, o.y - SN.y) < r;
function hud() {
  const m = S.me, maf = m.role === 'mafia', ok = m.alive, c = {};
  $('#tfill').style.width = Math.round(SN.prog * 100) + '%'; $('#tpct').textContent = '미션 ' + Math.round(SN.prog * 100) + '%';
  const myT = m.tasks.filter(t => !t.done);
  if (SN.sab && ok && !maf) for (const k of SN.sab.type === 'lights' ? ['lights'] : ['r1', 'r2']) if (near(MAP.FIX[k], 60)) c.use = { t: 'fix', k, l: '🔧 수리' };
  if (!c.use && !maf) { const t = myT.find(t => near(TK[t.id], 60)); if (t) c.use = { t: 'task', id: t.id, l: '✋ ' + TK[t.id].name }; }
  if (!c.use && maf && ok) { const t = TK.find(t => near(t, 60)); if (t) c.use = { t: 'fake', id: t.id, l: '😏 미션 척하기' }; }
  if (!c.use && ok && m.emg > 0 && near(MAP.EMG, 70)) c.use = { t: 'emg', l: '🚨 긴급회의' };
  if (ok && SN.bs.some(b => near({ x: b[1], y: b[2] }, 120))) c.rep = 1;
  if (maf && ok) {
    if (SN.ps.some(a => a[4] && !(S.players.find(p => p.id === a[0]) || {}).role && near({ x: a[1], y: a[2] }, 80)) && !SN.kcd) c.kill = 1;
    if (MAP.VENTS.some(v => near(v, 60))) c.vent = 1; if (!SN.sab && !SN.scd) c.sab = 1;
  }
  CUR = c;
  const set = (id, show, on, label) => { const b = $('#b' + id); b.style.display = show ? '' : 'none'; b.disabled = !on; if (label) b.textContent = label; };
  set('use', ok || myT.length, !!c.use, c.use ? c.use.l : '✋ 사용'); set('rep', ok, !!c.rep); set('kill', maf && ok, !!c.kill, '🔪 ' + (SN.kcd || '킬')); set('vent', maf && ok, !!c.vent);
  set('sab', maf && ok, !!c.sab, '💥 ' + (SN.sab ? '진행 중' : SN.scd || '방해'));
  const tl = (maf ? '<b>🔪 마피아</b><br>시민을 없애고 방해하세요!<br><small>미션 척하기로 연기도 해요 😏</small>' : (ok ? '' : '<b>👻 유령</b><br>') + '<b>내 미션</b><br>' + m.tasks.map(t => `${t.done ? '✅' : '⬜'} ${TK[t.id].name} <small>(${MAP.ROOMS[TK[t.id].room].n})</small>`).join('<br>'));
  if (hud.tl !== tl) $('#tl').innerHTML = hud.tl = tl;
  const s = SN.sab, al = !s ? '' : s.type === 'lights' ? '🔦 정전! 전기실 패널을 고쳐요 (시야가 좁아졌어요)' : `☢️ 원자로 위기! ${s.left}초 · 원자로 ${s.a ? '✅' : '⚠️'} / 엔진실 ${s.b ? '✅' : '⚠️'} 를 동시에 눌러요`;
  if (hud.al !== al) { $('#alert').textContent = hud.al = al; $('#alert').style.display = al ? 'block' : 'none'; }
}
function draw() {
  const W = cvs.width, H = cvs.height, m = S.me, me = E[m.id], t = Date.now(), maf = m.role === 'mafia'; if (!me) return;
  for (const k in E) { const e = E[k]; e.x += (e.tx - e.x) * .35; e.y += (e.ty - e.y) * .35; }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#07050f'; cx.fillRect(0, 0, W, H);
  cx.translate(Math.round(W / 2 - me.x), Math.round(H / 2 - me.y)); cx.imageSmoothingEnabled = false;
  const R = MAP.RECTS, nr = MAP.ROOMS.length;
  cx.fillStyle = '#120f26'; R.forEach(r => cx.fillRect(r[0] - 10, r[1] - 10, r[2] - r[0] + 20, r[3] - r[1] + 20)); // 벽
  cx.fillStyle = '#332d5c'; R.forEach((r, i) => i >= nr && cx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]));
  R.forEach((r, i) => { if (i >= nr) return; cx.fillStyle = '#463f7a'; cx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); cx.strokeStyle = '#ffffff10'; cx.lineWidth = 2; cx.beginPath();
    for (let x = r[0] + 60; x < r[2]; x += 60) { cx.moveTo(x, r[1]); cx.lineTo(x, r[3]); } for (let y = r[1] + 60; y < r[3]; y += 60) { cx.moveTo(r[0], y); cx.lineTo(r[2], y); } cx.stroke(); });
  cx.font = 'bold 20px Galmuri11,monospace'; cx.textAlign = 'center'; cx.fillStyle = '#ffffff30'; MAP.ROOMS.forEach(r => cx.fillText(r.n, r.x, r.y - 100));
  const pulse = .5 + .5 * Math.sin(t / 220), box = (o, c, ch) => { cx.fillStyle = '#07050f'; cx.fillRect(o.x - 15, o.y - 15, 30, 30); cx.fillStyle = c; cx.fillRect(o.x - 12, o.y - 12, 24, 24); cx.fillStyle = '#07050f'; cx.font = 'bold 18px monospace'; cx.fillText(ch, o.x, o.y + 6); };
  MAP.VENTS.forEach(v => { cx.fillStyle = '#07050f'; cx.fillRect(v.x - 18, v.y - 12, 36, 24); cx.fillStyle = '#4a4466'; for (let i = 0; i < 4; i++) cx.fillRect(v.x - 14, v.y - 9 + i * 5, 28, 2); });
  const mine = new Set(m.tasks.filter(x => !x.done).map(x => x.id));
  TK.forEach(o => { if (maf) box(o, '#a89a4a', '!'); else if (mine.has(o.id)) box(o, pulse > .5 ? '#ffd75e' : '#ffefa0', '!'); });
  box(MAP.EMG, '#ff5a6e', '!');
  if (SN.sab) (SN.sab.type === 'lights' ? ['lights'] : ['r1', 'r2']).forEach(k => box(MAP.FIX[k], (k === 'r1' ? SN.sab.a : k === 'r2' ? SN.sab.b : 0) ? '#7fd9b3' : pulse > .5 ? '#ff4d4d' : '#ffb0b0', '!'));
  SN.bs.forEach(b => { const e = S.players.find(p => p.id === b[0]); if (!e) return; cx.save(); cx.translate(b[1], b[2] - 6); cx.rotate(1.57); cx.drawImage(spr(e.look, 'dead'), -23, -23, 46, 46); cx.restore(); });
  const ents = Object.keys(E).map(id => ({ id, e: E[id], p: S.players.find(p => p.id === id) })).filter(o => o.p).sort((a, b) => a.e.y - b.e.y);
  ents.forEach(({ id, e, p }) => {
    const ghost = !e.al, bb = bub[id], emo = bb && bb.until > t ? bb.emo : ghost ? 'sleep' : 'happy';
    cx.globalAlpha = ghost ? .45 : 1; cx.fillStyle = '#0006'; cx.beginPath(); cx.ellipse(e.x, e.y + 2, 17, 6, 0, 0, 6.3); cx.fill();
    cx.save(); cx.translate(e.x, e.y - 40); if (e.f < 0) { cx.scale(-1, 1); } cx.drawImage(spr(p.look, emo), -23, 0, 46, 46); cx.restore();
    cx.font = 'bold 13px Galmuri11,monospace'; cx.fillStyle = p.role === 'mafia' ? '#ff7f9c' : '#ece8ff'; cx.strokeStyle = '#07050f'; cx.lineWidth = 3;
    const nm = (p.bot ? '🤖' : '') + p.name + (id === m.id ? ' (나)' : ''); cx.strokeText(nm, e.x, e.y - 46); cx.fillText(nm, e.x, e.y - 46); cx.globalAlpha = 1;
  });
  cx.setTransform(1, 0, 0, 1, 0, 0);
  if (m.alive && SN.vr < 1e4) { // 시야 제한: 어둠 위에 내 주변만 구멍 뚫기
    dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, W, H); dx.fillStyle = 'rgba(5,3,15,.94)'; dx.fillRect(0, 0, W, H);
    dx.globalCompositeOperation = 'destination-out'; const g = dx.createRadialGradient(W / 2, H / 2, SN.vr * .5, W / 2, H / 2, SN.vr);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); dx.fillStyle = g; dx.fillRect(0, 0, W, H); cx.drawImage(dk, 0, 0);
  }
  if (SN.sab && SN.sab.type === 'reactor') { cx.fillStyle = `rgba(255,30,30,${.06 + .1 * pulse})`; cx.fillRect(0, 0, W, H); }
  const s = .09, ox = W - MAP.W * s - 12, oy = 56; // 미니맵
  cx.globalAlpha = .85; cx.fillStyle = '#07050f'; cx.fillRect(ox - 4, oy - 4, MAP.W * s + 8, MAP.H * s + 8); cx.fillStyle = '#6b5ca8'; R.forEach(r => cx.fillRect(ox + r[0] * s, oy + r[1] * s, (r[2] - r[0]) * s, (r[3] - r[1]) * s));
  const dot = (o, c, z) => { cx.fillStyle = c; cx.fillRect(ox + o.x * s - z / 2, oy + o.y * s - z / 2, z, z); };
  if (!maf) m.tasks.filter(x => !x.done).forEach(x => dot(TK[x.id], '#ffd75e', 5));
  if (SN.sab) (SN.sab.type === 'lights' ? ['lights'] : ['r1', 'r2']).forEach(k => pulse > .5 && dot(MAP.FIX[k], '#ff4d4d', 8));
  dot(me, '#7fd9b3', 6); cx.globalAlpha = 1;
}
(function frame() { requestAnimationFrame(frame); if (S && S.phase === 'play' && SN) { draw(); hud(); } })();

/* ---------- 대기실 / 회의 화면 ---------- */
function emoOf(q) {
  const b = bub[q.id]; if (b && b.until > Date.now() && q.alive) return b.emo;
  if (!q.alive) return 'dead'; const s = S;
  if (s.phase === 'vote') return 'think'; if (s.phase === 'end') return (q.role === 'mafia') === (s.winner === '마피아') ? 'happy' : 'sad';
  return s.phase === 'lobby' && !q.ready && q.id !== s.host ? 'wow' : 'happy';
}
const canPick = q => S.phase === 'vote' && S.me.alive && q.alive && q.id !== S.me.id;
function render() {
  const s = S, m = s.me, ph = s.phase, host = s.host === m.id;
  $('#play').classList.toggle('g', ph === 'play');
  $('#ph').textContent = ph === 'lobby' ? PH.lobby + ' · 코드 ' + s.code : PH[ph]; if (ph === 'play') return;
  const sel = m.vote;
  $('#grid').innerHTML = s.players.map(q => {
    const v = s.players.filter(x => x.vote === q.id).length;
    const st = q.left ? '떠남' : !q.conn ? '연결 끊김…' : ph === 'lobby' ? (q.id === s.host || q.ready ? '준비 완료 ✅' : '대기 중') : ph === 'end' && q.role ? ROLE[q.role][0] + ' ' + ROLE[q.role][1] : !q.alive ? '탈락 👻' : ph === 'vote' ? (q.voted ? '투표함 ✅' : '고민 중…') : '생존';
    return `<div class="pc ${q.alive ? '' : 'dead'} ${canPick(q) ? 'pick' : ''} ${sel === q.id ? 'sel' : ''}" data-id="${q.id}">${v ? `<span class="badge">🗳 ${v}</span>` : ''}${mimi(q.look, emoOf(q), 84)}<div class="nm">${q.bot ? '🤖 ' : ''}${q.name}${q.id === s.host ? ' 👑' : ''}${q.id === m.id ? ' (나)' : ''}</div><div class="st">${st}${ph === 'result' && q.vote === 'skip' ? ' · 기권' : ''}</div></div>`;
  }).join('');
  document.querySelectorAll('.pc.pick').forEach(e => e.onclick = () => em('vote', e.dataset.id));
  let h = '';
  if (ph === 'lobby') h = `<div class="role r-win">참가자 ${s.players.length}/${s.max} · ${s.pub ? '공개방' : '비공개방'}</div>${socket.offline ? '<p>오프라인 모드예요. 🤖 AI와 함께 즐겨요!</p>' : '<p>방 코드 <b>' + s.code + '</b> 를 친구에게 알려주세요.</p>'}<p>${MIN}명 이상 모이고 모두 준비하면 방장이 시작할 수 있어요. 사람이 모자라면 방장이 🤖 AI를 추가할 수 있어요.</p>`;
  else {
    const r = ROLE[m.role]; h = `<div class="role r-${m.role}">${r[0]} 나는 ${r[1]}</div>`;
    if (m.role === 'mafia') h += `<p>동료: ${s.players.filter(p => p.role === 'mafia' && p.id !== m.id).map(p => p.name).join(', ') || '없음'}</p>`;
    if (ph === 'end') h = `<div class="role r-win">🏆 ${s.winner} 팀 승리!</div><p>${s.why || ''}</p><p>내 직업은 ${r[1]}였어요. 모든 직업이 공개되었어요.</p>`;
    else {
      if (s.meet) h += `<p>📢 ${tname(s.meet.caller)} 님이 ${s.meet.kind === 'body' ? '<b>' + s.meet.victim + '</b> 님의 시체를 신고했어요!' : '긴급회의를 열었어요!'}</p>`;
      if (ph === 'talk') h += '<p>' + (m.alive ? '누가 수상한지 이야기해요. 곧 투표가 시작돼요.' : '👻 유령이라 투표할 수 없어요. 유령끼리만 대화해요.') + '</p>';
      else if (ph === 'vote') h += '<p>' + (m.alive ? '쫓아낼 친구를 눌러 투표하세요. 확신이 없으면 기권!' : '👻 유령은 투표할 수 없어요.') + '</p>';
      else if (ph === 'result') h += `<div class="role r-win">${s.ej && s.ej.name ? '🚀 ' + s.ej.name + ' 님이 쫓겨났어요' : '아무도 쫓겨나지 않았어요'}</div>${s.ej && s.ej.name ? '<p>' + (s.ej.mafia ? '🔪 마피아였어요!' : '마피아가 아니었어요…') + '</p>' : ''}`;
    }
  }
  $('#info').innerHTML = h;
  const mp = s.players.find(p => p.id === m.id) || {}, n = s.players.length; let c = '';
  if (ph === 'lobby') c = host ? `<button class="b p" id="go" ${n >= MIN && s.players.every(p => p.conn && (p.id === s.host || p.ready)) ? '' : 'disabled'}>게임 시작 (${n}명 · 최소 ${MIN}명)</button><button class="b m s" id="ab" ${n >= s.max ? 'disabled' : ''}>🤖 AI 추가</button><button class="b s" id="rb" ${s.players.some(p => p.bot) ? '' : 'disabled'}>AI 제거</button>` : `<button class="b ${mp.ready ? '' : 'm'}" id="rd">${mp.ready ? '준비 취소' : '준비 완료!'}</button>`;
  else if (ph === 'vote' && m.alive) c = '<button class="b" id="sk">기권하기</button>';
  else if (ph === 'end') c = '<button class="b p" id="bk">대기실로 돌아가기</button>';
  $('#ctl').innerHTML = c;
  const on = (id, f) => $('#' + id) && ($('#' + id).onclick = f);
  on('go', () => em('start')); on('ab', () => em('addbot')); on('rb', () => em('rmbot')); on('rd', () => em('ready')); on('sk', () => em('vote', 'skip')); on('bk', () => em('back'));
}
$('#emos').innerHTML = Object.entries(EMO).map(([k, v]) => `<button data-k="${k}">${v}</button>`).join('');
$('#emos').onclick = e => { const b = e.target.closest('button'); if (b) em('chat', { emo: b.dataset.k }); };
$('#cf').onsubmit = e => { e.preventDefault(); const t = $('#ci').value.trim(); if (t) { em('chat', { text: t }); $('#ci').value = ''; } };
$('#lv').onclick = () => { em('leave'); S = null; go('menu'); };

/* ---------- menu ---------- */
function heroRefresh() { $('#hero').innerHTML = mimi(prof.look, 'happy', 120); $('#nick').value = prof.name; document.body.classList.toggle('calm', !!prof.calm); }
$('#nick').oninput = e => { prof.name = e.target.value.slice(0, 12); save(); };
$('#quick').onclick = () => em('quick', me0());
$('#solo').onclick = () => em('solo', me0());
$('#mk').onclick = () => modal(`<h2>🏠 방 만들기</h2><p>최대 인원: <b id="mv">8</b>명</p><input type="range" id="mx" min="4" max="12" value="8"><p><label><input type="checkbox" id="pb" checked style="width:auto"> 공개방 (목록에 표시)</label></p><div class="row2"><button class="b" id="x">취소</button><button class="b p" id="ok">만들기</button></div>`, () => {
  $('#mx').oninput = e => $('#mv').textContent = e.target.value; $('#x').onclick = closeModal;
  $('#ok').onclick = () => { em('create', { ...me0(), max: +$('#mx').value, pub: $('#pb').checked }); closeModal(); }; });
function loadRooms() { em('list', null, rs => { $('#rooms').innerHTML = rs && rs.length ? rs.map(r => `<button class="b" data-c="${r.code}">${r.code} · ${r.host || ''} · ${r.n}/${r.max}명</button>`).join('') : '<p style="color:#9a8fa0">열려 있는 공개방이 없어요</p>'; }); }
$('#jn').onclick = () => { go('join'); loadRooms(); };
$('#rf').onclick = loadRooms; $('#jb').onclick = () => go('menu');
$('#jgo').onclick = () => em('join', { ...me0(), code: $('#code').value });
$('#rooms').onclick = e => { const b = e.target.closest('button'); if (b) em('join', { ...me0(), code: b.dataset.c }); };
$('#cu').onclick = () => {
  const t = { ...prof.look }, N = ['토끼', '고양이', '곰', '개구리', '여우', '병아리'], H = ['없음', '파티', '왕관', '비니', '꽃', '리본'], G = ['없음', '동그란', '선글라스', '별'];
  const draw = () => modal(`<h2>🎨 캐릭터 꾸미기</h2><div style="display:flex;justify-content:center">${mimi(t, 'happy', 120)}</div><p>모양</p><div class="opts">${N.map((n, i) => `<button class="opt ${t.body === i ? 'on' : ''}" data-k="body" data-v="${i}">${n}</button>`).join('')}</div><p>색상</p><div class="opts">${COL.map((c, i) => `<div class="sw ${t.hue === i ? 'on' : ''}" style="background:${c}" data-k="hue" data-v="${i}"></div>`).join('')}</div><p>모자</p><div class="opts">${H.map((n, i) => `<button class="opt ${t.hat === i ? 'on' : ''}" data-k="hat" data-v="${i}">${n}</button>`).join('')}</div><p>안경</p><div class="opts">${G.map((n, i) => `<button class="opt ${t.glass === i ? 'on' : ''}" data-k="glass" data-v="${i}">${n}</button>`).join('')}</div><button class="b p" id="sv" style="width:100%">저장</button>`, () => {
    $('.mc').onclick = e => { const o = e.target.closest('[data-k]'); if (o) { t[o.dataset.k] = +o.dataset.v; draw(); } };
    $('#sv').onclick = () => { prof.look = t; save(); heroRefresh(); closeModal(); }; });
  draw();
};
$('#ru').onclick = () => modal(`<h2>📖 게임 설명</h2><ul><li><b>🧸 시민</b>: 맵을 돌아다니며 미션(노란 ! 표시)을 해요. 모두의 미션 게이지가 100%가 되면 승리!</li><li><b>🔪 마피아</b>: 가까이 있는 시민을 킬(Q)하고, 벤트(V)로 몰래 이동하고, 방해 공작(F)으로 정전·원자로 위기를 일으켜요.</li><li><b>📢 시체 신고(R) / 🚨 긴급회의</b>: 회의에서 토론하고 투표로 한 명을 쫓아내요. 마피아를 전부 찾으면 시민 승리!</li><li><b>🔦 정전</b>: 시민 시야가 좁아져요. 전기실 패널을 고쳐요.</li><li><b>☢️ 원자로 위기</b>: 35초 안에 원자로와 엔진실의 패널을 <b>동시에</b> 눌러야 해요.</li><li><b>👻 유령</b>: 죽어도 벽을 통과하며 미션을 계속할 수 있어요.</li></ul><p>조작: 이동 WASD/방향키(모바일은 조이스틱) · 사용 E/Space · 킬 Q · 신고 R · 벤트 V · 방해 F</p><p>마피아 수가 시민 수 이상이 되면 마피아 승리예요.</p><button class="b p" onclick="closeModal()" style="width:100%">닫기</button>`);
$('#st').onclick = () => modal(`<h2>⚙️ 설정</h2><p><label><input type="checkbox" id="ca" style="width:auto" ${prof.calm ? 'checked' : ''}> 애니메이션 줄이기</label></p><p>온라인 서버 주소 (Render 주소)</p><input id="serverUrl" placeholder="https://mimi-mafia-xxxx.onrender.com" value="${(localStorage.mm_server || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" style="margin-bottom:10px"><button class="b p" id="saveServer" style="width:100%;margin-bottom:10px">서버 주소 저장 후 새로고침</button><button class="b" id="rs" style="width:100%;margin-bottom:10px">내 정보 초기화</button><button class="b" onclick="closeModal()" style="width:100%">닫기</button>`, () => {
  $('#ca').onchange = e => { prof.calm = e.target.checked; save(); heroRefresh(); };
  $('#saveServer').onclick = () => { const v = $('#serverUrl').value.trim().replace(/\/$/, ''); if (v && !/^https?:\/\//i.test(v)) return toast('서버 주소는 https:// 또는 http://로 시작해야 해요'); localStorage.mm_server = v; location.reload(); };
  $('#rs').onclick = () => { prof = { name: '', look: { body: 0, hue: 0, hat: 0, glass: 0 }, calm: false }; save(); heroRefresh(); closeModal(); }; });
heroRefresh(); setConn();
