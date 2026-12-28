import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  QuestionType,
  type Question,
  type Quiz,
  type QuizResult,
  type UserAnswer,
} from '@/types/quiz'
import { buildBankQuiz, createId } from '@/services/questionService'

const QUIZZES_KEY = 'quiz-system-quizzes-v1'
const RESULTS_KEY = 'quiz-system-results-v1'
const SESSION_KEY = 'quiz-system-session-v1'
const SEEDED_KEY = 'quiz-system-seeded-v1'

interface StoredSession {
  quizId: string
  index: number
  answers: Record<string, string | string[]>
  startedAt: string
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 本地存储不可用时忽略
  }
}

export function isAnswerPresent(answer: string | string[] | undefined): boolean {
  if (Array.isArray(answer)) return answer.some((item) => String(item).trim().length > 0)
  return typeof answer === 'string' && answer.trim().length > 0
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[，。,.!?！？；;：:、"'“”‘’()（）]/g, '')
}

function normalizeBoolean(value: unknown): boolean | null {
  const text = String(value ?? '').trim().toLowerCase()
  if (['对', '正确', 'true', 't', 'yes', '是', '√', '1'].includes(text)) return true
  if (['错', '错误', 'false', 'f', 'no', '否', '×', '0'].includes(text)) return false
  return null
}

export function checkAnswer(question: Question, answer: string | string[] | undefined): boolean | undefined {
  if (question.type === QuestionType.ESSAY) return undefined
  if (!isAnswerPresent(answer)) return false

  if (question.type === QuestionType.SINGLE_CHOICE) {
    return String(answer).trim().toUpperCase() === String(question.correctAnswer).trim().toUpperCase()
  }

  if (question.type === QuestionType.MULTIPLE_CHOICE) {
    const selected = (Array.isArray(answer) ? answer : [answer])
      .map((item) => String(item).trim().toUpperCase())
      .filter(Boolean)
      .sort()
    const correct = (Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer])
      .map((item) => String(item).trim().toUpperCase())
      .filter(Boolean)
      .sort()
    return selected.length === correct.length && selected.every((item, index) => item === correct[index])
  }

  if (question.type === QuestionType.TRUE_FALSE) {
    const selected = normalizeBoolean(answer)
    const correct = normalizeBoolean(question.correctAnswer)
    return selected !== null && correct !== null && selected === correct
  }

  if (question.type === QuestionType.FILL_BLANK) {
    const normalized = normalizeText(String(answer))
    const alternatives = String(question.correctAnswer)
      .split(/[|｜]/)
      .map(normalizeText)
      .filter(Boolean)
    return alternatives.includes(normalized)
  }

  return false
}

