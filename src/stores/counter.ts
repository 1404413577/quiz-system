import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { Quiz, Question, QuizResult, UserAnswer } from '@/types/quiz'

export const useQuizStore = defineStore('quiz', () => {
  // 状态
  const quizzes = ref<Quiz[]>([])
  const currentQuiz = ref<Quiz | null>(null)
  const currentQuestionIndex = ref(0)
  const userAnswers = ref<UserAnswer[]>([])
  const quizResults = ref<QuizResult[]>([])
  const isQuizActive = ref(false)
  const startTime = ref<Date | null>(null)

  // 计算属性
  const currentQuestion = computed(() => {
    if (!currentQuiz.value || currentQuestionIndex.value >= currentQuiz.value.questions.length) {
      return null
    }
    return currentQuiz.value.questions[currentQuestionIndex.value]
  })

  const progress = computed(() => {
    if (!currentQuiz.value) return 0
    return Math.round((currentQuestionIndex.value / currentQuiz.value.questions.length) * 100)
  })

  const isLastQuestion = computed(() => {
    if (!currentQuiz.value) return false
    return currentQuestionIndex.value === currentQuiz.value.questions.length - 1
  })

  const totalQuestions = computed(() => {
    return currentQuiz.value?.questions.length || 0
  })

  // 方法
  function addQuiz(quiz: Quiz) {
    quizzes.value.push(quiz)
    saveToLocalStorage()
  }

  function removeQuiz(quizId: string) {
    const index = quizzes.value.findIndex(q => q.id === quizId)
    if (index > -1) {
      quizzes.value.splice(index, 1)
      saveToLocalStorage()
    }
  }

  function startQuiz(quiz: Quiz) {
    currentQuiz.value = quiz
    currentQuestionIndex.value = 0
    userAnswers.value = []
    isQuizActive.value = true
    startTime.value = new Date()
  }

  function submitAnswer(answer: string | string[]) {
    if (!currentQuestion.value) return

    const userAnswer: UserAnswer = {
      questionId: currentQuestion.value.id,
      answer: answer
    }

    // 检查答案是否正确
    const isCorrect = checkAnswer(currentQuestion.value, answer)
    userAnswer.isCorrect = isCorrect
    userAnswer.points = isCorrect ? currentQuestion.value.points : 0

    // 更新或添加答案
    const existingIndex = userAnswers.value.findIndex(ua => ua.questionId === currentQuestion.value!.id)
    if (existingIndex > -1) {
      userAnswers.value[existingIndex] = userAnswer
    } else {
      userAnswers.value.push(userAnswer)
    }
  }

  function nextQuestion() {
    if (currentQuestionIndex.value < totalQuestions.value - 1) {
      currentQuestionIndex.value++
    }
  }

  function previousQuestion() {
    if (currentQuestionIndex.value > 0) {
      currentQuestionIndex.value--
    }
  }

  function goToQuestion(index: number) {
    if (index >= 0 && index < totalQuestions.value) {
      currentQuestionIndex.value = index
    }
  }

  function finishQuiz(): QuizResult | null {
    if (!currentQuiz.value || !startTime.value) return null

    const endTime = new Date()
    const timeSpent = Math.round((endTime.getTime() - startTime.value.getTime()) / 1000)

    const totalScore = userAnswers.value.reduce((sum, answer) => sum + (answer.points || 0), 0)
    const totalPoints = currentQuiz.value.totalPoints
    const percentage = Math.round((totalScore / totalPoints) * 100)

    const result: QuizResult = {
      id: `result_${Date.now()}`,
      quizId: currentQuiz.value.id,
      userAnswers: [...userAnswers.value],
      score: totalScore,
      totalPoints: totalPoints,
      percentage: percentage,
      completedAt: endTime,
      timeSpent: timeSpent
    }

    quizResults.value.push(result)
    isQuizActive.value = false
    currentQuiz.value = null
    saveToLocalStorage()

    return result
  }

  function checkAnswer(question: Question, userAnswer: string | string[]): boolean {
    if (!question.correctAnswer) return false

    if (Array.isArray(question.correctAnswer)) {
      if (!Array.isArray(userAnswer)) return false
      const sortedCorrect = [...question.correctAnswer].sort()
      const sortedUser = [...userAnswer].sort()
      return JSON.stringify(sortedCorrect) === JSON.stringify(sortedUser)
    } else {
      if (Array.isArray(userAnswer)) return false
      return question.correctAnswer.toLowerCase().trim() === userAnswer.toLowerCase().trim()
    }
  }

  function getUserAnswer(questionId: string): UserAnswer | undefined {
    return userAnswers.value.find(ua => ua.questionId === questionId)
  }

  function resetQuiz() {
    currentQuiz.value = null
    currentQuestionIndex.value = 0
    userAnswers.value = []
    isQuizActive.value = false
    startTime.value = null
  }

  function saveToLocalStorage() {
    localStorage.setItem('quiz-system-quizzes', JSON.stringify(quizzes.value))
    localStorage.setItem('quiz-system-results', JSON.stringify(quizResults.value))
  }

  function loadFromLocalStorage() {
    try {
      const savedQuizzes = localStorage.getItem('quiz-system-quizzes')
      if (savedQuizzes) {
        quizzes.value = JSON.parse(savedQuizzes)
      }

      const savedResults = localStorage.getItem('quiz-system-results')
      if (savedResults) {
        quizResults.value = JSON.parse(savedResults)
      }
    } catch (error) {
      console.error('从本地存储加载数据失败:', error)
    }
  }

  return {
    // 状态
    quizzes,
    currentQuiz,
    currentQuestionIndex,
    userAnswers,
    quizResults,
    isQuizActive,
    startTime,

    // 计算属性
    currentQuestion,
    progress,
    isLastQuestion,
    totalQuestions,

    // 方法
    addQuiz,
    removeQuiz,
    startQuiz,
    submitAnswer,
    nextQuestion,
    previousQuestion,
    goToQuestion,
    finishQuiz,
    checkAnswer,
    getUserAnswer,
    resetQuiz,
    saveToLocalStorage,
    loadFromLocalStorage
  }
})
