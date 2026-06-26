@echo off
echo ====================================
echo   EIS Web Dashboard - Starting...
echo ====================================
cd /d "C:\Users\HP\Desktop\HAK2\EIS-Web-Frontend-main"
start "" http://127.0.0.1:5174
npm run dev
pause
