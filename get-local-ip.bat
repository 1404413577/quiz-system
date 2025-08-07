@echo off
echo Getting local IP address...
echo.

ipconfig | findstr /i "IPv4"

echo.
echo Your quiz system should be accessible at:
echo http://[YOUR_IP]/quiz-system/
echo.
echo Replace [YOUR_IP] with one of the IPv4 addresses shown above
echo (not 127.0.0.1)
echo.
pause
