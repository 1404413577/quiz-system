# 智能测验系统 (Quiz System)

基于 Vue 3 + TypeScript 的智能测验题目生成系统，支持多种 AI 服务和文件导入功能。

## ✨ 功能特性

- 🤖 **多 AI 服务支持**：集成 Gemini API 和本地 Ollama 模型
- 📄 **文件导入**：支持 .txt、.docx、.md 格式文件导入
- 🎯 **多种题型**：单选题、多选题、判断题、填空题、简答题
- 🔧 **灵活配置**：通过环境变量管理所有配置
- 📱 **响应式设计**：完美适配桌面和移动设备
- 🎨 **现代界面**：基于 Vue 3 Composition API 的现代化 UI

## 🚀 快速开始

### 1. 环境配置

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，配置必要的参数
# 至少需要配置 Gemini API Key 或确保 Ollama 服务运行
```

### 2. 安装依赖

```bash
npm install
```

### 3. 启动开发服务器

```bash
npm run dev
```

## 🔧 环境变量配置

详细的环境变量配置说明请参考：[环境变量配置指南](./docs/ENVIRONMENT_SETUP.md)

### 必需配置

```env
# Gemini API 配置（二选一）
VITE_GEMINI_API_KEY=your_gemini_api_key

# 或者使用本地 Ollama
VITE_OLLAMA_BASE_URL=http://localhost:11434
```

### 可选配置

```env
# 应用配置
VITE_APP_TITLE=智能测验系统
VITE_DEBUG=true

# 文件上传配置
VITE_MAX_FILE_SIZE=10
VITE_SUPPORTED_FILE_TYPES=.txt,.docx,.md

# 题目生成配置
VITE_DEFAULT_QUESTION_COUNT=5
VITE_MAX_QUESTION_COUNT=50
```

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```

### Run End-to-End Tests with [Playwright](https://playwright.dev)

```sh
# Install browsers for the first run
npx playwright install

# When testing on CI, must build the project first
npm run build

# Runs the end-to-end tests
npm run test:e2e
# Runs the tests only on Chromium
npm run test:e2e -- --project=chromium
# Runs the tests of a specific file
npm run test:e2e -- tests/example.spec.ts
# Runs the tests in debug mode
npm run test:e2e -- --debug
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```
