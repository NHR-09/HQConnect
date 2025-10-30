@echo off
echo Installing admin backend dependencies...
npm install

echo.
echo Starting HQ Connect Admin Backend on port 3001...
echo Make sure main app is running on port 3000!
echo.
npm start