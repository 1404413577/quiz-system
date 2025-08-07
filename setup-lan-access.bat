@echo off
chcp 65001 >nul
echo ========================================
echo 🌐 配置局域网访问
echo ========================================
echo.

:: 获取本机 IP
echo 📋 检测本机 IP 地址...
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /i "IPv4"') do (
    set "ip=%%i"
    setlocal enabledelayedexpansion
    set "ip=!ip: =!"
    if not "!ip!"=="127.0.0.1" (
        echo ✅ 检测到局域网 IP: !ip!
        set "LOCAL_IP=!ip!"
    )
    endlocal
)

echo.
echo ========================================
echo 🔧 小皮面板配置步骤
echo ========================================
echo.
echo 请按照以下步骤配置小皮面板：
echo.
echo 1. 📂 打开小皮面板管理界面
echo.
echo 2. 🔧 配置 Apache 允许外部访问：
echo    - 点击"设置" -> "配置文件" -> "Apache配置文件"
echo    - 找到 "Listen" 配置行
echo    - 确保是: Listen 80
echo    - 如果是: Listen 127.0.0.1:80 请改为: Listen 80
echo.
echo 3. 🌐 配置网站域名：
echo    - 点击"网站" -> 找到 quiz-system 网站
echo    - 点击"设置"
echo    - 在"域名管理"中添加您的 IP 地址
echo.
echo 4. 🔄 重启服务：
echo    - 重启 Apache 服务
echo.

echo ========================================
echo 🛡️ Windows 防火墙配置
echo ========================================
echo.
echo 如果仍无法访问，需要配置防火墙：
echo.
echo 方法一：临时关闭防火墙（测试用）
echo 1. 打开"控制面板" -> "系统和安全" -> "Windows Defender 防火墙"
echo 2. 点击"启用或关闭 Windows Defender 防火墙"
echo 3. 临时关闭专用网络防火墙
echo.
echo 方法二：添加防火墙规则（推荐）
echo 1. 打开"控制面板" -> "系统和安全" -> "Windows Defender 防火墙"
echo 2. 点击"高级设置"
echo 3. 点击"入站规则" -> "新建规则"
echo 4. 选择"端口" -> "TCP" -> "特定本地端口" -> 输入"80"
echo 5. 选择"允许连接" -> 完成设置
echo.

echo ========================================
echo 📱 测试访问
echo ========================================
echo.
if defined LOCAL_IP (
    echo 🌐 局域网访问地址: http://%LOCAL_IP%/quiz-system/
    echo.
    echo 📱 在其他设备上测试：
    echo 1. 确保设备连接同一WiFi
    echo 2. 打开浏览器访问上述地址
    echo 3. 如果无法访问，请检查防火墙设置
) else (
    echo ⚠️ 未检测到有效的局域网 IP 地址
    echo 💡 请手动运行 ipconfig 命令查看网络配置
)

echo.
echo ========================================
echo 🔍 故障排除
echo ========================================
echo.
echo 如果仍无法访问，请检查：
echo.
echo 1. 🔌 网络连接：
echo    - 确保所有设备在同一网络
echo    - 检查路由器设置
echo.
echo 2. 🛡️ 安全软件：
echo    - 临时关闭杀毒软件防火墙
echo    - 检查路由器防火墙设置
echo.
echo 3. 🔧 服务状态：
echo    - 确保 Apache 服务正在运行
echo    - 检查端口 80 是否被占用
echo.
echo 4. 📂 文件权限：
echo    - 确保网站文件可读
echo    - 检查目录权限设置
echo.

set /p "OPEN_FIREWALL=是否打开防火墙设置？(y/n): "
if /i "%OPEN_FIREWALL%"=="y" (
    start firewall.cpl
)

echo.
pause
