MIMI MAFIA - Render 배포용 프로젝트

Render 설정
- Root Directory: 비워두기
- Build Command: npm install
- Start Command: npm start

이 폴더의 파일을 ZIP 최상위에 그대로 압축해서 업로드하세요.

이동 보정 변경
- 내 캐릭터: 클라이언트 예측 좌표를 직접 사용해 중복 보간/추적 지연 제거
- 다른 플레이어: 기존 스냅샷 보간 유지
- 예측 시간 상한: 55ms -> 85ms (서버 70ms 틱 간격 대응)

참고: 코드 문법 검사는 완료했지만 실제 Render 환경과 여러 기기 간 실시간 체감 테스트는 하지 못했습니다.
