<template>
  <div class="quiz-taking">
    <div v-if="!currentQuiz" class="no-quiz">
      <h2>没有正在进行的测验</h2>
      <router-link to="/quizzes" class="btn-primary">返回测验列表</router-link>
    </div>

    <div v-else class="quiz-container">
      <!-- 测验头部 -->
      <div class="quiz-header">
        <div class="quiz-info">
          <h1>{{ currentQuiz.title }}</h1>
          <p>{{ currentQuiz.description }}</p>
        </div>
        
        <div class="quiz-progress">
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: progress + '%' }"></div>
          </div>
          <span class="progress-text">{{ currentQuestionIndex + 1 }} / {{ totalQuestions }}</span>
        </div>
      </div>

      <!-- 题目导航 -->
      <div class="question-nav">
        <button
          v-for="(question, index) in currentQuiz.questions"
          :key="question.id"
          @click="goToQuestion(index)"
          class="nav-button"
          :class="{
            active: index === currentQuestionIndex,
            answered: hasAnswer(question.id)
          }"
        >
          {{ index + 1 }}
        </button>
      </div>

      <!-- 当前题目 -->
      <div v-if="currentQuestion" class="question-container">
        <div class="question-header">
          <span class="question-type">{{ getQuestionTypeLabel(currentQuestion.type) }}</span>
          <span class="question-points">{{ currentQuestion.points }}分</span>
        </div>

        <div class="question-content">
          <h2>{{ currentQuestion.content }}</h2>

          <!-- 单选题 -->
          <div v-if="currentQuestion.type === 'single_choice'" class="options">
            <label
              v-for="option in currentQuestion.options"
              :key="option.id"
              class="option-label"
            >
              <input
                type="radio"
                :name="`question_${currentQuestion.id}`"
                :value="option.id"
                v-model="currentAnswer"
                @change="saveAnswer"
              />
              <span class="option-text">{{ option.id }}. {{ option.text }}</span>
            </label>
          </div>

          <!-- 多选题 -->
          <div v-else-if="currentQuestion.type === 'multiple_choice'" class="options">
            <label
              v-for="option in currentQuestion.options"
              :key="option.id"
              class="option-label"
            >
              <input
                type="checkbox"
                :value="option.id"
                v-model="currentAnswerArray"
                @change="saveAnswer"
              />
              <span class="option-text">{{ option.id }}. {{ option.text }}</span>
            </label>
          </div>

          <!-- 判断题 -->
          <div v-else-if="currentQuestion.type === 'true_false'" class="true-false">
            <label class="option-label">
              <input
                type="radio"
                :name="`question_${currentQuestion.id}`"
                value="对"
                v-model="currentAnswer"
                @change="saveAnswer"
              />
              <span class="option-text">对</span>
            </label>
            <label class="option-label">
              <input
                type="radio"
                :name="`question_${currentQuestion.id}`"
                value="错"
                v-model="currentAnswer"
                @change="saveAnswer"
              />
              <span class="option-text">错</span>
            </label>
          </div>

          <!-- 填空题 -->
          <div v-else-if="currentQuestion.type === 'fill_blank'" class="fill-blank">
            <textarea
              v-model="currentAnswer"
              @input="saveAnswer"
              placeholder="请输入答案..."
              rows="3"
            ></textarea>
          </div>

          <!-- 解答题 -->
          <div v-else-if="currentQuestion.type === 'essay'" class="essay">
            <textarea
              v-model="currentAnswer"
              @input="saveAnswer"
              placeholder="请输入你的答案..."
              rows="8"
            ></textarea>
          </div>
        </div>

        <!-- 题目导航按钮 -->
        <div class="question-actions">
          <button
            @click="previousQuestion"
            :disabled="currentQuestionIndex === 0"
            class="btn-nav"
          >
            上一题
          </button>

          <button
            v-if="!isLastQuestion"
            @click="nextQuestion"
            class="btn-nav btn-primary"
          >
            下一题
          </button>

          <button
            v-else
            @click="showSubmitDialog = true"
            class="btn-submit"
          >
            提交测验
          </button>
        </div>
      </div>

      <!-- 提交确认对话框 -->
      <div v-if="showSubmitDialog" class="dialog-overlay" @click="showSubmitDialog = false">
        <div class="dialog" @click.stop>
          <h3>确认提交</h3>
          <p>确定要提交测验吗？提交后将无法修改答案。</p>
          <div class="submit-summary">
            <p>已答题目：{{ answeredCount }} / {{ totalQuestions }}</p>
            <p>未答题目：{{ totalQuestions - answeredCount }}</p>
          </div>
          <div class="dialog-actions">
            <button @click="showSubmitDialog = false" class="btn-cancel">继续答题</button>
            <button @click="submitQuiz" class="btn-submit">确认提交</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuizStore } from '@/stores/counter'
