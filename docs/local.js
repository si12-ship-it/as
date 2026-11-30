// 오프라인 모드: 서버가 없으면 브라우저 안에서 게임 엔진을 직접 돌려요 (AI와 함께 플레이).
(function () {
  if ((typeof window.io === 'function' && localStorage.mm_server) || typeof MimiEngine !== 'function') return; // 진짜 서버가 있으면 사용 안 함
  const srvH = {}, cliH = {}, defer = f => setTimeout(f, 0), fire = (ev, d) => (cliH[ev] || []).forEach(f => f(d));
  let onConn = null;
  const io = { on(ev, f) { if (ev === 'connection') onConn = f; }, to() { return { emit: (ev, d) => defer(() => fire(ev, d)) }; } };
  const s = { id: 'local', data: {}, join() {}, leave() {}, on(ev, f) { srvH[ev] = f; }, emit(ev, d) { defer(() => fire(ev, d)); } };
  MimiEngine(io); onConn(s);
  window.localSocket = {
    connected: true, offline: true,
    on(ev, f) { (cliH[ev] = cliH[ev] || []).push(f); if (ev === 'connect') defer(() => f()); },
    emit(ev, ...a) { const h = srvH[ev]; if (h) h(...a); }
  };
})();
