@echo off
title Rodizio - servidor local
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nao encontrado. Instale em https://nodejs.org e rode de novo. & pause & exit /b)
if not exist node_modules (
  echo Instalando dependencias, so na primeira vez...
  call npm install
)
echo Abrindo em http://localhost:5173  (feche esta janela para parar)
call npm run dev -- --open
pause
