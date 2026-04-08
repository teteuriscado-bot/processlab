@echo off
setlocal
cd /d "%~dp0"

echo ======================================
echo   ProcessLab - Primeira instalacao
echo ======================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo Node.js nao encontrado.
  echo Instale o Node.js LTS antes de continuar:
  echo https://nodejs.org/
  echo.
  pause
  exit /b 1
)

echo Instalando dependencias...
call npm install
if errorlevel 1 (
  echo.
  echo Falha na instalacao das dependencias.
  pause
  exit /b 1
)

echo.
echo Dependencias instaladas com sucesso.
echo Agora voce pode usar o arquivo "2-Abrir-ProcessLab-Seguro.bat".
pause
exit /b 0
