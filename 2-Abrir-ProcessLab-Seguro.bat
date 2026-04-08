@echo off
setlocal
cd /d "%~dp0"

echo ======================================
echo   ProcessLab - Servidor local seguro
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

if not exist node_modules (
  echo Dependencias nao encontradas. Instalando...
  call npm install
  if errorlevel 1 (
    echo.
    echo Falha ao instalar dependencias.
    pause
    exit /b 1
  )
)

echo Gerando build da aplicacao...
call npm run build
if errorlevel 1 (
  echo.
  echo Falha ao gerar o build.
  pause
  exit /b 1
)

echo.
echo Abrindo o ProcessLab em http://localhost:4010 ...
start "" http://localhost:4010

echo.
echo Servidor em execucao.
echo Para encerrar, feche esta janela.
echo.
node server.js

if errorlevel 1 (
  echo.
  echo O servidor foi encerrado com erro.
  pause
  exit /b 1
)

endlocal
