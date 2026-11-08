@echo off
chcp 65001 >nul
echo ========================================================
echo   VideoTyping 개발 서버 동시 실행기 (Backend + Frontend)
echo ========================================================
echo.
echo [1/2] 백엔드(FastAPI :8000) 서버 시작 중...
start "VideoTyping Backend" cmd /k "cd /d %~dp0backend && call .venv\Scripts\activate && uvicorn app.main:app --reload --port 8000"

echo [2/2] 프론트엔드(Next.js :3000) 서버 시작 중...
start "VideoTyping Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo 두 서버가 별도의 터미널 창에서 시작되었습니다!
echo - 프론트엔드: http://localhost:3000
echo - 백엔드 API 문서: http://localhost:8000/docs
echo.
