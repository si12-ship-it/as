#!/bin/bash
# 더블클릭(맥) 또는 ./start.command (리눅스)로 서버 실행 + 브라우저 열기
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 가 필요해요. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행해 주세요."
  read -n 1 -s -r -p "아무 키나 누르면 닫혀요"; exit 1
fi
[ -d node_modules ] || { echo "처음 한 번만 설치해요..."; npm install; }
export OPEN_BROWSER=1
node server.js
