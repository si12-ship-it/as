@echo off
chcp 65001 >nul
cd /d "%~dp0"
title MIMI MAFIA 서버 (이 창을 닫으면 서버가 꺼져요)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 가 필요해요. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행해 주세요.
  pause
  exit /b
)
if not exist node_modules (
  echo 처음 한 번만 설치해요. 잠시만 기다려 주세요...
  call npm install
)
set OPEN_BROWSER=1
node server.js
echo.
echo 서버가 종료되었어요.
pause
