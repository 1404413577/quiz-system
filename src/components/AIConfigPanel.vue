<script setup lang="ts">
import { ref } from 'vue'
import type { AIConfig } from '@/types/quiz'
import { OllamaService } from '@/services/ollamaService'

const props = defineProps<{ config: AIConfig }>()

const testing = ref(false)
const testResult = ref<{ ok: boolean; message: string } | null>(null)

async function testOllama() {
  testing.value = true
  testResult.value = null
  const ok = await new OllamaService(props.config).checkConnection()
  testing.value = false
  testResult.value = ok
    ? { ok: true, message: '连接成功，Ollama 服务可用' }
    : { ok: false, message: '无法连接，请确认 Ollama 已启动并允许跨域访问' }
}
</script>

<template>
  <div class="ai-panel">
    <div class="ai-panel-head">
      <div>
        <strong>AI 服务配置</strong>
        <p>仅在使用 AI 出题或文件导入时需要配置</p>
      </div>
      <span class="badge badge-violet">可选</span>
    </div>

    <div class="service-tabs" role="tablist" aria-label="AI 服务">
      <button
        type="button"
        class="service-tab"
        :class="{ active: config.service === 'gemini' }"
        role="tab"
        :aria-selected="config.service === 'gemini'"
        @click="config.service = 'gemini'"
      >
        Gemini API
      </button>
      <button
        type="button"
        class="service-tab"
        :class="{ active: config.service === 'ollama' }"
        role="tab"
        :aria-selected="config.service === 'ollama'"
        @click="config.service = 'ollama'"
      >
        本地 Ollama
      </button>
    </div>

    <template v-if="config.service === 'gemini'">
      <div class="field">
        <label class="form-label" for="gemini-key">Gemini API Key</label>
        <input
          id="gemini-key"
          v-model="config.geminiApiKey"
          class="input"
          type="password"
          autocomplete="off"
          spellcheck="false"
          placeholder="AIza..."
        />
        <p class="form-hint">Key 只保存在当前浏览器的 localStorage，请求直接发送到 Google Gemini API，不会经过本站服务器。</p>
      </div>
      <div class="field">
        <label class="form-label" for="gemini-model">模型名称</label>
        <input
          id="gemini-model"
          v-model="config.geminiModel"
          class="input"
          type="text"
          spellcheck="false"
          placeholder="gemini-2.0-flash"
        />
        <p class="form-hint">默认 gemini-2.0-flash，也可以填写其他可用的 Gemini 模型。</p>
      </div>
    </template>

    <template v-else>
      <div class="field">
        <label class="form-label" for="ollama-url">Ollama 服务地址</label>
        <input
          id="ollama-url"
          v-model="config.ollamaBaseUrl"
          class="input"
          type="url"
          spellcheck="false"
          placeholder="http://localhost:11434"
        />
      </div>
      <div class="field">
        <label class="form-label" for="ollama-model">模型名称</label>
        <input
          id="ollama-model"
          v-model="config.ollamaModel"
          class="input"
          type="text"
          spellcheck="false"
          placeholder="qwen2.5:7b"
        />
      </div>
      <div class="ollama-test">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="testing" @click="testOllama">
          <span v-if="testing" class="spinner spinner-dark"></span>
          {{ testing ? '测试中…' : '测试连接' }}
        </button>
        <span
          v-if="testResult"
          class="test-result"
          :class="testResult.ok ? 'text-success' : 'text-danger'"
        >
          {{ testResult.message }}
        </span>
      </div>
      <p class="form-hint">
        需要本机已安装并运行 Ollama。若从网页访问本地服务，请先设置环境变量
        <code>OLLAMA_ORIGINS=*</code> 后重启 Ollama。
      </p>
    </template>
  </div>
</template>

<style scoped>
.ai-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.58);
  border: 1px solid var(--line);
}

.ai-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.ai-panel-head strong {
  font-size: 14px;
  font-weight: 800;
}

.ai-panel-head p {
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted);
}

.service-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  background: rgba(12, 22, 51, 0.05);
}

.service-tab {
  padding: 9px 12px;
  border: none;
  border-radius: 11px;
  background: transparent;
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.service-tab.active {
  background: #fff;
  color: var(--ink);
  box-shadow: 0 4px 12px rgba(24, 44, 92, 0.08);
}

.ollama-test {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.test-result {
  font-size: 12px;
  font-weight: 600;
}

code {
  padding: 1px 5px;
  border-radius: 6px;
  background: rgba(12, 22, 51, 0.07);
  font-family: var(--font-mono);
  font-size: 11.5px;
}
</style>
