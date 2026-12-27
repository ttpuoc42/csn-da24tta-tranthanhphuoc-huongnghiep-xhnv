@echo off
cd /d "%~dp0"
title So Tay Huong Nghiep XHNV

where node >nul 2>&1
if errorlevel 1 (
    echo Vui long cai dat Node.js truoc khi chay.
    echo https://nodejs.org/
    pause
    exit /b 1
)

echo Dang khoi dong website...
echo Mo trinh duyet tai http://127.0.0.1:5173/
echo Khong dong cua so nay khi su dung website.

node server.mjs
pause
