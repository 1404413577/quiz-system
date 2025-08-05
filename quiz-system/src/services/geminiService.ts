import { GoogleGenAI } from '@google/genai'

export class GeminiService {
  private ai: GoogleGenAI

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({
      apiKey: apiKey
    })
  }

  // 检查Gemini服务是否可用
  async checkConnection(): Promise<boolean> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: 'Hello'
      })
      return !!response.text
    } catch (error) {
      console.error('Gemini连接失败:', error)
      return false
    }
  }

  // 发送聊天请求
  async chat(prompt: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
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
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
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

// 创建默认实例（使用您的API密钥）
export const geminiService = new GeminiService('AIzaSyAqgE78y8_m4nQ09qHaf7xFSC0T_5ppyMU')
