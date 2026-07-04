@echo off
echo ==========================================
echo   Personal OSINT Report Builder - Start
echo ==========================================
echo.

:: Start backend
echo [1/2] Starting Backend (port 5000)...
start "OSINT Backend" cmd /k "cd /d %~dp0backend && npm run dev"

:: Wait 2 seconds then start frontend
timeout /t 2 /nobreak > nul

echo [2/2] Starting Frontend (port 3000)...
start "OSINT Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both services starting...
echo   Backend:  http://localhost:5000/health
echo   Frontend: http://localhost:3000
echo.
echo Close the terminal windows to stop the application.
pause
