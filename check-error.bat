@echo off
echo ========================================
echo Apache Error Log Check
echo ========================================
echo.

set "ERROR_LOG=D:\phpstudy_pro\Extensions\Apache2.4.39\logs\error.log"

if exist "%ERROR_LOG%" (
    echo Found Apache error log: %ERROR_LOG%
    echo.
    echo Last 10 lines of error log:
    echo ----------------------------------------
    powershell "Get-Content '%ERROR_LOG%' -Tail 10"
    echo ----------------------------------------
) else (
    echo Apache error log not found at: %ERROR_LOG%
    echo.
    echo Please check phpStudy installation path
)

echo.
echo ========================================
echo Common 500 Error Solutions:
echo ========================================
echo.
echo 1. .htaccess syntax error
echo 2. mod_rewrite not enabled
echo 3. AllowOverride not set to All
echo 4. File permissions issue
echo.

pause
