# 环境变量配置指南

本文档详细说明了智能测验系统的环境变量配置方法。

## 📋 目录

- [快速开始](#快速开始)
- [环境变量详解](#环境变量详解)
- [服务配置](#服务配置)
- [故障排除](#故障排除)
- [最佳实践](#最佳实践)

## 🚀 快速开始

### 1. 复制配置模板

```bash
cp .env.example .env
```

### 2. 配置必要的环境变量

编辑 `.env` 文件，至少需要配置以下变量：

```env
# Gemini API 配置（如果使用 Gemini 服务）
VITE_GEMINI_API_KEY=your_actual_api_key_here

# Ollama 配置（如果使用本地模型）
VITE_OLLAMA_BASE_URL=http://localhost:11434
```

### 3. 启动应用

```bash
npm run dev
```

## 🔧 环境变量详解

### Gemini API 配置

| 变量名 | 必需 | 默认值 | 说明 |
|--------|------|--------|------|
| `VITE_GEMINI_API_KEY` | 是* | 无 | Gemini API 密钥，从 [Google AI Studio](https://makersuite.google.com/app/apikey) 获取 |
| `VITE_GEMINI_BASE_URL` | 否 | `https://generativelanguage.googleapis.com/v1beta` | Gemini API 基础URL |
| `VITE_GEMINI_MODEL` | 否 | `gemini-1.5-flash` | 使用的 Gemini 模型名称 |

*注：如果只使用 Ollama 服务，则不需要配置 Gemini API Key

### Ollama 配置

| 变量名 | 必需 | 默认值 | 说明 |
|--------|------|--------|------|
| `VITE_OLLAMA_BASE_URL` | 否 | `http://localhost:11434` | Ollama 服务器地址 |
| `VITE_OLLAMA_DEFAULT_MODEL` | 否 | `qwen2.5:7b` | 默认使用的模型 |
| `VITE_OLLAMA_TIMEOUT` | 否 | `30000` | 连接超时时间（毫秒） |
| `VITE_OLLAMA_AVAILABLE_MODELS` | 否 | `qwen2.5:7b,llama3.1:latest,llama3.2:3b,llama3.2:1b` | 可用模型列表（逗号分隔） |

### 应用配置

| 变量名 | 必需 | 默认值 | 说明 |
|--------|------|--------|------|
| `VITE_APP_TITLE` | 否 | `智能测验系统` | 应用标题 |
| `VITE_APP_VERSION` | 否 | `1.0.0` | 应用版本 |
| `VITE_DEV_MODE` | 否 | `true` | 开发模式 |
| `VITE_DEBUG` | 否 | `true` | 调试模式 |

### 文件上传配置

| 变量名 | 必需 | 默认值 | 说明 |
|--------|------|--------|------|
| `VITE_MAX_FILE_SIZE` | 否 | `10` | 最大文件大小（MB） |
| `VITE_SUPPORTED_FILE_TYPES` | 否 | `.txt,.docx,.md` | 支持的文件类型（逗号分隔） |

### 题目生成配置

| 变量名 | 必需 | 默认值 | 说明 |
|--------|------|--------|------|
| `VITE_DEFAULT_QUESTION_COUNT` | 否 | `5` | 默认题目数量 |
| `VITE_MAX_QUESTION_COUNT` | 否 | `50` | 最大题目数量 |
| `VITE_DEFAULT_DIFFICULTY` | 否 | `medium` | 默认难度级别 |
| `VITE_DEFAULT_QUESTION_TYPE` | 否 | `single_choice` | 默认题目类型 |

## 🛠️ 服务配置

### Gemini API 配置

1. **获取 API Key**：
   - 访问 [Google AI Studio](https://makersuite.google.com/app/apikey)
   - 创建新的 API Key
   - 复制 API Key 到 `.env` 文件

2. **配置示例**：
   ```env
   VITE_GEMINI_API_KEY=AIzaSyBJJJJJJJJJJJJJJJJJJJJJJJJJJJJJJJJJ
   VITE_GEMINI_MODEL=gemini-1.5-flash
   ```

### Ollama 配置

1. **安装 Ollama**：
   ```bash
   # macOS
   brew install ollama
   
   # Linux
   curl -fsSL https://ollama.ai/install.sh | sh
   
   # Windows
   # 下载并安装 Ollama for Windows
   ```

2. **下载模型**：
   ```bash
   ollama pull qwen2.5:7b
   ollama pull llama3.1:latest
   ```

3. **启动服务**：
   ```bash
   ollama serve
   ```

4. **配置示例**：
   ```env
   VITE_OLLAMA_BASE_URL=http://localhost:11434
   VITE_OLLAMA_DEFAULT_MODEL=qwen2.5:7b
   VITE_OLLAMA_AVAILABLE_MODELS=qwen2.5:7b,llama3.1:latest,llama3.2:3b
   ```

## 🔍 故障排除

### 常见问题

#### 1. Gemini API 连接失败

**症状**：显示 "Gemini API Key 未设置" 或连接失败

**解决方案**：
- 检查 `.env` 文件中的 `VITE_GEMINI_API_KEY` 是否正确设置
- 确认 API Key 有效且有足够的配额
- 检查网络连接

#### 2. Ollama 连接失败

**症状**：显示 "Ollama连接失败" 或模型不可用

**解决方案**：
- 确认 Ollama 服务正在运行：`ollama serve`
- 检查服务地址是否正确：`VITE_OLLAMA_BASE_URL`
- 确认模型已下载：`ollama list`

#### 3. 文件上传失败

**症状**：文件上传时显示不支持的格式或大小超限

**解决方案**：
- 检查 `VITE_SUPPORTED_FILE_TYPES` 配置
- 调整 `VITE_MAX_FILE_SIZE` 限制
- 确认文件格式正确

### 调试模式

启用调试模式可以获得更详细的错误信息：

```env
VITE_DEBUG=true
VITE_DEV_MODE=true
```

## 📝 最佳实践

### 安全性

1. **保护敏感信息**：
   - 永远不要将 `.env` 文件提交到版本控制
   - 使用强密码和安全的 API Key
   - 定期轮换 API Key

2. **环境分离**：
   ```env
   # 开发环境
   VITE_DEBUG=true
   VITE_DEV_MODE=true
   
   # 生产环境
   VITE_DEBUG=false
   VITE_DEV_MODE=false
   ```

### 性能优化

1. **超时设置**：
   ```env
   # 根据网络情况调整超时时间
   VITE_OLLAMA_TIMEOUT=30000
   ```

2. **模型选择**：
   ```env
   # 选择适合的模型平衡性能和质量
   VITE_OLLAMA_DEFAULT_MODEL=qwen2.5:7b  # 推荐
   ```

### 团队协作

1. **文档化配置**：
   - 在 `.env.example` 中提供所有必要的配置项
   - 为每个配置项添加清晰的注释

2. **版本控制**：
   ```gitignore
   # 确保 .gitignore 包含
   .env
   .env.local
   .env.production
   .env.development
   ```

## 📞 支持

如果遇到配置问题，请：

1. 检查本文档的故障排除部分
2. 查看浏览器控制台的错误信息
3. 确认所有依赖服务正常运行
4. 提交 Issue 时请包含：
   - 错误信息
   - 环境配置（隐藏敏感信息）
   - 操作步骤

---

**注意**：本文档会随着项目更新而更新，请定期查看最新版本。
