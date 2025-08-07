@echo off
chcp 65001 >nul
echo ========================================
echo 智能测验系统 - 小皮面板部署脚本
echo ========================================
echo.

:: 设置变量
set "PROJECT_NAME=quiz-system"
set "BUILD_DIR=dist"
set "PHPSTUDY_ROOT=D:\phpstudy_pro\WWW"
set "DEPLOY_DIR=%PHPSTUDY_ROOT%\%PROJECT_NAME%"

:: 检查是否存在构建目录
if not exist "%BUILD_DIR%" (
    echo ❌ 构建目录不存在，正在执行构建...
    call npm run build
    if errorlevel 1 (
        echo ❌ 构建失败，请检查错误信息
        pause
        exit /b 1
    )
)

echo ✅ 构建目录检查完成

:: 检查小皮面板根目录
if not exist "%PHPSTUDY_ROOT%" (
    echo ❌ 小皮面板根目录不存在: %PHPSTUDY_ROOT%
    echo 💡 请确认小皮面板安装路径是否正确
    pause
    exit /b 1
)

echo ✅ 小皮面板根目录检查完成

:: 显示部署信息
echo.
echo 📋 部署信息：
echo    项目名称: %PROJECT_NAME%
echo    构建目录: %BUILD_DIR%
echo    小皮面板根目录: %PHPSTUDY_ROOT%
echo    部署目标目录: %DEPLOY_DIR%
echo    构建文件数量:
dir /b "%BUILD_DIR%" | find /c /v ""

echo.
echo 📁 构建文件列表：
dir "%BUILD_DIR%" /b

echo.
echo ========================================
echo 🚀 自动部署选项
echo ========================================
echo.
set /p "AUTO_DEPLOY=是否自动复制文件到小皮面板？(y/n): "
if /i "%AUTO_DEPLOY%"=="y" (
    echo.
    echo 📂 创建部署目录...
    if not exist "%DEPLOY_DIR%" (
        mkdir "%DEPLOY_DIR%"
        echo ✅ 创建目录: %DEPLOY_DIR%
    ) else (
        echo ⚠️ 目录已存在: %DEPLOY_DIR%
        set /p "OVERWRITE=是否覆盖现有文件？(y/n): "
        if /i not "%OVERWRITE%"=="y" (
            echo ❌ 取消部署
            goto :manual_steps
        )
    )

    echo.
    echo 📋 复制文件到部署目录...
    xcopy "%BUILD_DIR%\*" "%DEPLOY_DIR%\" /E /Y /I
    if errorlevel 1 (
        echo ❌ 文件复制失败
        goto :manual_steps
    )

    echo ✅ 文件复制完成！
    echo.
    echo 📍 部署位置: %DEPLOY_DIR%
    echo 🌐 访问地址: http://localhost/%PROJECT_NAME%/
    echo.
    echo ========================================
    echo 🎯 下一步操作
    echo ========================================
    echo 1. 打开小皮面板管理界面
    echo 2. 确保 Apache/Nginx 服务正在运行
    echo 3. 访问: http://localhost/%PROJECT_NAME%/
    echo 4. 测试所有功能是否正常
    echo.
    goto :end_deploy
)

:manual_steps
echo.
echo ========================================
echo 🚀 手动部署步骤说明
echo ========================================
echo.
echo 1. 在小皮面板中创建新网站：
echo    - 打开小皮面板管理界面
echo    - 点击"网站" -> "创建网站"
echo    - 域名：quiz-system.local 或 localhost/%PROJECT_NAME%
echo    - 根目录：%DEPLOY_DIR%
echo    - PHP版本：选择"纯静态"或任意版本
echo.
echo 2. 复制构建文件到网站根目录：
echo    - 手动将 %BUILD_DIR% 目录下的所有文件
echo    - 复制到 %DEPLOY_DIR%
echo.
echo 3. 配置服务器重写规则：
echo    - 如果使用 Apache：.htaccess 文件已包含在构建目录中
echo    - 如果使用 Nginx：参考项目根目录的 nginx.conf 文件
echo.
echo 4. 测试部署：
echo    - 访问 http://localhost/%PROJECT_NAME%/
echo    - 检查页面是否正常加载
echo    - 测试路由跳转是否正常
echo.

:end_deploy

:: 询问是否打开构建目录
echo ========================================
set /p "OPEN_DIR=是否打开构建目录？(y/n): "
if /i "%OPEN_DIR%"=="y" (
    start explorer "%BUILD_DIR%"
)

echo.
echo ✅ 部署准备完成！
echo 💡 提示：请按照上述步骤在小皮面板中完成部署
echo.
pause
