import type { AIConfig } from '@/types/quiz'

export class OllamaService {
  constructor(private readonly config: AIConfig) {}

  get baseUrl(): string {
    return (this.config.ollamaBaseUrl.trim() || 'http://localhost:11434').replace(/\/+$/, '')
  }

  get model(): string {
    return this.config.ollamaModel.trim() || 'qwen2.5:7b'
  }

  async checkConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      })
      return response.ok
    } catch {
      return false
    }
  }

  async generateJson(prompt: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          prompt,
          stream: false,
          format: 'json',
        }),
        signal: AbortSignal.timeout(180000),
      })

      if (!response.ok) {
        const detail = await response.text().catch(() => '')
        throw new Error(`Ollama 请求失败（HTTP ${response.status}）${detail ? `：${detail.slice(0, 120)}` : ''}`)
      }

      const data = (await response.json()) as { response?: string }
      if (!data.response) {
        throw new Error('Ollama 返回格式异常')
      }
      return data.response
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'TimeoutError' || error.name === 'AbortError') {
          throw new Error('Ollama 请求超时，请确认本地模型已启动并正在运行')
        }
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          throw new Error(`无法连接 Ollama（${this.baseUrl}），请确认服务已启动并允许跨域访问`)
        }
        throw error
      }
      throw new Error('Ollama 请求失败，请检查本地服务配置')
    }
  }
}
