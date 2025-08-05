<template>
  <div class="quiz-result">
    <div v-if="!result" class="no-result">
      <h2>未找到测验结果</h2>
      <router-link to="/quizzes" class="btn-primary">返回测验列表</router-link>
    </div>

    <div v-else class="result-container">
      <!-- 结果头部 -->
      <div class="result-header">
        <div class="score-circle">
          <div class="score-value">{{ result.percentage }}%</div>
          <div class="score-label">得分</div>
        </div>
        
        <div class="result-info">
          <h1>测验完成！</h1>
          <div class="result-stats">
            <div class="stat">
              <span class="stat-value">{{ result.score }}</span>
              <span class="stat-label">获得分数</span>
            </div>
            <div class="stat">
              <span class="stat-value">{{ result.totalPoints }}</span>
              <span class="stat-label">总分</span>
            </div>
            <div class="stat">
              <span class="stat-value">{{ formatTime(result.timeSpent) }}</span>
              <span class="stat-label">用时</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 成绩评价 -->
      <div class="result-evaluation">
        <div class="evaluation-card" :class="getEvaluationClass(result.percentage)">
          <h3>{{ getEvaluationTitle(result.percentage) }}</h3>
          <p>{{ getEvaluationMessage(result.percentage) }}</p>
        </div>
      </div>

      <!-- 答题详情 -->
      <div class="answer-details">
        <h2>答题详情</h2>
        
        <div class="details-summary">
          <div class="summary-item">
            <span class="summary-label">正确题目：</span>
            <span class="summary-value correct">{{ correctCount }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">错误题目：</span>
            <span class="summary-value incorrect">{{ incorrectCount }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">未答题目：</span>
            <span class="summary-value unanswered">{{ unansweredCount }}</span>
          </div>
        </div>

        <div class="questions-review">
          <div
            v-for="(question, index) in quiz?.questions || []"
            :key="question.id"
            class="question-review"
            :class="getQuestionResultClass(question.id)"
          >
            <div class="question-header">
              <span class="question-number">第{{ index + 1 }}题</span>
              <span class="question-type">{{ getQuestionTypeLabel(question.type) }}</span>
              <span class="question-result">{{ getQuestionResult(question.id) }}</span>
            </div>

            <div class="question-content">
              <p class="question-text">{{ question.content }}</p>

              <!-- 选择题选项 -->
              <div v-if="question.options && question.options.length > 0" class="options-review">
                <div
                  v-for="option in question.options"
                  :key="option.id"
                  class="option-review"
                  :class="{
                    correct: isCorrectOption(question, option.id),
                    selected: isSelectedOption(question.id, option.id),
                    'selected-wrong': isSelectedOption(question.id, option.id) && !isCorrectOption(question, option.id)
                  }"
                >
                  <span class="option-id">{{ option.id }}.</span>
                  <span class="option-text">{{ option.text }}</span>
                  <span v-if="isCorrectOption(question, option.id)" class="correct-mark">✓</span>
                  <span v-if="isSelectedOption(question.id, option.id) && !isCorrectOption(question, option.id)" class="wrong-mark">✗</span>
                </div>
              </div>

              <!-- 文本答案 -->
              <div v-else class="text-answer-review">
                <div class="user-answer">
                  <strong>你的答案：</strong>
                  <span>{{ getUserAnswerText(question.id) || '未作答' }}</span>
                </div>
                <div class="correct-answer">
                  <strong>正确答案：</strong>
                  <span>{{ question.correctAnswer }}</span>
                </div>
              </div>

              <!-- 解析 -->
              <div v-if="question.explanation" class="explanation">
                <strong>解析：</strong>
                <span>{{ question.explanation }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="result-actions">
        <router-link to="/quizzes" class="btn-secondary">返回测验列表</router-link>
        <button @click="retakeQuiz" class="btn-primary">重新测验</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuizStore } from '@/stores/counter'
import type { QuizResult, Quiz, Question, QuestionType } from '@/types/quiz'

const route = useRoute()
const router = useRouter()
const quizStore = useQuizStore()

// 响应式数据
const result = ref<QuizResult | null>(null)
const quiz = ref<Quiz | null>(null)

// 计算属性
const correctCount = computed(() => {
  return result.value?.userAnswers.filter(answer => answer.isCorrect).length || 0
})

const incorrectCount = computed(() => {
  return result.value?.userAnswers.filter(answer => answer.isCorrect === false).length || 0
})

const unansweredCount = computed(() => {
  const totalQuestions = quiz.value?.questions.length || 0
  const answeredQuestions = result.value?.userAnswers.length || 0
  return totalQuestions - answeredQuestions
})

// 格式化时间
function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}分${remainingSeconds}秒`
}

// 获取评价等级
function getEvaluationClass(percentage: number): string {
  if (percentage >= 90) return 'excellent'
  if (percentage >= 80) return 'good'
  if (percentage >= 70) return 'fair'
  if (percentage >= 60) return 'pass'
  return 'fail'
}

function getEvaluationTitle(percentage: number): string {
  if (percentage >= 90) return '优秀！'
  if (percentage >= 80) return '良好！'
  if (percentage >= 70) return '中等'
  if (percentage >= 60) return '及格'
  return '需要努力'
}

function getEvaluationMessage(percentage: number): string {
  if (percentage >= 90) return '恭喜你！你的表现非常出色，掌握得很好。'
  if (percentage >= 80) return '做得不错！你对这个主题有很好的理解。'
  if (percentage >= 70) return '还可以，但还有提升的空间。'
  if (percentage >= 60) return '刚好及格，建议多加练习。'
  return '需要更多的学习和练习来提高成绩。'
}

// 获取题目结果类别
function getQuestionResultClass(questionId: string): string {
  const userAnswer = result.value?.userAnswers.find(answer => answer.questionId === questionId)
  if (!userAnswer) return 'unanswered'
  return userAnswer.isCorrect ? 'correct' : 'incorrect'
}

// 获取题目结果文本
function getQuestionResult(questionId: string): string {
  const userAnswer = result.value?.userAnswers.find(answer => answer.questionId === questionId)
  if (!userAnswer) return '未作答'
  return userAnswer.isCorrect ? '正确' : '错误'
}

// 获取题目类型标签
function getQuestionTypeLabel(type: QuestionType): string {
  const labels = {
    single_choice: '单选题',
    multiple_choice: '多选题',
    true_false: '判断题',
    fill_blank: '填空题',
    essay: '解答题'
  }
  return labels[type] || type
}

// 检查是否为正确选项
function isCorrectOption(question: Question, optionId: string): boolean {
  if (Array.isArray(question.correctAnswer)) {
    return question.correctAnswer.includes(optionId)
  }
  return question.correctAnswer === optionId
}

// 检查是否为用户选择的选项
function isSelectedOption(questionId: string, optionId: string): boolean {
  const userAnswer = result.value?.userAnswers.find(answer => answer.questionId === questionId)
  if (!userAnswer) return false
  
  if (Array.isArray(userAnswer.answer)) {
    return userAnswer.answer.includes(optionId)
  }
  return userAnswer.answer === optionId
}

// 获取用户答案文本
function getUserAnswerText(questionId: string): string {
  const userAnswer = result.value?.userAnswers.find(answer => answer.questionId === questionId)
  if (!userAnswer) return ''
  
  if (Array.isArray(userAnswer.answer)) {
    return userAnswer.answer.join(', ')
  }
  return userAnswer.answer
}

// 重新测验
function retakeQuiz() {
  if (quiz.value) {
    quizStore.startQuiz(quiz.value)
    router.push('/quiz')
  }
}

// 加载数据
function loadData() {
  const resultId = route.params.id as string
  
  // 查找结果
  const foundResult = quizStore.quizResults.find(r => r.id === resultId)
  if (!foundResult) {
    router.push('/quizzes')
    return
  }
  
  result.value = foundResult
  
  // 查找对应的测验
  const foundQuiz = quizStore.quizzes.find(q => q.id === foundResult.quizId)
  quiz.value = foundQuiz || null
}

onMounted(() => {
  quizStore.loadFromLocalStorage()
  loadData()
})
</script>

<style scoped>
.quiz-result {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}

.no-result {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.result-container {
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.result-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 40px;
  display: flex;
  align-items: center;
  gap: 40px;
}

.score-circle {
  width: 120px;
  height: 120px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
}

.score-value {
  font-size: 32px;
  font-weight: bold;
  line-height: 1;
}

.score-label {
  font-size: 14px;
  opacity: 0.9;
}

.result-info h1 {
  margin: 0 0 20px 0;
  font-size: 28px;
}

.result-stats {
  display: flex;
  gap: 30px;
}

.stat {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 24px;
  font-weight: bold;
  line-height: 1;
}

.stat-label {
  display: block;
  font-size: 14px;
  opacity: 0.9;
  margin-top: 5px;
}

.result-evaluation {
  padding: 30px;
  border-bottom: 1px solid #e9ecef;
}

.evaluation-card {
  padding: 25px;
  border-radius: 10px;
  text-align: center;
}

.evaluation-card.excellent {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.evaluation-card.good {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.evaluation-card.fair {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.evaluation-card.pass {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: white;
}

.evaluation-card.fail {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
  color: white;
}

.evaluation-card h3 {
  margin: 0 0 10px 0;
  font-size: 24px;
}

.evaluation-card p {
  margin: 0;
  font-size: 16px;
  opacity: 0.9;
}

.answer-details {
  padding: 30px;
}

.answer-details h2 {
  margin: 0 0 25px 0;
  color: #2c3e50;
}

.details-summary {
  display: flex;
  gap: 30px;
  margin-bottom: 30px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
}

.summary-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.summary-label {
  color: #7f8c8d;
}

.summary-value {
  font-weight: bold;
  font-size: 18px;
}

.summary-value.correct {
  color: #27ae60;
}

.summary-value.incorrect {
  color: #e74c3c;
}

.summary-value.unanswered {
  color: #f39c12;
}

.question-review {
  border: 1px solid #e9ecef;
  border-radius: 8px;
  margin-bottom: 20px;
  overflow: hidden;
}

.question-review.correct {
  border-left: 4px solid #27ae60;
}

.question-review.incorrect {
  border-left: 4px solid #e74c3c;
}

.question-review.unanswered {
  border-left: 4px solid #f39c12;
}

.question-header {
  background: #f8f9fa;
  padding: 15px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.question-number {
  font-weight: 600;
  color: #2c3e50;
}

.question-type {
  background: #3498db;
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.question-result {
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.question-review.correct .question-result {
  background: #27ae60;
  color: white;
}

.question-review.incorrect .question-result {
  background: #e74c3c;
  color: white;
}

.question-review.unanswered .question-result {
  background: #f39c12;
  color: white;
}

.question-content {
  padding: 20px;
}

.question-text {
  margin: 0 0 20px 0;
  font-size: 16px;
  line-height: 1.5;
  color: #2c3e50;
}

.options-review {
  margin-bottom: 20px;
}

.option-review {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin-bottom: 8px;
  border-radius: 6px;
  background: #f8f9fa;
}

.option-review.correct {
  background: #d4edda;
  border: 1px solid #c3e6cb;
}

.option-review.selected {
  background: #cce5ff;
  border: 1px solid #99d3ff;
}

.option-review.selected-wrong {
  background: #f8d7da;
  border: 1px solid #f5c6cb;
}

.option-id {
  font-weight: 600;
  min-width: 20px;
}

.option-text {
  flex: 1;
}

.correct-mark {
  color: #27ae60;
  font-weight: bold;
}

.wrong-mark {
  color: #e74c3c;
  font-weight: bold;
}

.text-answer-review {
  margin-bottom: 20px;
}

.user-answer,
.correct-answer {
  margin-bottom: 10px;
  padding: 12px;
  border-radius: 6px;
}

.user-answer {
  background: #e3f2fd;
}

.correct-answer {
  background: #e8f5e8;
}

.explanation {
  padding: 15px;
  background: #f0f8ff;
  border-radius: 6px;
  border-left: 4px solid #3498db;
}

.result-actions {
  padding: 30px;
  border-top: 1px solid #e9ecef;
  display: flex;
  gap: 15px;
  justify-content: center;
}

.btn-primary,
.btn-secondary {
  padding: 12px 24px;
  border-radius: 6px;
  text-decoration: none;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover {
  background: #2980b9;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background: #7f8c8d;
}

@media (max-width: 768px) {
  .result-header {
    flex-direction: column;
    text-align: center;
    gap: 20px;
  }
  
  .result-stats {
    justify-content: center;
  }
  
  .details-summary {
    flex-direction: column;
    gap: 15px;
  }
  
  .question-header {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }
  
  .result-actions {
    flex-direction: column;
  }
}
</style>
