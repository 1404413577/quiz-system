export interface AppConfig {
  gemini: {
    apiKey: string
    model: string
  }
  ollama: {
    baseUrl: string
    defaultModel: string
  }
  fileUpload: {
    maxFileSize: number
    supportedFileTypes: string[]
  }
}

const env = import.meta.env

export const appConfig: AppConfig = {
  gemini: {
    apiKey: env.VITE_GEMINI_API_KEY || '',
    model: env.VITE_GEMINI_MODEL || 'gemini-2.0-flash',
  },
  ollama: {
    baseUrl: env.VITE_OLLAMA_BASE_URL || 'http://localhost:11434',
    defaultModel: env.VITE_OLLAMA_DEFAULT_MODEL || 'qwen2.5:7b',
  },
  fileUpload: {
    maxFileSize: Number(env.VITE_MAX_FILE_SIZE) || 10,
    supportedFileTypes: (env.VITE_SUPPORTED_FILE_TYPES || '.txt,.md,.docx')
      .split(',')
      .map((item: string) => item.trim())
      .filter(Boolean),
  },
}
