import { GoogleGenAI } from '@google/genai'
import type { AIConfig } from '@/types/quiz'

export class GeminiService {
  constructor(private readonly config: AIConfig) {}

  isAvailable(): boolean {
    return Boolean(this.config.geminiApiKey.trim())
  }

  async generateJson(prompt: string): Promise<string> {
    if (!this.isAvailable()) {
      throw new Error('请先在 AI 配置中填写 Gemini API Key')
    }

    const ai = new GoogleGenAI({ apiKey: this.config.geminiApiKey.trim() })
    const model = this.config.geminiModel.trim() || 'gemini-2.0-flash'

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      })

      const text = response.text?.trim()
      if (!text) {
        throw new Error('Gemini 返回了空内容')
      }
      return text
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('API key') || error.message.includes('API_KEY')) {
          throw new Error('Gemini API Key 无效，请检查后重试')
        }
        if (error.message.includes('not found') || error.message.includes('404')) {
          throw new Error(`模型 ${model} 不可用，请更换模型名称`)
        }
        throw new Error(`Gemini 请求失败：${error.message}`)
      }
      throw new Error('Gemini 请求失败，请检查网络或 API 配置')
    }
  }
}
