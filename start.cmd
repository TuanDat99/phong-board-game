@echo off
rem Bấm đúp để chơi: mở máy chủ nhỏ trên máy này rồi mở trình duyệt. Đóng cửa sổ này là tắt game.
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node tools\serve.js
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" "http://127.0.0.1:8080/"
  python -m http.server 8080 --bind 127.0.0.1
  goto :eof
)
echo Can cai Node.js (https://nodejs.org) hoac Python de chay game.
pause
