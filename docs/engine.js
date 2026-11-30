// MIMI MAFIA 게임 엔진 (어몽어스 스타일): 서버(Node)와 브라우저(오프라인 모드)가 똑같이 사용해요.
// 맵, 이동, 미션, 킬/벤트/방해공작, 긴급회의/투표, 승리 판정, AI 플레이어가 모두 여기에 있어요.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.MimiEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
/* ---------- 맵 (클라이언트도 MimiEngine.MAP 으로 같이 써요) ---------- */
const CX = [300, 820, 1340], CY = [240, 640, 1040], RW = 180, RH = 130, CW = 45;
const RN = ['주방', '조종실', '창고', '전기실', '식당', '의무실', '원자로', '엔진실', '보안실'];
const ROOMS = RN.map((n, i) => ({ n, x: CX[i % 3], y: CY[(i / 3) | 0] }));
const EDGES = [[1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [1, 4], [2, 5], [4, 7]]; // 복도로 이어진 방
const RECTS = ROOMS.map(r => [r.x - RW, r.y - RH, r.x + RW, r.y + RH]).concat(EDGES.map(([a, b]) => {
  const A = ROOMS[a], B = ROOMS[b]; return [Math.min(A.x, B.x) - CW, Math.min(A.y, B.y) - CW, Math.max(A.x, B.x) + CW, Math.max(A.y, B.y) + CW];
}));
const TD = [[0, -100, -60, 'seq', '냉장고 정리'], [0, 90, 50, 'hold', '수프 끓이기'], [1, -110, -60, 'time', '항로 설정'], [1, 100, 60, 'seq', '통신 연결'],
  [2, -90, -70, 'hold', '짐 싣기'], [2, 110, 60, 'time', '상자 스캔'], [3, -100, 50, 'seq', '배선 연결'], [3, 100, -60, 'time', '전력 배분'],
  [4, -110, -50, 'hold', '쓰레기 비우기'], [4, 120, 50, 'seq', '커피 내리기'], [5, -100, 60, 'time', '체온 측정'], [5, 100, -60, 'hold', '약 제조'],
  [6, -100, -50, 'seq', '원자로 점검'], [6, 110, 55, 'time', '연료 주입'], [7, -100, 60, 'hold', '엔진 정비'], [7, 100, -60, 'seq', '나사 조이기'],
  [8, -100, -60, 'time', 'CCTV 조정'], [8, 100, 60, 'seq', '보안 코드 입력']];
const TASKS = TD.map((t, i) => ({ id: i, room: t[0], x: ROOMS[t[0]].x + t[1], y: ROOMS[t[0]].y + t[2], kind: t[3], name: t[4] }));
const VENTS = [0, 2, 6, 8].map(i => ({ x: ROOMS[i].x - 130, y: ROOMS[i].y + 90 }));
const FIX = { lights: { x: ROOMS[3].x, y: ROOMS[3].y + 90 }, r1: { x: ROOMS[6].x, y: ROOMS[6].y - 85 }, r2: { x: ROOMS[7].x, y: ROOMS[7].y + 90 } };
const EMG = { x: ROOMS[4].x, y: ROOMS[4].y - 15 };
const MAP = { ROOMS, RECTS, TASKS, VENTS, FIX, EMG, W: 1520, H: 1170 };

const SPEED = 210, TICK = 70, KILLR = 80, USE = 60, REPORT = 120, KCD = 60, SCD = 30, REACT = 35, TALK = 25, VOTE = 25, RES = 5, MIN = 4;
const EMOS = ['happy', 'wow', 'think', 'angry', 'sad'];
const rnd = n => Math.floor(Math.random() * n), uid = () => Math.random().toString(36).slice(2, 8), pick = a => a[rnd(a.length)];
const cl = (s, n) => String(s == null ? '' : s).replace(/[<>&]/g, '').trim().slice(0, n);
const ix = (v, n) => (((parseInt(v) || 0) % n) + n) % n;
const clLook = l => ({ body: ix(l && l.body, 6), hue: ix(l && l.hue, 8), hat: ix(l && l.hat, 6), glass: ix(l && l.glass, 4) });
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const walk = (x, y) => RECTS.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
const can = (x, y) => walk(x - 10, y - 10) && walk(x + 10, y - 10) && walk(x - 10, y + 10) && walk(x + 10, y + 10);
const nearRoom = p => { let b = 0; ROOMS.forEach((q, i) => { if (D(q, p) < D(ROOMS[b], p)) b = i; }); return b; };
const inRoom = (p, i) => Math.abs(p.x - ROOMS[i].x) < RW - 12 && Math.abs(p.y - ROOMS[i].y) < RH - 12;

const createEngine = function (io) {
const rooms = new Map();
const list = r => [...r.players.values()];
const alive = r => list(r).filter(p => p.alive);
const find = (r, id) => list(r).find(p => p.id === id);
function newCode() { let c; do { c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[rnd(24)]).join(''); } while (rooms.has(c)); return c; }
const wipe = r => { clearTimeout(r.timer); clearTimeout(r.gc); clearInterval(r.iv); rooms.delete(r.code); };

// 사람마다 다른 상태 (비밀: 직업, 내 미션, 투표 내용은 허용된 곳에만)
function view(r, p) {
  const end = r.phase === 'end', started = r.phase !== 'lobby', rv = r.phase === 'result' || end;
  const hide = r.phase === 'play' && p.alive && p.role !== 'mafia'; // 게임 중엔 누가 죽었는지 시민은 몰라요
  const M = r.meet;
  return {
    code: r.code, pub: r.pub, max: r.max, phase: r.phase, gid: r.gid, tEnd: r.tEnd, host: r.host, winner: r.winner, why: r.why, log: r.log.slice(-60),
    meet: M && { caller: M.caller, kind: M.kind, victim: M.victim }, ej: r.ej, done: r.done, total: r.total,
    me: { id: p.id, role: started ? p.role : null, alive: p.alive, ready: p.ready, tasks: p.tasks, emg: p.emg, vote: (M && M.votes[p.id]) || null },
    players: list(r).map(q => ({
      id: q.id, name: q.name, look: q.look, alive: hide && q !== p ? true : q.alive, ready: q.ready, conn: q.conn, left: !!q.left, bot: !!q.bot,
      role: (end || (started && p.role === 'mafia' && q.role === 'mafia')) ? q.role : null,
      voted: r.phase === 'vote' ? !!(M && M.votes[q.id]) : false, vote: rv && M ? (M.votes[q.id] || null) : null
    }))
  };
}
function bc(r) { list(r).forEach(p => p.conn && !p.bot && io.to(p.sid).emit('state', view(r, p))); }
function phase(r, ph, sec, fn) {
  clearTimeout(r.timer); r.phase = ph; r.seq++; r.tEnd = sec ? Date.now() + sec * 1000 : 0; if (sec) r.timer = setTimeout(fn, sec * 1000);
  bc(r); botPhase(r);
}

/* ---------- 게임 진행 ---------- */
function spawn(r) { list(r).forEach((p, i, a) => { const t = i / a.length * 6.283; p.x = ROOMS[4].x + Math.cos(t) * 70; p.y = ROOMS[4].y + Math.sin(t) * 55; p.dx = p.dy = 0; p.wp = null; p.goal = null; }); }
function startGame(r) {
  const L = shuffle(list(r)), m = Math.max(1, Math.floor(L.length / 4)), now = Date.now();
  r.gid = (r.gid || 0) + 1; r.done = 0; r.total = 0; r.bodies = []; r.sab = null; r.meet = null; r.ej = null; r.winner = null; r.why = ''; r.chat = [];
  r.scd = now + 30000; r.emgOk = now + 10000;
  L.forEach((p, i) => {
    p.role = i < m ? 'mafia' : 'citizen'; p.alive = true; p.emg = 1; p.kcd = now + KCD * 1000; p.face = 1; p.fix = null;
    p.tasks = p.role === 'mafia' ? [] : shuffle(TASKS.map(t => t.id)).slice(0, 4).map(id => ({ id, done: false })); r.total += p.tasks.length;
  });
  spawn(r); r.log = ['🚀 임무 시작! 시민은 미션을 끝내거나 마피아를 찾아내고, 마피아는 몰래 시민을 없애요.'];
  phase(r, 'play', 0); clearInterval(r.iv); r.iv = setInterval(() => tick(r), TICK);
}
function endGame(r, w, why) {
  clearTimeout(r.timer); clearInterval(r.iv); r.seq++; r.winner = w; r.why = why; r.phase = 'end'; r.tEnd = 0; r.sab = null;
  r.log.push('🏆 ' + w + ' 팀의 승리! ' + why); bc(r);
}
function win(r) {
  if (r.phase === 'end') return true;
  const A = alive(r), m = A.filter(p => p.role === 'mafia').length, c = A.length - m;
  if (!m) endGame(r, '시민', '마피아를 모두 찾아냈어요!');
  else if (m >= c) endGame(r, '마피아', '마피아 수가 시민 수와 같아졌어요!');
  else if (r.total && r.done >= r.total) endGame(r, '시민', '모든 미션을 완료했어요!');
  else return false;
  return true;
}
function move(p, dt) {
  let { dx, dy } = p; const l = Math.hypot(dx, dy); if (!l || p.left) return; dx /= l; dy /= l; if (dx) p.face = dx < 0 ? -1 : 1;
  const s = SPEED * dt, nx = p.x + dx * s, ny = p.y + dy * s;
  if (!p.alive) { p.x = Math.max(0, Math.min(MAP.W, nx)); p.y = Math.max(0, Math.min(MAP.H, ny)); } // 유령은 벽을 통과해요
  else if (can(nx, ny)) { p.x = nx; p.y = ny; } else if (can(nx, p.y)) p.x = nx; else if (can(p.x, ny)) p.y = ny;
}
function snaps(r, now) {
  const L = list(r), s = r.sab, lights = s && s.type === 'lights';
  const sab = s && { type: s.type, left: s.end ? Math.max(0, Math.ceil((s.end - now) / 1000)) : 0, a: now - (s.a || 0) < 2500, b: now - (s.b || 0) < 2500 };
  L.forEach(p => {
    if (!p.conn || p.bot) return;
    const g = !p.alive, vr = g ? 1e4 : p.role === 'mafia' ? 420 : lights ? 130 : 320, seen = q => g || D(q, p) < vr;
    io.to(p.sid).emit('snap', {
      x: p.x | 0, y: p.y | 0, f: p.face, vr, sab, prog: r.total ? r.done / r.total : 0,
      kcd: Math.max(0, Math.ceil((p.kcd - now) / 1000)), scd: Math.max(0, Math.ceil((r.scd - now) / 1000)),
      ps: L.filter(q => q !== p && !q.left && (q.alive ? seen(q) : g)).map(q => [q.id, q.x | 0, q.y | 0, q.face, q.alive ? 1 : 0]),
      bs: r.bodies.filter(seen).map(b => [b.id, b.x | 0, b.y | 0])
    });
  });
}
function tick(r) {
  if (r.phase !== 'play') return; const now = Date.now(), dt = TICK / 1000;
  list(r).forEach(p => { if (p.bot) botAI(r, p, now); else if (!p.conn) p.dx = p.dy = 0; if (r.phase === 'play') move(p, dt); });
  if (r.phase !== 'play') return; // 봇이 회의를 열었거나 게임이 끝났을 수 있어요
  if (r.sab && r.sab.end && now > r.sab.end) return endGame(r, '마피아', '원자로가 폭발했어요! 💥');
  snaps(r, now);
}

/* ---------- 행동 ---------- */
function finishTask(r, p, id) {
  const t = p.tasks.find(x => x.id === id && !x.done); if (!t) return false;
  t.done = true; r.done++; if (!win(r) && !p.bot) bc(r); return true;
}
function doKill(r, k, v) {
  v.alive = false; v.dx = v.dy = 0; r.bodies.push({ id: v.id, x: v.x, y: v.y }); // 시체를 남기고 마피아가 그 자리로 순간이동해요
  k.x = v.x; k.y = v.y; k.wp = null; k.goal = null; k.kcd = Date.now() + KCD * 1000;
  if (!win(r)) bc(r);
}
function assignFix(r) { // 시민 AI 중 가까운 친구들이 수리하러 가요
  const B = alive(r).filter(p => p.bot && p.role !== 'mafia'), now = Date.now(), used = new Set(); B.forEach(b => b.fix = null);
  (r.sab.type === 'lights' ? ['lights'] : ['r1', 'r2']).forEach(k => {
    const c = B.filter(b => !used.has(b)).sort((x, y) => D(x, FIX[k]) - D(y, FIX[k]))[0];
    if (c) { used.add(c); c.fix = k; c.fixAt = now + 2000 + rnd(5000); }
  });
}
function sabotage(r, type) {
  const now = Date.now(); r.sabId = (r.sabId || 0) + 1;
  r.sab = type === 'lights' ? { type, id: r.sabId } : { type, id: r.sabId, end: now + REACT * 1000, a: 0, b: 0 };
  r.scd = now + SCD * 1000; assignFix(r);
}
function doFix(r, key, now) {
  const s = r.sab; if (!s) return;
  if (s.type === 'lights') { if (key === 'lights') r.sab = null; }
  else if (key !== 'lights') { s[key === 'r1' ? 'a' : 'b'] = now; if (now - s.a < 2500 && now - s.b < 2500) r.sab = null; } // 두 곳을 동시에!
}
function meeting(r, c, kind, vid) {
  if (r.phase !== 'play') return;
  const v = vid && find(r, vid), bd = vid && r.bodies.find(x => x.id === vid);
  r.meet = { caller: c.id, kind, victim: v ? v.name : null, votes: {}, at: bd ? { x: bd.x, y: bd.y } : null };
  r.bodies = []; r.sab = null; list(r).forEach(p => { p.dx = p.dy = 0; p.fix = null; });
  r.log.push('📢 ' + c.name + ' 님이 ' + (kind === 'body' && v ? v.name + ' 님의 시체를 신고했어요!' : '긴급회의를 열었어요!'));
  phase(r, 'talk', TALK, () => startVote(r));
}
function startVote(r) { phase(r, 'vote', VOTE, () => tally(r)); }
const checkVote = r => { if (r.phase === 'vote' && alive(r).filter(x => x.conn).every(x => r.meet.votes[x.id])) tally(r); };
function tally(r) {
  if (r.phase !== 'vote') return; clearTimeout(r.timer);
  const c = {}; Object.values(r.meet.votes).forEach(t => c[t] = (c[t] || 0) + 1);
  const top = Math.max(0, ...Object.values(c)), cand = Object.keys(c).filter(k => c[k] === top); let ej = { none: true };
  if (top && cand.length === 1 && cand[0] !== 'skip') {
    const v = find(r, cand[0]); v.alive = false; ej = { id: v.id, name: v.name, mafia: v.role === 'mafia' };
    r.log.push('⚖️ ' + v.name + ' 님이 우주 밖으로 쫓겨났어요. ' + (ej.mafia ? '마피아였어요! 🔪' : '마피아가 아니었어요…'));
  } else r.log.push('⚖️ 아무도 쫓겨나지 않았어요.');
  r.ej = ej; phase(r, 'result', RES, () => resume(r));
}
function resume(r) {
  if (r.phase !== 'result' || win(r)) return; const now = Date.now();
  r.meet = null; r.ej = null; spawn(r); list(r).forEach(p => p.kcd = Math.max(p.kcd, now + KCD * 1000));
  r.scd = Math.max(r.scd, now + 15000); r.emgOk = now + 8000; phase(r, 'play', 0);
}
const see = (q, m) => m.ch === 'all' || (m.ch === 'dead' && !q.alive);
function say(r, p, text, emo) {
  const t = cl(text, 120); emo = EMOS.includes(emo) ? emo : null; if (!t && !emo) return 'empty';
  const now = Date.now(); if (now - (p.lastChat || 0) < 300) return '너무 빨라요!'; p.lastChat = now;
  if (r.phase === 'play') return '회의 중에만 말할 수 있어요 💬';
  const ch = !p.alive && ['talk', 'vote', 'result'].includes(r.phase) ? 'dead' : 'all';
  const m = { id: p.id, name: p.name, text: t, emo, ch, ts: now };
  r.chat.push(m); if (r.chat.length > 80) r.chat.shift();
  list(r).forEach(q => q.conn && !q.bot && see(q, m) && io.to(q.sid).emit('chat', m));
}
function fixHost(r, p) {
  if (r.host !== p.id) return;
  const nh = list(r).find(q => q !== p && q.conn && !q.left && !q.bot) || list(r).find(q => q !== p && !q.left && !q.bot);
  if (nh) { r.host = nh.id; r.log.push('👑 ' + nh.name + ' 님이 새 방장이 되었어요.'); }
}
function cleanup(r) {
  if (list(r).some(p => p.conn && !p.left && !p.bot)) return clearTimeout(r.gc);
  if (r.phase === 'lobby') return wipe(r);
  clearTimeout(r.gc); r.gc = setTimeout(() => wipe(r), 120000);
}

/* ---------- AI 플레이어 ---------- */
const BOTFILL = 6, BOTNAMES = ['몽이', '코코', '두부', '보리', '하루', '나비', '밤이', '구름', '별이', '초코', '찹쌀', '다람'];
const hum = r => list(r).filter(p => !p.bot);
const mkPlayer = (o) => Object.assign({ id: uid(), ready: false, alive: true, role: null, tasks: [], emg: 1, kcd: 0, x: 0, y: 0, dx: 0, dy: 0, face: 1, conn: true }, o);
function addBot(r) {
  const used = list(r).map(p => p.name), fr = BOTNAMES.filter(n => !used.includes(n));
  const p = mkPlayer({ tok: 'bot-' + uid() + uid(), name: fr.length ? pick(fr) : 'AI' + rnd(100), look: clLook({ body: rnd(6), hue: rnd(8), hat: rnd(6), glass: rnd(4) }), ready: true, bot: true });
  r.players.set(p.tok, p); return p;
}
const fillBots = (r, n) => { while (r.players.size < Math.min(n, r.max)) addBot(r); };
function dropBot(r) { const b = list(r).reverse().find(p => p.bot); if (b) r.players.delete(b.tok); return !!b; }
function later(r, min, max, fn) { const seq = r.seq; setTimeout(() => { if (rooms.get(r.code) === r && r.seq === seq) fn(); }, (min + Math.random() * (max - min)) * 1000); }
const botsOf = r => alive(r).filter(p => p.bot);

function nextHop(u, z) { // 방 그래프에서 z로 가는 다음 방
  const prev = { [u]: u }, q = [u];
  while (q.length) { const a = q.shift(); EDGES.forEach(([i, j]) => { const v = i === a ? j : j === a ? i : -1; if (v >= 0 && !(v in prev)) { prev[v] = a; q.push(v); } }); }
  let n = z; while (prev[n] !== u) n = prev[n]; return n;
}
function aim(b, P) { const d = D(b, P) || 1; b.dx = (P.x - b.x) / d; b.dy = (P.y - b.y) / d; }
function steer(b, T) { // 방 중심을 징검다리 삼아 길을 찾아가요
  const z = nearRoom(T);
  if (inRoom(b, z)) { b.wp = null; return aim(b, T); }
  if (b.wp == null) b.wp = nearRoom(b);
  if (D(b, ROOMS[b.wp]) < 24) b.wp = b.wp === z ? null : nextHop(b.wp, z);
  aim(b, b.wp == null ? T : ROOMS[b.wp]);
}
function wander(b, now) {
  if (!b.goal || b.goal.id != null) { const z = ROOMS[rnd(9)]; b.goal = { id: null, x: z.x + rnd(80) - 40, y: z.y + rnd(60) - 30 }; b.work = 0; }
  const g = b.goal;
  if (D(b, g) < 30) { if (!b.work) b.work = now + 1500 + rnd(3000); else if (now > b.work) b.goal = null; } else steer(b, g);
}
function botAI(r, b, now) {
  b.dx = b.dy = 0; if (r.phase !== 'play' || b.left) return;
  const A = alive(r);
  if (b.role === 'mafia') {
    if (!b.alive) return;
    if (!r.sab && now >= r.scd && Math.random() < .012) sabotage(r, Math.random() < .35 ? 'reactor' : 'lights');
    if (b.avoid && now < b.avoid) return wander(b, now);
    const crew = A.filter(p => p.role !== 'mafia');
    if (now >= b.kcd && crew.length) {
      const t = crew.reduce((m, p) => D(p, b) < D(m, b) ? p : m);
      if (D(t, b) < KILLR - 15 && !A.some(p => p !== b && p !== t && p.role !== 'mafia' && D(p, b) < 300)) { doKill(r, b, t); b.avoid = now + 5000; return; } // 목격자가 없을 때만
      return steer(b, t);
    }
    return wander(b, now);
  }
  if (b.alive) { const bd = r.bodies.find(x => D(x, b) < 150); if (bd) return meeting(r, b, 'body', bd.id); }
  if (r.sab && b.alive && b.fix) { // 방해공작 수리
    const f = FIX[b.fix]; if (now < b.fixAt) return;
    if (D(b, f) < 45) doFix(r, b.fix, now); else steer(b, f); return;
  } else b.fix = null;
  const todo = b.tasks.filter(t => !t.done); if (!todo.length) return wander(b, now);
  const g0 = b.goal;
  if (!g0 || g0.id == null || !todo.some(t => t.id === g0.id)) { const t = pick(todo); b.goal = { id: t.id, x: TASKS[t.id].x, y: TASKS[t.id].y }; b.work = 0; }
  const g = b.goal;
  if (D(b, g) < 40) { if (!b.work) b.work = now + 2500 + rnd(3500); else if (now > b.work) { finishTask(r, b, g.id); b.goal = null; b.work = 0; } } else steer(b, g);
}
function botPhase(r) {
  if (r.phase === 'talk') botsOf(r).forEach(b => {
    b.sus = botSus(r, b);
    for (let i = 0, n = 1 + rnd(2); i < n; i++) later(r, 2 + i * 9, 8 + i * 9, () => { if (b.alive) { const [t, e] = botTalk(r, b); say(r, b, t, e); } });
  });
  else if (r.phase === 'vote') botsOf(r).forEach(b => later(r, 3, 16, () => {
    const V = r.meet.votes; if (!b.alive || V[b.id]) return;
    const sp = b.sus && find(r, b.sus), pool = alive(r).filter(p => p !== b && (b.role !== 'mafia' || p.role !== 'mafia'));
    V[b.id] = sp && sp.alive && Math.random() < .85 ? sp.id : Math.random() < .55 || !pool.length ? 'skip' : pick(pool).id; bc(r); checkVote(r);
  }));
}
function botSus(r, b) { // 시체 근처에 있던 친구를 의심하거나, 마피아는 아무나 몰아가요
  const A = alive(r).filter(p => p !== b), at = r.meet && r.meet.at;
  if (b.role === 'mafia') { const c = A.filter(p => p.role !== 'mafia'); return c.length && Math.random() < .7 ? pick(c).id : null; }
  if (!at) return null; const c = A.filter(p => D(p, at) < 380).sort((x, y) => D(x, at) - D(y, at)).slice(0, 3);
  return c.length && Math.random() < .75 ? pick(c).id : null;
}
function botTalk(r, b) {
  const M = r.meet, sp = b.sus && find(r, b.sus), at = M.at;
  if (sp && b.role !== 'mafia' && at) return [sp.name + ' 님이 ' + ROOMS[nearRoom(at)].n + ' 근처에 있었어요. 수상해요!', 'angry'];
  if (sp && b.role === 'mafia') return [sp.name + ' 님이 좀 이상한데요…', 'think'];
  if (M.kind === 'emg') return [pick(['무슨 일이에요?', '긴급회의라니 놀랐어요!', '다들 어디 있었어요?']), 'wow'];
  if (b.role === 'mafia') return [pick(['저는 ' + ROOMS[nearRoom(b)].n + '에서 미션 하고 있었어요.', '저 아니에요! 😅', '다들 침착해요.']), pick([null, 'sad', 'think'])];
  return [pick(['저는 미션 하고 있었어요!', '누가 그랬을까요… 😱', '다들 어디 있었는지 말해봐요.', '의견을 들어볼게요.']), pick([null, 'think', 'wow'])];
}

/* ---------- 소켓 이벤트 ---------- */
io.on('connection', s => {
  const cur = () => { const r = rooms.get(s.data.code); const p = r && r.players.get(s.data.tok); return p ? { r, p } : null; };
  const gm = () => { const m = cur(); return m && m.r.phase === 'play' && m.p.alive ? m : null; };
  const attach = (r, p) => { p.sid = s.id; p.conn = true; clearTimeout(p.dc); clearTimeout(r.gc); s.data.code = r.code; s.data.tok = p.tok; s.join(r.code); };
  const drop = () => {
    const m = cur(); if (!m) return; const { r, p } = m; s.leave(r.code); s.data.code = null;
    if (r.phase === 'lobby' || r.phase === 'end') r.players.delete(p.tok);
    else {
      if (p.role !== 'mafia') { r.total -= p.tasks.filter(t => !t.done).length; p.tasks = p.tasks.filter(t => t.done); }
      p.alive = false; p.conn = false; p.left = true; p.dx = p.dy = 0; r.log.push('🚪 ' + p.name + ' 님이 떠났어요.');
    }
    fixHost(r, p); cleanup(r);
    if (rooms.has(r.code)) { if (r.phase !== 'lobby' && r.phase !== 'end') win(r); bc(r); }
  };
  const add = (r, d) => { const p = mkPlayer({ tok: d.tok, name: cl(d.name, 12) || '미미' + rnd(100), look: clLook(d.look) }); r.players.set(d.tok, p); attach(r, p); if (!r.host) r.host = p.id; return p; };
  const okTok = d => d && typeof d.tok === 'string' && d.tok.length >= 8 && d.tok.length <= 64;
  const mk = d => { const r = { code: newCode(), pub: !!d.pub, max: Math.min(12, Math.max(MIN, parseInt(d.max) || 8)), host: null, players: new Map(), phase: 'lobby', seq: 0, gid: 0, log: [], chat: [], bodies: [], sab: null, meet: null, ej: null, done: 0, total: 0, tEnd: 0, winner: null, why: '' }; rooms.set(r.code, r); return r; };

  s.on('rejoin', (tok, ack) => {
    for (const r of rooms.values()) { const p = typeof tok === 'string' && r.players.get(tok);
      if (p && !p.left) { attach(r, p); bc(r); r.chat.filter(m => see(p, m)).forEach(m => s.emit('chat', m)); return ack && ack({ ok: true }); } }
    ack && ack({ ok: false });
  });
  s.on('list', (_, ack) => ack && ack([...rooms.values()].filter(r => r.pub && r.phase === 'lobby').map(r => ({ code: r.code, n: r.players.size, max: r.max, host: (find(r, r.host) || {}).name })).slice(0, 30)));
  s.on('create', (d, ack) => { if (!okTok(d)) return; drop(); const r = mk(d); add(r, d); bc(r); ack && ack({ ok: true }); });
  s.on('quick', (d, ack) => { if (!okTok(d)) return; drop();
    let r = [...rooms.values()].find(x => x.pub && x.phase === 'lobby' && hum(x).length < x.max);
    if (r) { if (r.players.size >= r.max) dropBot(r); add(r, d); }
    else { r = mk({ pub: true, max: 8 }); add(r, d); fillBots(r, BOTFILL); }
    bc(r); ack && ack({ ok: true }); });
  s.on('join', (d, ack) => { if (!okTok(d)) return; const r = rooms.get(cl(d.code, 4).toUpperCase());
    if (!r) return ack && ack({ ok: false, err: '방을 찾을 수 없어요' });
    if (r.phase !== 'lobby') return ack && ack({ ok: false, err: '이미 시작된 방이에요' });
    if (hum(r).length >= r.max) return ack && ack({ ok: false, err: '방이 가득 찼어요' });
    drop(); if (r.players.size >= r.max) dropBot(r); add(r, d); bc(r); ack && ack({ ok: true }); });
  s.on('ready', () => { const m = cur(); if (m && m.r.phase === 'lobby') { m.p.ready = !m.p.ready; bc(m.r); } });
  s.on('start', (_, ack) => { const m = cur(); if (!m) return; const { r, p } = m, L = list(r);
    if (r.phase !== 'lobby' || r.host !== p.id) return;
    if (L.length < MIN) return ack && ack({ ok: false, err: '최소 ' + MIN + '명이 필요해요' });
    if (!L.every(q => q.conn && (q.id === r.host || q.ready))) return ack && ack({ ok: false, err: '모두 준비해야 해요' });
    startGame(r); });
  s.on('chat', d => { const m = cur(); if (!m || !d) return; const e = say(m.r, m.p, d.text, d.emo); if (e && e !== 'empty') s.emit('toast', e); });
  s.on('mv', d => { const m = cur(); if (!m || !d) return; const c = v => Math.max(-1, Math.min(1, +v || 0)); m.p.dx = c(d.x); m.p.dy = c(d.y); });
  s.on('kill', () => { const m = gm(); if (!m) return; const { r, p } = m;
    if (p.role !== 'mafia' || Date.now() < p.kcd) return;
    const v = alive(r).filter(q => q.role !== 'mafia' && D(q, p) < KILLR).sort((a, b) => D(a, p) - D(b, p))[0]; if (v) doKill(r, p, v); });
  s.on('vent', () => { const m = gm(); if (!m || m.p.role !== 'mafia') return; const p = m.p, i = VENTS.findIndex(v => D(v, p) < USE);
    if (i < 0) return s.emit('toast', '벤트 근처에서 써요 🕳️'); const n = VENTS[(i + 1) % VENTS.length]; p.x = n.x; p.y = n.y; });
  s.on('sab', t => { const m = gm(); if (!m || m.p.role !== 'mafia') return; const { r } = m;
    if (r.sab) return s.emit('toast', '이미 방해공작이 진행 중이에요'); if (Date.now() < r.scd) return s.emit('toast', '아직 쿨타임이에요');
    sabotage(r, t === 'reactor' ? 'reactor' : 'lights'); });
  s.on('fix', k => { const m = gm(); if (!m || m.p.role === 'mafia' || !FIX[k] || !m.r.sab || D(FIX[k], m.p) > USE) return; doFix(m.r, k, Date.now()); });
  s.on('emg', () => { const m = gm(); if (!m) return; const { r, p } = m, now = Date.now();
    if (p.emg < 1 || D(EMG, p) > USE + 10) return; if (now < r.emgOk) return s.emit('toast', '아직 긴급회의를 열 수 없어요');
    p.emg--; meeting(r, p, 'emg'); });
  s.on('report', () => { const m = gm(); if (!m) return; const { r, p } = m, bd = r.bodies.find(b => D(b, p) < REPORT); if (bd) meeting(r, p, 'body', bd.id); });
  s.on('topen', id => { const m = cur(); if (m) m.p.tOpen = Date.now(); });
  s.on('tdone', id => { const m = cur(); if (!m || m.r.phase !== 'play' || m.p.role === 'mafia') return; const { r, p } = m, t = TASKS[id];
    if (!t || D(t, p) > USE + 20 || Date.now() - (p.tOpen || 0) < 1200) return; finishTask(r, p, id); });
  s.on('vote', tid => { const m = cur(); if (!m) return; const { r, p } = m;
    if (r.phase !== 'vote' || !p.alive) return;
    if (tid !== 'skip') { const q = find(r, tid); if (!q || !q.alive || q === p) return; }
    r.meet.votes[p.id] = tid; bc(r); checkVote(r); });
  s.on('back', () => { const m = cur(); if (!m || m.r.phase !== 'end') return; const r = m.r;
    list(r).forEach(p => { p.ready = !!p.bot; p.alive = true; p.role = null; p.tasks = []; p.dx = p.dy = 0; p.fix = null; p.goal = null; });
    [...r.players.values()].filter(p => p.left || !p.conn).forEach(p => r.players.delete(p.tok));
    clearInterval(r.iv); r.phase = 'lobby'; r.log = []; r.chat = []; r.winner = null; r.why = ''; r.meet = null; r.ej = null; r.sab = null; r.bodies = []; r.done = r.total = 0; bc(r); });
  s.on('solo', (d, ack) => { if (!okTok(d)) return; drop(); const r = mk({ pub: false, max: 8 }); add(r, d); fillBots(r, BOTFILL); bc(r); ack && ack({ ok: true }); });
  s.on('addbot', () => { const m = cur(); if (!m) return; const { r, p } = m; if (r.phase !== 'lobby' || r.host !== p.id || r.players.size >= r.max) return; addBot(r); bc(r); });
  s.on('rmbot', () => { const m = cur(); if (!m) return; const { r, p } = m; if (r.phase !== 'lobby' || r.host !== p.id) return; dropBot(r); bc(r); });
  s.on('leave', drop);
  s.on('disconnect', () => { const m = cur(); if (!m) return; const { r, p } = m; p.conn = false; p.dx = p.dy = 0; fixHost(r, p);
    if (r.phase === 'lobby') p.dc = setTimeout(() => { if (!p.conn && r.players.get(p.tok) === p) { r.players.delete(p.tok); fixHost(r, p); cleanup(r); if (rooms.has(r.code)) bc(r); } }, 15000);
    else cleanup(r);
    bc(r); });
});
};
createEngine.MAP = MAP;
return createEngine;
});
