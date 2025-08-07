# 小皮面板部署指南

本文档详细说明如何将智能测验系统部署到小皮面板（phpStudy）上运行。

## 📋 部署前准备

### 系统要求
- 小皮面板（phpStudy）已安装并运行
- Apache 或 Nginx 服务已启动
- 项目已完成构建（`npm run build`）

### 文件清单
确保以下文件存在：
- `dist/` 目录（构建后的文件）
- `dist/.htaccess`（Apache 重写规则）
- `nginx.conf`（Nginx 配置参考）

## 🚀 详细部署步骤

### 第一步：在小皮面板创建网站

1. **打开小皮面板管理界面**
   - 启动小皮面板
   - 点击"首页"确保 Apache/Nginx 服务正在运行

2. **创建新网站**
   ```
   点击左侧菜单 "网站" -> "创建网站"
   ```

3. **填写网站信息**
   - **域名**：`quiz-system.local` 或 `localhost/quiz-system`
   - **端口**：`80`（默认）
   - **根目录**：`D:\phpstudy_pro\WWW\quiz-system`
   - **PHP版本**：选择"纯静态"或任意版本
   - **数据库**：不需要（选择"不创建"）

4. **点击"确认"创建网站**

### 第二步：复制构建文件

1. **使用自动部署脚本（推荐）**
   ```bash
   # 在项目根目录运行
   .\deploy.bat
   ```

   脚本会自动：
   - 检查构建文件
   - 创建部署目录
   - 复制所有文件到 `D:\phpstudy_pro\WWW\quiz-system\`

2. **手动复制文件（备选方案）**
   - 打开项目的 `dist` 目录
   - 选择所有文件和文件夹（Ctrl+A）
   - 复制到 `D:\phpstudy_pro\WWW\quiz-system\`
   
   **文件结构应该如下：**
   ```
   D:\phpstudy_pro\WWW\quiz-system\
   ├── index.html
   ├── .htaccess
   └── assets/
       ├── *.css
       ├── *.js
       └── 其他资源文件
   ```

### 第三步：配置服务器重写规则

#### Apache 配置（推荐）

如果使用 Apache，`.htaccess` 文件已经包含在构建目录中，无需额外配置。

**验证 Apache 模块**：
1. 在小皮面板中点击"设置" -> "配置文件" -> "Apache配置文件"
2. 确保以下模块已启用：
   ```apache
   LoadModule rewrite_module modules/mod_rewrite.so
   LoadModule headers_module modules/mod_headers.so
   LoadModule deflate_module modules/mod_deflate.so
   LoadModule expires_module modules/mod_expires.so
   ```

#### Nginx 配置

如果使用 Nginx：
1. 在小皮面板中点击"设置" -> "配置文件" -> "Nginx主配置文件"
2. 在 `http` 块中添加网站配置，参考项目根目录的 `nginx.conf` 文件

### 第四步：配置本地域名解析（可选）

如果使用自定义域名（如 `quiz-system.local`）：

1. **编辑 hosts 文件**
   ```
   文件位置：C:\Windows\System32\drivers\etc\hosts
   ```

2. **添加域名解析**
   ```
   127.0.0.1 quiz-system.local
   ```

### 第五步：测试部署

1. **访问网站**
   ```
   http://localhost/quiz-system/
   或
   http://quiz-system.local/
   ```

2. **功能测试清单**
   - [ ] 首页正常加载
   - [ ] 导航菜单正常工作
   - [ ] 题目生成器页面可访问
   - [ ] 路由跳转正常（无404错误）
   - [ ] 文件上传功能正常
   - [ ] AI服务连接正常

## 🔧 常见问题解决

### 问题1：页面刷新后出现404错误

**原因**：Vue Router history 模式需要服务器重写规则支持

**解决方案**：
- 确保 `.htaccess` 文件存在于网站根目录
- 检查 Apache 的 `mod_rewrite` 模块是否启用
- 如果使用 Nginx，确保配置了正确的 `try_files` 规则

### 问题2：静态资源加载失败

**原因**：MIME 类型配置问题或路径错误

**解决方案**：
1. 检查文件路径是否正确
2. 确保 `.htaccess` 中的 MIME 类型配置生效
3. 在浏览器开发者工具中检查网络请求

### 问题3：CORS 跨域错误

**原因**：AI服务调用时的跨域限制

**解决方案**：
1. 检查 `.htaccess` 中的 CORS 配置
2. 如果问题持续，可能需要配置代理服务器

### 问题4：环境变量不生效

**原因**：生产环境中环境变量的处理方式不同

**解决方案**：
1. 确保 `.env` 文件在构建时被正确处理
2. 检查 Vite 配置中的环境变量设置
3. 在浏览器控制台检查配置是否正确加载

## 📊 性能优化建议

### 1. 启用 Gzip 压缩
确保 `.htaccess` 中的压缩配置生效，可以显著减少文件传输大小。

### 2. 配置缓存策略
静态资源（CSS、JS、图片）设置长期缓存，HTML 文件不缓存。

### 3. 使用 CDN（可选）
对于大型项目，可以考虑将静态资源部署到 CDN。

## 🔒 安全配置

### 1. 隐藏敏感文件
`.htaccess` 已配置禁止访问 `.env` 和配置文件。

### 2. 安全头设置
已配置防止点击劫持、XSS 攻击等安全头。

### 3. 服务器信息隐藏
隐藏 Apache/Nginx 版本信息。

## 📝 维护和更新

### 更新部署
1. 在开发环境中进行修改
2. 运行 `npm run build` 重新构建
3. 将新的 `dist` 目录内容复制到服务器
4. 清除浏览器缓存测试

### 日志监控
- Apache 日志：`D:\phpstudy_pro\Extensions\Apache2.4.39\logs\`
- Nginx 日志：`D:\phpstudy_pro\Extensions\Nginx1.15.11\logs\`

## 🆘 技术支持

如果遇到部署问题：
1. 检查小皮面板的错误日志
2. 查看浏览器开发者工具的控制台错误
3. 确认服务器配置是否正确
4. 参考本文档的常见问题解决方案

---

**部署完成后，您的智能测验系统就可以在小皮面板上正常运行了！** 🎉
