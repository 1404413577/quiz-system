import { GoogleGenAI } from '@google/genai'
import { appConfig, isServiceAvailable } from '@/config/env'

export class GeminiService {
  private ai: GoogleGenAI
  private model: string

  constructor(apiKey?: string) {
    // 使用传入的 API Key 或环境变量中的 API Key
    const finalApiKey = apiKey || appConfig.gemini.apiKey

    if (!finalApiKey) {
      throw new Error('Gemini API Key 未设置。请在 .env 文件中设置 VITE_GEMINI_API_KEY')
    }

    this.ai = new GoogleGenAI({
      apiKey: finalApiKey
    })

    this.model = appConfig.gemini.model
  }

  // 检查服务是否可用
  static isAvailable(): boolean {
    return isServiceAvailable.gemini()
  }

  // 检查Gemini服务是否可用
  async checkConnection(): Promise<boolean> {
    try {
      if (!isServiceAvailable.gemini()) {
        console.warn('Gemini API Key 未设置')
        return false
      }

      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: 'Hello'
      })
      return !!response.text
    } catch (error) {
      console.error('Gemini连接失败:', error)
      if (appConfig.app.debug) {
        console.error('错误详情:', error)
      }
      return false
    }
  }

  // 发送聊天请求
  async chat(prompt: string): Promise<string> {
    try {
      if (!isServiceAvailable.gemini()) {
        throw new Error('Gemini API Key 未设置')
      }

      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          thinkingConfig: {
            thinkingBudget: 0 // 禁用思考功能以提高速度
          }
        }
      })
      return response.text || ''
    } catch (error) {
      console.error('Gemini聊天请求失败:', error)
      throw new Error('无法连接到Gemini服务，请检查API密钥是否正确')
    }
  }

  // 流式聊天请求
  async streamChat(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
    try {
      if (!isServiceAvailable.gemini()) {
        throw new Error('Gemini API Key 未设置')
      }

      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          thinkingConfig: {
            thinkingBudget: 0 // 禁用思考功能以提高速度
          }
        }
      })

      // 新的 SDK 不支持流式响应，所以我们模拟流式效果
      const text = response.text || ''
      const words = text.split(' ')
      let currentText = ''

      for (const word of words) {
        currentText += (currentText ? ' ' : '') + word
        onChunk(currentText)
        // 添加小延迟来模拟流式效果
        await new Promise(resolve => setTimeout(resolve, 50))
      }
    } catch (error) {
      console.error('Gemini流式聊天请求失败:', error)
      throw new Error('无法连接到Gemini服务')
    }
  }
}

// 创建默认实例（使用环境变量配置）
export const geminiService = (() => {
  try {
    return new GeminiService()
  } catch (error) {
    console.warn('Gemini 服务初始化失败:', error)
    // 返回一个空的服务实例，所有方法都会抛出错误
    return {
      checkConnection: async () => false,
      chat: async () => { throw new Error('Gemini 服务未正确配置') },
      generateContentStream: async () => { throw new Error('Gemini 服务未正确配置') },
      streamChat: async () => { throw new Error('Gemini 服务未正确配置') }
    } as unknown as GeminiService
  }
})()
