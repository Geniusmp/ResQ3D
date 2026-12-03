@echo off
setlocal
cd /d "%~dp0"

where.exe npm >nul 2>nul
if errorlevel 1 (
    echo npm was not found. Install Node.js and npm, then try again.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Installing project dependencies...
    call npm install
    if errorlevel 1 (
        echo Dependency installation failed.
        pause
        exit /b 1
    )
)

echo Starting ResQ3D. Vite will choose another port if 5173 is occupied.
echo The website will open in your browser when the server starts.
call npm run dev -- --host 127.0.0.1 --open
if errorlevel 1 (
    echo The development server failed to start. Review the error above.
    pause
    exit /b 1
)
