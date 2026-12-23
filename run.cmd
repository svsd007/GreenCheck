@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PY=.venv-test\Scripts\python.exe"
if not exist "%PY%" (
    python -m venv .venv-test || exit /b 1
)
set "STAMP=.venv-test\greencheck-requirements.txt"
fc /b requirements.txt "%STAMP%" >nul 2>&1
if errorlevel 1 (
    "%PY%" -m pip install --disable-pip-version-check -r requirements.txt || exit /b 1
    copy /y requirements.txt "%STAMP%" >nul || exit /b 1
)
echo Starting GreenCheck...
set "ENTRY=src\Main.py"
if /i "%~1"=="ui" (
    set "ENTRY=src\webapp.py"
    fc /b frontend\package-lock.json frontend\node_modules\.greencheck-lock >nul 2>&1
    if errorlevel 1 (
        call npm --prefix frontend ci || exit /b 1
        copy /y frontend\package-lock.json frontend\node_modules\.greencheck-lock >nul
    )
    call npm --prefix frontend run build || exit /b 1
)
"%PY%" -u -B "%ENTRY%"
if errorlevel 1 (
    echo GreenCheck stopped with an error.
    pause
    exit /b 1
)
exit /b %errorlevel%


