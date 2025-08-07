/**
 * 环境变量配置管理器
 * 统一管理所有环境变量的读取、验证和默认值
 */

// 环境变量接口定义
export interface AppConfig {
  // Gemini API 配置
  gemini: {
    apiKey: string
    baseUrl: string
    model: string
  }
  
  // Ollama 配置
  ollama: {
    baseUrl: string
    defaultModel: string
    timeout: number
    availableModels: string[]
  }
  
  // 应用配置
  app: {
    title: string
    version: string
    devMode: boolean
    debug: boolean
  }
  
  // 文件上传配置
  fileUpload: {
    maxFileSize: number
    supportedFileTypes: string[]
  }
  
  // 题目生成配置
  questionGeneration: {
    defaultCount: number
    maxCount: number
    defaultDifficulty: string
    defaultType: string
  }
}

/**
 * 获取环境变量值，支持默认值
 */
function getEnvVar(key: string, defaultValue?: string): string {
  const value = import.meta.env[key]
  if (value === undefined || value === '') {
    if (defaultValue !== undefined) {
      return defaultValue
    }
    throw new Error(`环境变量 ${key} 未设置且无默认值`)
  }
  return value
}

/**
 * 获取布尔类型环境变量
 */
function getEnvBoolean(key: string, defaultValue: boolean = false): boolean {
  const value = import.meta.env[key]
  if (value === undefined || value === '') {
    return defaultValue
  }
  return value.toLowerCase() === 'true'
}

/**
 * 获取数字类型环境变量
 */
function getEnvNumber(key: string, defaultValue: number): number {
  const value = import.meta.env[key]
  if (value === undefined || value === '') {
    return defaultValue
  }
  const num = parseInt(value, 10)
  if (isNaN(num)) {
    console.warn(`环境变量 ${key} 不是有效数字，使用默认值 ${defaultValue}`)
    return defaultValue
  }
  return num
}

/**
 * 获取数组类型环境变量（逗号分隔）
 */
function getEnvArray(key: string, defaultValue: string[] = []): string[] {
  const value = import.meta.env[key]
  if (value === undefined || value === '') {
    return defaultValue
  }
  return value.split(',').map((item: string) => item.trim()).filter((item: string) => item.length > 0)
}

/**
 * 验证必需的环境变量
 */
function validateRequiredEnvVars(): void {
  const requiredVars: string[] = [
    // 注意：VITE_GEMINI_API_KEY 在开发环境可以为空，但在生产环境应该设置
  ]
  
  const missingVars: string[] = []
  
  requiredVars.forEach((varName: string) => {
    if (!import.meta.env[varName]) {
      missingVars.push(varName)
    }
  })
  
  if (missingVars.length > 0) {
    console.warn('以下环境变量未设置:', missingVars.join(', '))
    console.warn('请检查 .env 文件配置')
  }
}

/**
 * 创建应用配置对象
 */
function createAppConfig(): AppConfig {
  // 验证环境变量
  validateRequiredEnvVars()
  
  return {
    gemini: {
      apiKey: getEnvVar('VITE_GEMINI_API_KEY', ''),
      baseUrl: getEnvVar('VITE_GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta'),
      model: getEnvVar('VITE_GEMINI_MODEL', 'gemini-1.5-flash')
    },
    
    ollama: {
      baseUrl: getEnvVar('VITE_OLLAMA_BASE_URL', 'http://localhost:11434'),
      defaultModel: getEnvVar('VITE_OLLAMA_DEFAULT_MODEL', 'qwen2.5:7b'),
      timeout: getEnvNumber('VITE_OLLAMA_TIMEOUT', 30000),
      availableModels: getEnvArray('VITE_OLLAMA_AVAILABLE_MODELS', [
        'qwen2.5:7b',
        'llama3.1:latest',
        'llama3.2:3b',
        'llama3.2:1b'
      ])
    },
    
    app: {
      title: getEnvVar('VITE_APP_TITLE', '智能测验系统'),
      version: getEnvVar('VITE_APP_VERSION', '1.0.0'),
      devMode: getEnvBoolean('VITE_DEV_MODE', import.meta.env.DEV),
      debug: getEnvBoolean('VITE_DEBUG', import.meta.env.DEV)
    },
    
    fileUpload: {
      maxFileSize: getEnvNumber('VITE_MAX_FILE_SIZE', 10),
      supportedFileTypes: getEnvArray('VITE_SUPPORTED_FILE_TYPES', ['.txt', '.docx', '.md'])
    },
    
    questionGeneration: {
      defaultCount: getEnvNumber('VITE_DEFAULT_QUESTION_COUNT', 5),
      maxCount: getEnvNumber('VITE_MAX_QUESTION_COUNT', 50),
      defaultDifficulty: getEnvVar('VITE_DEFAULT_DIFFICULTY', 'medium'),
      defaultType: getEnvVar('VITE_DEFAULT_QUESTION_TYPE', 'single_choice')
    }
  }
}

/**
 * 检查配置有效性
 */
function validateConfig(config: AppConfig): void {
  const warnings: string[] = []
  
  // 检查 Gemini API Key
  if (!config.gemini.apiKey) {
    warnings.push('Gemini API Key 未设置，Gemini 服务将不可用')
  }
  
  // 检查文件大小限制
  if (config.fileUpload.maxFileSize <= 0) {
    warnings.push('文件大小限制设置无效，将使用默认值 10MB')
    config.fileUpload.maxFileSize = 10
  }
  
  // 检查题目数量限制
  if (config.questionGeneration.defaultCount > config.questionGeneration.maxCount) {
    warnings.push('默认题目数量超过最大限制，将调整为最大值')
    config.questionGeneration.defaultCount = config.questionGeneration.maxCount
  }
  
  // 输出警告信息
  if (warnings.length > 0 && config.app.debug) {
    console.warn('配置验证警告:')
    warnings.forEach(warning => console.warn(`- ${warning}`))
  }
}

/**
 * 导出应用配置实例
 */
export const appConfig: AppConfig = createAppConfig()

// 验证配置
validateConfig(appConfig)

// 在开发模式下输出配置信息
if (appConfig.app.debug) {
  console.log('应用配置已加载:', {
    ...appConfig,
    gemini: {
      ...appConfig.gemini,
      apiKey: appConfig.gemini.apiKey ? '***已设置***' : '未设置'
    }
  })
}

/**
 * 获取配置的便捷方法
 */
export const getConfig = () => appConfig

/**
 * 检查服务是否可用
 */
export const isServiceAvailable = {
  gemini: () => !!appConfig.gemini.apiKey,
  ollama: () => true // Ollama 总是可以尝试连接
}

/**
 * 获取环境信息
 */
export const getEnvironmentInfo = () => ({
  mode: import.meta.env.MODE,
  dev: import.meta.env.DEV,
  prod: import.meta.env.PROD,
  ssr: import.meta.env.SSR
})