export const useQuizStore = defineStore('quiz', () => {
  const quizzes = ref<Quiz[]>([])
  const results = ref<QuizResult[]>([])
  const currentQuiz = ref<Quiz | null>(null)
  const currentQuestionIndex = ref(0)
  const answers = ref<Record<string, string | string[]>>({})
  const startedAt = ref<string | null>(null)
  const isActive = ref(false)
  const loaded = ref(false)

  const currentQuestion = computed<Question | null>(() => {
    if (!currentQuiz.value) return null
    return currentQuiz.value.questions[currentQuestionIndex.value] ?? null
  })

  const totalQuestions = computed(() => currentQuiz.value?.questions.length ?? 0)

  const isLastQuestion = computed(
    () => totalQuestions.value > 0 && currentQuestionIndex.value === totalQuestions.value - 1,
  )

  const progress = computed(() => {
    if (totalQuestions.value === 0) return 0
    return Math.round(((currentQuestionIndex.value + 1) / totalQuestions.value) * 100)
  })

  const answeredCount = computed(() => {
    if (!currentQuiz.value) return 0
    return currentQuiz.value.questions.filter((question) => isAnswerPresent(answers.value[question.id])).length
  })

  const stats = computed(() => {
    const attempts = results.value.length
    const averagePercentage =
      attempts > 0
        ? Math.round(results.value.reduce((sum, result) => sum + result.percentage, 0) / attempts)
        : 0
    return {
      quizzes: quizzes.value.length,
      attempts,
      averagePercentage,
      questions: quizzes.value.reduce((sum, quiz) => sum + quiz.questions.length, 0),
    }
  })

  function persist(): void {
    writeJson(QUIZZES_KEY, quizzes.value)
    writeJson(RESULTS_KEY, results.value)
    persistSession()
  }

  function persistSession(): void {
    try {
      if (currentQuiz.value && isActive.value) {
        const session: StoredSession = {
          quizId: currentQuiz.value.id,
          index: currentQuestionIndex.value,
          answers: answers.value,
          startedAt: startedAt.value ?? new Date().toISOString(),
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify(session))
      } else {
        localStorage.removeItem(SESSION_KEY)
      }
    } catch {
      // 忽略本地存储异常
    }
  }

  function seedSampleQuizzes(): void {
    const jsQuiz = buildBankQuiz('javascript', 8)
    jsQuiz.title = 'JavaScript 基础 · 入门测验'
    jsQuiz.description = '8 道题覆盖变量、类型、数组方法与事件循环，适合快速检验前端基础。'

    const aiQuiz = buildBankQuiz('ai', 6)
    aiQuiz.title = '人工智能通识 · 快速测验'
    aiQuiz.description = '从大模型架构到 RAG 与端侧 AI，6 道题建立生成式 AI 基础认知。'

    quizzes.value = [jsQuiz, aiQuiz]
    writeJson(SEEDED_KEY, true)
  }

  function load(): void {
    if (loaded.value) return

    const storedQuizzes = readJson<Quiz[]>(QUIZZES_KEY, [])
    const storedResults = readJson<QuizResult[]>(RESULTS_KEY, [])
    quizzes.value = Array.isArray(storedQuizzes)
      ? storedQuizzes.filter((quiz) => quiz && Array.isArray(quiz.questions))
      : []
    results.value = Array.isArray(storedResults) ? storedResults : []

    if (quizzes.value.length === 0 && !localStorage.getItem(SEEDED_KEY)) {
      seedSampleQuizzes()
      writeJson(QUIZZES_KEY, quizzes.value)
    }

    const session = readJson<StoredSession | null>(SESSION_KEY, null)
    if (session?.quizId) {
      const quiz = quizzes.value.find((item) => item.id === session.quizId)
      if (quiz) {
        currentQuiz.value = quiz
        currentQuestionIndex.value = Math.min(
          Math.max(0, Number(session.index) || 0),
          Math.max(0, quiz.questions.length - 1),
        )
        answers.value = session.answers && typeof session.answers === 'object' ? session.answers : {}
        startedAt.value = session.startedAt || new Date().toISOString()
        isActive.value = true
      } else {
        localStorage.removeItem(SESSION_KEY)
      }
    }

    loaded.value = true
  }

  function addQuiz(quiz: Quiz): Quiz {
    quizzes.value = [quiz, ...quizzes.value]
    persist()
    return quiz
  }

  function removeQuiz(quizId: string): void {
    quizzes.value = quizzes.value.filter((quiz) => quiz.id !== quizId)
    results.value = results.value.filter((result) => result.quizId !== quizId)
    if (currentQuiz.value?.id === quizId) {
      abandonQuiz()
    }
    persist()
  }

  function getQuiz(quizId: string): Quiz | undefined {
    return quizzes.value.find((quiz) => quiz.id === quizId)
  }

  function startQuiz(quiz: Quiz): void {
    currentQuiz.value = quiz
    currentQuestionIndex.value = 0
    answers.value = {}
    startedAt.value = new Date().toISOString()
    isActive.value = true
    persistSession()
  }

  function abandonQuiz(): void {
    currentQuiz.value = null
    currentQuestionIndex.value = 0
    answers.value = {}
    startedAt.value = null
    isActive.value = false
    persistSession()
  }

  function setAnswer(questionId: string, answer: string | string[]): void {
    answers.value = { ...answers.value, [questionId]: answer }
    persistSession()
  }

  function goTo(index: number): void {
    if (!currentQuiz.value) return
    const max = currentQuiz.value.questions.length - 1
    currentQuestionIndex.value = Math.min(Math.max(0, index), Math.max(0, max))
    persistSession()
  }

  function next(): void {
    goTo(currentQuestionIndex.value + 1)
  }

  function previous(): void {
    goTo(currentQuestionIndex.value - 1)
  }

  function finishQuiz(): QuizResult | null {
    const quiz = currentQuiz.value
    if (!quiz) return null

    const userAnswers: UserAnswer[] = []
    let score = 0
    let totalPoints = 0
    let correctCount = 0
    let essayCount = 0

    for (const question of quiz.questions) {
      const answer = answers.value[question.id]
      if (question.type === QuestionType.ESSAY) {
        essayCount += 1
        userAnswers.push({
          questionId: question.id,
          answer: answer ?? '',
          isCorrect: undefined,
          points: 0,
        })
        continue
      }

      totalPoints += question.points
      const isCorrect = checkAnswer(question, answer) === true
      const points = isCorrect ? question.points : 0
      if (isCorrect) {
        score += points
        correctCount += 1
      }
      userAnswers.push({
        questionId: question.id,
        answer: answer ?? '',
        isCorrect,
        points,
      })
    }

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0
    const started = startedAt.value ? new Date(startedAt.value).getTime() : Date.now()
    const timeSpent = Math.max(1, Math.round((Date.now() - started) / 1000))

    const result: QuizResult = {
      id: createId('result'),
      quizId: quiz.id,
      quizTitle: quiz.title,
      userAnswers,
      score,
      totalPoints,
      percentage,
      completedAt: new Date().toISOString(),
      timeSpent,
      totalQuestions: quiz.questions.length,
      correctCount,
      essayCount,
    }

    results.value = [result, ...results.value]
    currentQuiz.value = null
    currentQuestionIndex.value = 0
    answers.value = {}
    startedAt.value = null
    isActive.value = false
    persist()
    return result
  }

  function getResult(resultId: string): QuizResult | undefined {
    return results.value.find((result) => result.id === resultId)
  }

  function getQuizResults(quizId: string): QuizResult[] {
    return results.value
      .filter((result) => result.quizId === quizId)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
  }

  function resetAll(): void {
    quizzes.value = []
    results.value = []
    abandonQuiz()
    try {
      localStorage.removeItem(QUIZZES_KEY)
      localStorage.removeItem(RESULTS_KEY)
      localStorage.removeItem(SESSION_KEY)
      localStorage.setItem(SEEDED_KEY, 'true')
    } catch {
      // 忽略本地存储异常
    }
  }

  return {
    quizzes,
    results,
    currentQuiz,
    currentQuestionIndex,
    answers,
    startedAt,
    isActive,
    loaded,
    currentQuestion,
    totalQuestions,
    isLastQuestion,
    progress,
    answeredCount,
    stats,
    load,
    addQuiz,
    removeQuiz,
    getQuiz,
    startQuiz,
    abandonQuiz,
    setAnswer,
    goTo,
    next,
    previous,
    finishQuiz,
    getResult,
    getQuizResults,
    resetAll,
  }
})
