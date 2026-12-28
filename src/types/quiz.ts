export enum QuestionType {
  SINGLE_CHOICE = 'single_choice',
  MULTIPLE_CHOICE = 'multiple_choice',
  TRUE_FALSE = 'true_false',
  FILL_BLANK = 'fill_blank',
  ESSAY = 'essay',
}

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Option {
  id: string
  text: string
}

export interface Question {
  id: string
  type: QuestionType
  content: string
  options?: Option[]
  correctAnswer: string | string[]
  explanation?: string
  points: number
  createdAt: string
  difficulty?: Difficulty
  topic?: string
}

export interface UserAnswer {
  questionId: string
  answer: string | string[]
  isCorrect?: boolean
  points?: number
}

export interface Quiz {
  id: string
  title: string
  description: string
  questions: Question[]
  totalPoints: number
  timeLimit?: number
  createdAt: string
  source?: 'bank' | 'ai' | 'file'
  topic?: string
  difficulty?: Difficulty
}

export interface QuizResult {
  id: string
  quizId: string
  quizTitle: string
  userAnswers: UserAnswer[]
  score: number
  totalPoints: number
  percentage: number
  completedAt: string
  timeSpent: number
  totalQuestions: number
  correctCount: number
  essayCount?: number
}

export interface QuestionGenerationRequest {
  topic: string
  difficulty: Difficulty
  language: 'zh' | 'en'
  questionTypes: { type: QuestionType; count: number }[]
  context?: string
}

export type AIServiceType = 'gemini' | 'ollama'

export interface AIConfig {
  service: AIServiceType
  geminiApiKey: string
  geminiModel: string
  ollamaBaseUrl: string
  ollamaModel: string
}

export interface UploadedFile {
  fileName: string
  content: string
  wordCount: number
  fileSize: number
}

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  [QuestionType.SINGLE_CHOICE]: '单选题',
  [QuestionType.MULTIPLE_CHOICE]: '多选题',
  [QuestionType.TRUE_FALSE]: '判断题',
  [QuestionType.FILL_BLANK]: '填空题',
  [QuestionType.ESSAY]: '解答题',
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
}
