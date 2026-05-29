@echo off
echo Iniciando App Ropa...

start "Backend API" powershell -NoExit -Command "cd 'c:\Users\USER\Documents\App Ropa\backend'; node src/index.js"

timeout /t 3 /nobreak >nul

start "Expo Metro" powershell -NoExit -Command "cd 'c:\Users\USER\Documents\App Ropa\mobile'; $env:EXPO_NO_DOTENV=1; node_modules\.bin\expo start --go --lan --clear"

echo.
echo Listo! Escanea el QR en la ventana "Expo Metro" con Expo Go.
echo Tu celular debe estar en el mismo WiFi que esta PC.
echo.
pause
