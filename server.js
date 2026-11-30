// MIMI MAFIA 서버: 웹 파일(docs 폴더)을 보내주고, 공용 게임 엔진(docs/engine.js)을 실행해요.
const express = require('express'), http = require('http'), { Server } = require('socket.io');
const app = express();
app.get('/healthz', (_, res) => res.send('ok')); // 호스팅 서비스의 상태 확인용
app.use(express.static(__dirname + '/docs'));
const srv = http.createServer(app), io = new Server(srv, { cors: { origin: true, methods: ['GET', 'POST'] } });
require('./docs/engine.js')(io);
const PORT = process.env.PORT || 3000;
srv.listen(PORT, () => {
  console.log('MIMI MAFIA 서버가 켜졌어요 → http://localhost:' + PORT);
  [].concat(...Object.values(require('os').networkInterfaces())).filter(i => (i.family === 'IPv4' || i.family === 4) && !i.internal)
    .forEach(i => console.log('같은 와이파이 친구는 → http://' + i.address + ':' + PORT));
  if (process.env.OPEN_BROWSER) { // start.bat / start.command 가 켜줘요
    const u = 'http://localhost:' + PORT, c = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', u]] : process.platform === 'darwin' ? ['open', [u]] : ['xdg-open', [u]];
    try { require('child_process').spawn(c[0], c[1], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch (e) {}
  }
});
