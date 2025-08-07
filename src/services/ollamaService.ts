import axios from 'axios'
import { appConfig } from '@/config/env'

export class OllamaService {
  private baseUrl: string
  private model: string
  private timeout: number
  private availableModels: string[]

  constructor(baseUrl?: string, model?: string) {
    this.baseUrl = baseUrl || appConfig.ollama.baseUrl
    this.model = model || appConfig.ollama.defaultModel
    this.timeout = appConfig.ollama.timeout
    this.availableModels = appConfig.ollama.availableModels

    if (appConfig.app.debug) {
      console.log('Ollama 服务初始化:', {
        baseUrl: this.baseUrl,
        model: this.model,
        timeout: this.timeout,
        availableModels: this.availableModels
      })
    }
  }

  // 设置模型
  setModel(model: string) {
    this.model = model
  }

  // 获取当前模型
  getCurrentModel(): string {
    return this.model
  }

  // 获取配置的可用模型列表
  getAvailableModels(): string[] {
    return this.availableModels
  }

  // 获取超时时间
  getTimeout(): number {
    return this.timeout
  }

  // 检查Ollama服务是否可用
  async checkConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, {
        timeout: this.timeout
      })
      return response.status === 200
    } catch (error) {
      if (appConfig.app.debug) {
        console.error('Ollama连接失败:', error)
      }
      return false
    }
  }

  // 获取可用模型列表
  async getModels(): Promise<string[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/tags`, {
        timeout: this.timeout
      })
      return response.data.models?.map((model: { name: string }) => model.name) || []
    } catch (error) {
      if (appConfig.app.debug) {
        console.error('获取模型列表失败:', error)
      }
      // 返回配置的可用模型列表作为后备
      return this.availableModels
    }
  }



  // 发送聊天请求
  async chat(prompt: string): Promise<string> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/generate`, {
        model: this.model,
        prompt: prompt,
        stream: false
      }, {
        timeout: this.timeout
      })

      if (response.data && response.data.response) {
        return response.data.response
      } else {
        throw new Error('无效的响应格式')
      }
    } catch (error) {
      console.error('Ollama聊天请求失败:', error)
      throw new Error('无法连接到Ollama服务，请确保Ollama正在运行')
    }
  }

  // 流式聊天请求
  async streamChat(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          prompt: prompt,
          stream: true
        })
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('无法获取响应流')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line)
              if (data.response) {
                onChunk(data.response)
              }
            } catch (parseError) {
              console.warn('解析JSON失败:', line, parseError)
            }
          }
        }
      }
    } catch (error) {
      console.error('流式聊天请求失败:', error)
      throw new Error('无法连接到Ollama服务')
    }
  }
}

// 创建默认实例（使用环境变量配置）
export const ollamaService = new OllamaService()
