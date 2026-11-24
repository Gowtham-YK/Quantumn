@echo off
set ROOT=%~dp0
echo Starting QuantumSafe PQC Scanner...
start "QuantumSafe Backend" cmd /k "cd /d %ROOT%backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8025 --reload"
timeout /t 3 /nobreak >nul
start "QuantumSafe Frontend" cmd /k "cd /d %ROOT%frontend && npm start"
echo Backend:  http://localhost:8025
 echo Frontend: http://localhost:3025
 echo API docs: http://localhost:8025/docs
pause
