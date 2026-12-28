import type { AIConfig } from '@/types/quiz'
import { appConfig } from '@/config/env'

const STORAGE_KEY = 'quiz-system-ai-config-v1'

export const DEFAULT_AI_CONFIG: AIConfig = {
  service: 'gemini',
  geminiApiKey: appConfig.gemini.apiKey,
  geminiModel: appConfig.gemini.model,
  ollamaBaseUrl: appConfig.ollama.baseUrl,
  ollamaModel: appConfig.ollama.defaultModel,
}

export function loadAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AIConfig>
      return { ...DEFAULT_AI_CONFIG, ...parsed }
    }
  } catch {
    // 忽略损坏的本地配置
  }
  return { ...DEFAULT_AI_CONFIG }
}

export function saveAIConfig(config: AIConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    // 本地存储不可用时忽略
  }
}
