// 题目类型枚举
export enum QuestionType {
  SINGLE_CHOICE = 'single_choice',
  MULTIPLE_CHOICE = 'multiple_choice',
  TRUE_FALSE = 'true_false',
  FILL_BLANK = 'fill_blank',
  ESSAY = 'essay'
}

// 选项接口
export interface Option {
  id: string
  text: string
  isCorrect?: boolean
}

// 题目接口
export interface Question {
  id: string
  type: QuestionType
  title: string
  content: string
  options?: Option[]
  correctAnswer?: string | string[]
  explanation?: string
  points: number
  createdAt: Date
}

// 用户答案接口
export interface UserAnswer {
  questionId: string
  answer: string | string[]
  isCorrect?: boolean
  points?: number
}

// 测验接口
export interface Quiz {
  id: string
  title: string
  description: string
  questions: Question[]
  totalPoints: number
  timeLimit?: number // 分钟
  createdAt: Date
}

// 测验结果接口
export interface QuizResult {
  id: string
  quizId: string
  userAnswers: UserAnswer[]
  score: number
  totalPoints: number
  percentage: number
  completedAt: Date
  timeSpent: number // 秒
}

// 题目生成请求接口
export interface QuestionGenerationRequest {
  topic: string
  questionType: QuestionType
  difficulty: 'easy' | 'medium' | 'hard'
  count: number
  language: 'zh' | 'en'
}

// 题目类型配置接口
export interface QuestionTypeConfig {
  type: QuestionType
  count: number
  enabled: boolean
}

// 混合题型生成请求接口
export interface MixedQuestionGenerationRequest {
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  language: 'zh' | 'en'
  questionTypes: QuestionTypeConfig[]
}

// Ollama响应接口
export interface OllamaResponse {
  model: string
  created_at: string
  response: string
  done: boolean
}
