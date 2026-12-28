# 智能测验系统 · AI Quiz Studio

基于 Vue 3 + TypeScript 的智能测验系统：内置 8 大主题题库，开箱即用；也可以接入 Google Gemini 或本地 Ollama，根据主题或文档生成题目，答题后自动评分并展示逐题解析。

在线体验：https://1404413577.github.io/quiz-system/

## 功能特性

- **内置题库**：JavaScript、Vue 3、CSS、计算机网络、人工智能通识、数据结构与算法、数学与逻辑、综合常识，共 60+ 道精选题目，无需任何配置即可生成测验。
- **AI 出题**：输入任意主题，按题型与数量生成结构化题目；支持 Google Gemini API 与本地 Ollama。
- **文件导入**：支持 `.txt` / `.md` / `.docx`，解析后可编辑内容，再交给 AI 出题。
- **多种题型**：单选、多选、判断、填空、解答题；解答题不计入自动评分，提交后展示参考答案。
- **自动评分与解析**：提交后立即评分，逐题展示正确答案、你的答案与解析。
- **本地持久化**：测验、成绩与答题进度保存在浏览器 localStorage，刷新页面可继续作答。
- **现代界面**：极光渐变、毛玻璃卡片与响应式布局，适配桌面与移动端。

## 快速开始

```bash
npm install
npm run dev
```

开发服务器默认运行在 `http://127.0.0.1:5173`。

## 常用命令

```bash
npm run dev          # 启动开发服务器
npm run type-check   # vue-tsc 类型检查
npm run build        # 类型检查 + 生产构建（dist/）
npm run build:pages  # 构建 GitHub Pages 版本（输出到 docs/，base 为 /quiz-system/）
npm run preview      # 预览构建结果
```

## 部署到 GitHub Pages

仓库已配置 `main` 分支的 `/docs` 目录作为 Pages 来源：

```bash
npm run build:pages
git add docs
git commit -m "build: update GitHub Pages"
git push
```

`scripts/build-pages.mjs` 会以 `/quiz-system/` 为 base 构建到 `docs/`，并复制 `index.html` 为 `404.html` 以及 `quizzes/`、`generator/`、`about/` 路由入口，保证直接访问子路由也能正常打开；同时生成 `.nojekyll`，避免 GitHub Pages 的 Jekyll 忽略下划线开头的构建产物。

## 使用 Docker 部署（从 GitHub 拉取源码）

`Dockerfile` 会在构建阶段从 GitHub 下载仓库源码（默认 `master` 分支），执行 `npm ci && npm run build`，再由 nginx 提供静态站点并支持 SPA 路由回退：

```bash
docker compose up -d --build
```

启动后访问 `http://127.0.0.1:8081`。默认端口为 `8081`，可在 `docker-compose.yml` 中修改。

也可以通过构建参数指定其他仓库或分支：

```bash
docker build \
  --build-arg REPO_OWNER=1404413577 \
  --build-arg REPO_NAME=quiz-system \
  --build-arg BRANCH=master \
  -t quiz-system:latest .
docker run -d --name quiz-system -p 8081:80 quiz-system:latest
```

> 说明：Docker 构建默认使用 `https://registry.npmmirror.com` 安装依赖，可通过 `NPM_REGISTRY` 构建参数覆盖为其他 npm 镜像源。

## AI 配置

不配置 AI 也可以使用全部内置题库。需要 AI 出题时，在「创建测验 → AI 生成 / 文件导入」中配置：

### Google Gemini

1. 在 Google AI Studio 创建 API Key。
2. 在页面中填写 API Key，默认模型为 `gemini-2.0-flash`，也可以填写其他可用模型。
3. Key 只保存在当前浏览器的 localStorage，请求由浏览器直接发送到 Gemini API。

### 本地 Ollama

1. 安装并启动 [Ollama](https://ollama.com/)，拉取模型，例如 `ollama pull qwen2.5:7b`。
2. 允许网页跨域访问本地服务：设置环境变量 `OLLAMA_ORIGINS=*` 后重启 Ollama。
3. 在页面中选择「本地 Ollama」，填写服务地址与模型名称，点击「测试连接」。

> 提示：前端环境变量（`VITE_*`）会被打包进静态文件，不要把真实 API Key 提交到仓库。`.env.example` 仅提供占位模板。

## 评分规则

- 单选题：选项完全一致得分。
- 多选题：全部选对且没有多选才得分。
- 判断题：对 / 错判断一致得分。
- 填空题：忽略大小写、空格与常见标点；支持用 `|` 分隔多个等价答案。
- 解答题：不计入自动评分，提交后展示你的回答与参考答案。

## 数据存储

所有数据保存在浏览器 localStorage：

- `quiz-system-quizzes-v1`：保存的测验
- `quiz-system-results-v1`：成绩记录
- `quiz-system-session-v1`：进行中的答题进度
- `quiz-system-ai-config-v1`：AI 配置（含 Gemini API Key，仅本地）
- `quiz-system-seeded-v1`：首次访问示例测验标记

可在「关于」页面点击「清空本地数据」删除全部记录。

## 技术栈

- Vue 3 + TypeScript + Vite
- Pinia + Vue Router
- `@google/genai`（Gemini）
- Ollama HTTP API
- `mammoth`（.docx 解析，按需动态加载）

## 目录结构

```
src/
  components/      AIConfigPanel、FileUploader
  config/          环境变量默认值
  data/            内置题库
  router/          路由配置
  services/        AI 配置、Gemini/Ollama、出题与文件解析
  stores/          Pinia 测验 store
  types/           类型定义
  views/           首页、我的测验、创建测验、答题、结果、关于
scripts/
  build-pages.mjs  GitHub Pages 构建脚本
docs/              GitHub Pages 构建产物
```
