MIMI MAFIA - Render 배포용 전체 프로젝트

이 버전은 index.html, client.js, engine.js, renderer.js 등 모든 게임 파일이 프로젝트 루트에 있는 구조에 맞춰 server.js 경로를 수정했습니다.

Render 설정 (Web Service)
- Root Directory: 비워두기 (저장소 최상위에 package.json이 있을 때)
- Runtime: Node
- Build Command: npm install
- Start Command: npm start

Node.js 18 이상 필요. Render가 제공하는 PORT 환경변수를 자동으로 사용합니다.
로컬 실행: npm install 후 npm start
상태 확인: /healthz 에서 ok 응답
