@echo off
rem Starts CineFeels. Close the two windows it opens to stop it.
if "%~1"=="backend" goto backend
if "%~1"=="site" goto site
start "CineFeels backend" cmd /k call "%~f0" backend
start "CineFeels site" cmd /k call "%~f0" site
exit /b

:backend
cd /d "%~dp0backend"
rem Packages live outside OneDrive so they don't sync between computers
set "CF_ENV=%LOCALAPPDATA%\CineFeels\venv"
set "CF_PY=%LOCALAPPDATA%\Python\pythoncore-3.14-64\python.exe"
if not exist "%CF_PY%" set "CF_PY=python"
if exist "%CF_ENV%\ready.txt" goto run
echo First run: installing the Python packages. This can take several minutes.
"%CF_PY%" -m venv "%CF_ENV%"
if errorlevel 1 goto failed
"%CF_ENV%\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto failed
echo done> "%CF_ENV%\ready.txt"
:run
echo Loading the models. Wait for "Application startup complete".
"%CF_ENV%\Scripts\python.exe" -m uvicorn main:app --reload
exit /b

:site
cd /d "%~dp0frontend"
call npm install
if errorlevel 1 goto failed
call npm run dev -- --open
exit /b

:failed
echo.
echo Something went wrong. Send Claude the message above.
exit /b 1
