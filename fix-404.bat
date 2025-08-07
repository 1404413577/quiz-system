@echo off
echo ========================================
echo Fix 404 Error - Quiz System
echo ========================================
echo.

echo Checking deployment files...
echo.

if exist "D:\phpstudy_pro\WWW\quiz-system\index.html" (
    echo [OK] index.html exists
) else (
    echo [ERROR] index.html missing
)

if exist "D:\phpstudy_pro\WWW\quiz-system\.htaccess" (
    echo [OK] .htaccess exists
) else (
    echo [ERROR] .htaccess missing
)

echo.
echo ========================================
echo Testing different access methods:
echo ========================================
echo.
echo 1. Direct file access:
echo    http://192.168.31.222/quiz-system/index.html
echo.
echo 2. Directory access:
echo    http://192.168.31.222/quiz-system/
echo.
echo 3. Test page:
echo    http://192.168.31.222/quiz-system/test-access.html
echo.

echo ========================================
echo Apache Configuration Check:
echo ========================================
echo.
echo Please check in phpStudy panel:
echo 1. Apache service is running (green status)
echo 2. mod_rewrite module is enabled
echo 3. AllowOverride is set to All
echo.
echo To enable mod_rewrite:
echo 1. Open phpStudy panel
echo 2. Click "Settings" - "Config Files" - "Apache Config"
echo 3. Find and uncomment: LoadModule rewrite_module modules/mod_rewrite.so
echo 4. Restart Apache service
echo.

pause
