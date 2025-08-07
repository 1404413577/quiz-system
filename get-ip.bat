@echo off
chcp 65001 >nul
echo ========================================
echo 🌐 获取本机 IP 地址
echo ========================================
echo.

echo 📋 本机网络信息：
echo.

:: 获取本机 IP 地址
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /i "IPv4"') do (
    set "ip=%%i"
    setlocal enabledelayedexpansion
    set "ip=!ip: =!"
    if not "!ip!"=="127.0.0.1" (
        echo 🔗 局域网 IP: !ip!
        echo 🌐 访问地址: http://!ip!/quiz-system/
        echo.
    )
    endlocal
)

echo ========================================
echo 📱 移动设备访问方法
echo ========================================
echo.
echo 1. 确保手机/平板与电脑在同一WiFi网络
echo 2. 在移动设备浏览器中输入上面的访问地址
echo 3. 如果无法访问，请检查防火墙设置
echo.

echo ========================================
echo 🔧 小皮面板配置
echo ========================================
echo.
echo 需要在小皮面板中配置允许外部访问：
echo.
echo 1. 打开小皮面板
echo 2. 点击"设置" -> "配置文件" -> "Apache配置文件"
echo 3. 找到 Listen 配置，确保是：
echo    Listen 80
echo    （而不是 Listen 127.0.0.1:80）
echo.
echo 4. 重启 Apache 服务
echo.

pause
