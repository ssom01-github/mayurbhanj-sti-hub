@echo off
rem Starts a local web server for the website and opens it in the browser.
cd /d "%~dp0"
echo Starting website at http://localhost:8000  (close this window to stop)
rem Open the browser after a short delay so the server is ready first.
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start "" http://localhost:8000"
python -m http.server 8000
if errorlevel 1 (
  echo.
  echo Could not start the server. Either Python is not installed ^(get it from https://www.python.org/downloads/ and tick "Add python to PATH"^),
  echo or port 8000 is already in use ^(close the other server window^).
  pause
)
