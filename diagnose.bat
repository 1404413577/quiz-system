@echo off
chcp 65001 >nul
echo ========================================
echo 🔍 小皮面板部署诊断工具
echo ========================================
echo.

set "DEPLOY_DIR=D:\phpstudy_pro\WWW\quiz-system"
set "BUILD_DIR=dist"

echo 📋 检查部署状态...
echo.

:: 检查小皮面板根目录
echo 1. 检查小皮面板根目录:
if exist "D:\phpstudy_pro\WWW\" (
    echo    ✅ 小皮面板根目录存在
) else (
    echo    ❌ 小皮面板根目录不存在
    echo    💡 请确认小皮面板安装路径
)

:: 检查项目部署目录
echo.
echo 2. 检查项目部署目录:
if exist "%DEPLOY_DIR%" (
    echo    ✅ 部署目录存在: %DEPLOY_DIR%
    echo    📁 目录内容:
    dir "%DEPLOY_DIR%" /b
) else (
    echo    ❌ 部署目录不存在: %DEPLOY_DIR%
    echo    💡 需要创建部署目录
)

:: 检查关键文件
echo.
echo 3. 检查关键文件:
if exist "%DEPLOY_DIR%\index.html" (
    echo    ✅ index.html 存在
) else (
    echo    ❌ index.html 不存在
)

if exist "%DEPLOY_DIR%\.htaccess" (
    echo    ✅ .htaccess 存在
) else (
    echo    ❌ .htaccess 不存在
)

if exist "%DEPLOY_DIR%\assets" (
    echo    ✅ assets 目录存在
) else (
    echo    ❌ assets 目录不存在
)

:: 检查文件权限（简单检查）
echo.
echo 4. 检查文件权限:
if exist "%DEPLOY_DIR%\index.html" (
    attrib "%DEPLOY_DIR%\index.html"
) else (
    echo    ⚠️ 无法检查权限，文件不存在
)

echo.
echo ========================================
echo 🛠️ 建议的解决方案
echo ========================================
echo.

if not exist "%DEPLOY_DIR%\index.html" (
    echo 📋 问题：缺少核心文件
    echo 💡 解决方案：
    echo    1. 运行构建命令: npm run build
    echo    2. 复制 dist 目录所有文件到: %DEPLOY_DIR%
    echo    3. 确保 index.html 在根目录
    echo.
)

echo 📋 403 错误常见解决方案：
echo.
echo 1. 🔄 重新部署文件：
echo    xcopy "%BUILD_DIR%\*" "%DEPLOY_DIR%\" /E /Y /I
echo.
echo 2. 🔧 检查小皮面板设置：
echo    - 确保 Apache 服务正在运行
echo    - 检查网站配置中的根目录路径
echo    - 确认 PHP 版本设置（建议选择"纯静态"）
echo.
echo 3. 🌐 尝试不同的访问方式：
echo    - http://localhost/quiz-system/
echo    - http://127.0.0.1/quiz-system/
echo    - http://localhost/quiz-system/index.html
echo.
echo 4. 📝 检查 Apache 错误日志：
echo    - 位置: D:\phpstudy_pro\Extensions\Apache2.4.39\logs\error.log
echo.

set /p "FIX_DEPLOY=是否立即重新部署文件？(y/n): "
if /i "%FIX_DEPLOY%"=="y" (
    echo.
    echo 🚀 开始重新部署...
    
    if not exist "%DEPLOY_DIR%" (
        mkdir "%DEPLOY_DIR%"
        echo ✅ 创建部署目录
    )
    
    if exist "%BUILD_DIR%" (
        xcopy "%BUILD_DIR%\*" "%DEPLOY_DIR%\" /E /Y /I
        echo ✅ 文件复制完成
        echo.
        echo 🌐 请尝试访问: http://localhost/quiz-system/
    ) else (
        echo ❌ 构建目录不存在，请先运行: npm run build
    )
)

echo.
echo 📞 如果问题仍然存在，请检查：
echo    1. 小皮面板中的网站配置
echo    2. Apache 服务状态
echo    3. 防火墙设置
echo    4. 文件权限设置
echo.
pause