import type { QuestionType } from '@/types/quiz'

const router = useRouter()
const quizStore = useQuizStore()

// 响应式数据
const currentAnswer = ref<string>('')
const currentAnswerArray = ref<string[]>([])
const showSubmitDialog = ref(false)

// 计算属性
const currentQuiz = computed(() => quizStore.currentQuiz)
const currentQuestion = computed(() => quizStore.currentQuestion)
const currentQuestionIndex = computed(() => quizStore.currentQuestionIndex)
const progress = computed(() => quizStore.progress)
const isLastQuestion = computed(() => quizStore.isLastQuestion)
const totalQuestions = computed(() => quizStore.totalQuestions)

const answeredCount = computed(() => {
  return quizStore.userAnswers.length
})

// 检查是否有答案
function hasAnswer(questionId: string): boolean {
  return quizStore.getUserAnswer(questionId) !== undefined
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

// 加载当前题目的答案
function loadCurrentAnswer() {
  if (!currentQuestion.value) return

  const userAnswer = quizStore.getUserAnswer(currentQuestion.value.id)
  if (userAnswer) {
    if (Array.isArray(userAnswer.answer)) {
      currentAnswerArray.value = [...userAnswer.answer]
      currentAnswer.value = ''
    } else {
      currentAnswer.value = userAnswer.answer
      currentAnswerArray.value = []
    }
  } else {
    currentAnswer.value = ''
    currentAnswerArray.value = []
  }
}

// 保存答案
function saveAnswer() {
  if (!currentQuestion.value) return

  let answer: string | string[]
  if (currentQuestion.value.type === 'multiple_choice') {
    answer = [...currentAnswerArray.value]
  } else {
    answer = currentAnswer.value
  }

  quizStore.submitAnswer(answer)
}

// 导航方法
function nextQuestion() {
  quizStore.nextQuestion()
}

function previousQuestion() {
  quizStore.previousQuestion()
}

function goToQuestion(index: number) {
  quizStore.goToQuestion(index)
}

// 提交测验
function submitQuiz() {
  const result = quizStore.finishQuiz()
  if (result) {
    router.push(`/result/${result.id}`)
  }
}

// 监听当前题目变化，加载对应答案
watch(currentQuestion, () => {
  loadCurrentAnswer()
}, { immediate: true })

// 页面离开前提醒
function beforeUnload(e: BeforeUnloadEvent) {
  if (quizStore.isQuizActive) {
    e.preventDefault()
    e.returnValue = '测验正在进行中，确定要离开吗？'
  }
}

onMounted(() => {
  // 如果没有正在进行的测验，重定向到测验列表
  if (!currentQuiz.value) {
    router.push('/quizzes')
    return
  }

  // 添加页面离开提醒
  window.addEventListener('beforeunload', beforeUnload)
  
  // 加载当前答案
  loadCurrentAnswer()
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', beforeUnload)
})
</script>

<style scoped>
.quiz-taking {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}

.no-quiz {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.quiz-container {
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.quiz-header {
  background: #f8f9fa;
  padding: 30px;
  border-bottom: 1px solid #e9ecef;
}

.quiz-info h1 {
  margin: 0 0 10px 0;
  color: #2c3e50;
  font-size: 24px;
}

.quiz-info p {
  margin: 0;
  color: #7f8c8d;
  font-size: 16px;
}

.quiz-progress {
  margin-top: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: #e9ecef;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #3498db;
  transition: width 0.3s ease;
}

.progress-text {
  font-weight: 600;
  color: #2c3e50;
  min-width: 60px;
}

.question-nav {
  padding: 20px 30px;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.nav-button {
  width: 40px;
  height: 40px;
  border: 2px solid #e9ecef;
  background: white;
  border-radius: 50%;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s;
}

.nav-button:hover {
  border-color: #3498db;
  color: #3498db;
}

.nav-button.active {
  background: #3498db;
  border-color: #3498db;
  color: white;
}

.nav-button.answered {
  background: #27ae60;
  border-color: #27ae60;
  color: white;
}

.nav-button.answered.active {
  background: #2980b9;
  border-color: #2980b9;
}

.question-container {
  padding: 30px;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.question-type {
  background: #3498db;
  color: white;
  padding: 6px 12px;
  border-radius: 15px;
  font-size: 14px;
}

.question-points {
  background: #27ae60;
  color: white;
  padding: 6px 12px;
  border-radius: 15px;
  font-size: 14px;
}

.question-content h2 {
  margin: 0 0 30px 0;
  color: #2c3e50;
  font-size: 20px;
  line-height: 1.5;
}

.options {
  margin-bottom: 30px;
}

.option-label {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 15px;
  margin-bottom: 10px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.option-label:hover {
  border-color: #3498db;
  background: #f8f9fa;
}

.option-label input {
  margin: 0;
  transform: scale(1.2);
}

.option-text {
  flex: 1;
  line-height: 1.5;
}

.true-false {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
}

.true-false .option-label {
  flex: 1;
  justify-content: center;
  text-align: center;
}

.fill-blank textarea,
.essay textarea {
  width: 100%;
  padding: 15px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  font-size: 16px;
  line-height: 1.5;
  resize: vertical;
  margin-bottom: 30px;
}

.fill-blank textarea:focus,
.essay textarea:focus {
  outline: none;
  border-color: #3498db;
}

.question-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 20px;
  border-top: 1px solid #e9ecef;
}

.btn-nav {
  padding: 12px 24px;
  border: 2px solid #e9ecef;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.3s;
}

.btn-nav:hover:not(:disabled) {
  border-color: #3498db;
  color: #3498db;
}

.btn-nav:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-nav.btn-primary {
  background: #3498db;
  border-color: #3498db;
  color: white;
}

.btn-nav.btn-primary:hover {
  background: #2980b9;
  border-color: #2980b9;
  color: white;
}

.btn-submit {
  background: #27ae60;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
}

.btn-submit:hover {
  background: #229954;
}

.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog {
  background: white;
  padding: 30px;
  border-radius: 10px;
  max-width: 500px;
  width: 90%;
}

.dialog h3 {
  margin: 0 0 15px 0;
  color: #2c3e50;
}

.dialog p {
  margin: 0 0 20px 0;
  color: #7f8c8d;
  line-height: 1.5;
}

.submit-summary {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 6px;
  margin-bottom: 25px;
}

.submit-summary p {
  margin: 5px 0;
  font-size: 14px;
}

.dialog-actions {
  display: flex;
  gap: 15px;
  justify-content: flex-end;
}

.btn-cancel {
  background: #95a5a6;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-cancel:hover {
  background: #7f8c8d;
}

@media (max-width: 768px) {
  .quiz-taking {
    padding: 10px;
  }
  
  .quiz-header {
    padding: 20px;
  }
  
  .question-nav {
    padding: 15px 20px;
  }
  
  .question-container {
    padding: 20px;
  }
  
  .question-header {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }
  
  .true-false {
    flex-direction: column;
  }
  
  .question-actions {
    flex-direction: column;
    gap: 15px;
  }
}
</style>
