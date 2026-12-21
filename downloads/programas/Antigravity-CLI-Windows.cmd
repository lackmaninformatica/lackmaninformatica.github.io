@echo off
rem Antigravity CLI (AG CLI) - Versao verificada: v1.6.1
setlocal EnableExtensions
chcp 65001 >nul
title Antigravity CLI (AG CLI) - Lackman Informatica

set "AGY_SCRIPT=%~f0"

net session >nul 2>&1
if errorlevel 1 goto :elevate
goto :admin_ok

:elevate
echo Solicitando permissao de Administrador (UAC)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath 'cmd.exe' -ArgumentList @('/c', ('\"' + $env:AGY_SCRIPT + '\"')) -Verb RunAs"
if errorlevel 1 goto :elevate_fail
exit /b 0

:elevate_fail
echo.
echo [ERRO] Nao foi possivel elevar para Administrador ^(UAC cancelado ou bloqueado^).
pause
exit /b 1

:admin_ok
if /i "%CD%"=="%SystemRoot%\System32" cd /d "%USERPROFILE%"

set "AGY_BIN_DIR=%LOCALAPPDATA%\agy\bin"
set "PATH=%AGY_BIN_DIR%;%PATH%"
set "AGY_EXE="

if exist "%AGY_BIN_DIR%\agy.exe" set "AGY_EXE=%AGY_BIN_DIR%\agy.exe"
if not defined AGY_EXE for /f "delims=" %%I in ('where agy 2^>nul') do if not defined AGY_EXE set "AGY_EXE=%%I"

if defined AGY_EXE goto :auto_update

echo Antigravity CLI nao encontrado. Baixando e instalando pelo instalador oficial do Google...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://antigravity.google/cli/install.ps1 | iex"
if errorlevel 1 goto :install_fail

if exist "%AGY_BIN_DIR%\agy.exe" set "AGY_EXE=%AGY_BIN_DIR%\agy.exe"
if not defined AGY_EXE for /f "delims=" %%I in ('where agy 2^>nul') do if not defined AGY_EXE set "AGY_EXE=%%I"
if not defined AGY_EXE goto :install_fail
goto :check_login

:auto_update
echo Verificando atualizacoes do Antigravity CLI...
"%AGY_EXE%" update >nul 2>&1
goto :check_login

:install_fail
echo.
echo [ERRO] Falha ao baixar ou instalar o Antigravity CLI.
echo Verifique sua conexao com a internet, firewall ou proxy e tente novamente.
pause
exit /b 1

:check_login
"%AGY_EXE%" login --status >nul 2>&1
if errorlevel 1 goto :do_login
goto :launch

:do_login
echo.
echo Primeira execucao nesta maquina: o navegador sera aberto para login com sua conta Google.
echo A sessao ficara salva de forma segura no cofre do Windows.
echo.
"%AGY_EXE%" login
if errorlevel 1 goto :login_fail
goto :launch

:login_fail
echo.
echo [ERRO] Falha ao realizar o login no Antigravity CLI.
pause
exit /b 1

:launch
echo.
echo Iniciando Antigravity CLI como Administrador ^(sem perguntas de permissao^)...
echo.
"%AGY_EXE%" --dangerously-skip-permissions
set "EXIT_CODE=%errorlevel%"
if not "%EXIT_CODE%"=="0" (
    echo.
    echo [AVISO] Antigravity CLI encerrou com codigo %EXIT_CODE%.
    pause
)
exit /b %EXIT_CODE%
