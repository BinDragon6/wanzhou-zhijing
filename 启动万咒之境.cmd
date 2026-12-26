@echo off
setlocal
cd /d "%~dp0"
title Arcana - local game
set "game=%~n0"
if not exist "arcana\tools\server.mjs" goto standalone
if not exist "node_modules\three\build\three.module.js" goto standalone
if not exist "arcana\assets\art\eclipse-owl.glb" goto standalone
where.exe node.exe >nul 2>&1
if errorlevel 1 goto standalone
echo Opening Arcana on localhost. No internet connection is required.
echo You can close this window after leaving the game.
node.exe arcana\tools\server.mjs --open
if not errorlevel 1 exit /b 0
:standalone
start "" "%~dp0%game:~2%.html"
exit /b 0
