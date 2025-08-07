<template>
  <div class="quiz-generator">
    <div class="generator-header">
      <h2>题目生成器</h2>
      <p>使用AI生成各种类型的测验题目</p>
    </div>

    <div class="generator-form">
      <div class="form-group">
        <label for="topic">主题或内容：</label>

        <!-- 内容来源选择 -->
        <div class="content-source-selector">
          <label class="source-option">
            <input type="radio" v-model="contentSource" value="manual" @change="switchContentSource" />
            <span>手动输入</span>
          </label>
          <label class="source-option">
            <input type="radio" v-model="contentSource" value="file" @change="switchContentSource" />
            <span>文件导入</span>
          </label>
        </div>

        <!-- 手动输入 -->
        <div v-if="contentSource === 'manual'" class="manual-input">
          <textarea
            id="topic"
            v-model="currentTopic"
            placeholder="请输入要生成题目的主题或相关内容..."
            rows="3"
          ></textarea>
        </div>

        <!-- 文件导入 -->
        <div v-if="contentSource === 'file'" class="file-input">
          <FileUploader
            v-model="uploadedFile"
            @file-uploaded="handleFileUploaded"
            @file-removed="handleFileRemoved"
            @content-updated="handleContentUpdated"
          />
        </div>
      </div>

      <!-- 生成模式选择 -->
      <div class="form-group">
        <label>生成模式：</label>
        <div class="mode-selector">
          <label class="mode-option">
            <input type="radio" v-model="generationMode" value="single" />
            <span>单一题型</span>
          </label>
          <label class="mode-option">
            <input type="radio" v-model="generationMode" value="mixed" />
            <span>混合题型</span>
          </label>
        </div>
      </div>

      <!-- 单一题型模式 -->
      <div v-if="generationMode === 'single'" class="single-mode">
        <div class="form-row">
          <div class="form-group">
            <label for="questionType">题目类型：</label>
            <select id="questionType" v-model="form.questionType">
              <option value="single_choice">单选题</option>
              <option value="multiple_choice">多选题</option>
              <option value="true_false">判断题</option>
              <option value="fill_blank">填空题</option>
              <option value="essay">解答题</option>
            </select>
          </div>

          <div class="form-group">
            <label for="difficulty">难度：</label>
            <select id="difficulty" v-model="form.difficulty">
              <option value="easy">简单</option>
              <option value="medium">中等</option>
              <option value="hard">困难</option>
            </select>
          </div>

          <div class="form-group">
            <label for="count">题目数量：</label>
            <input
              id="count"
              type="number"
              v-model.number="form.count"
              min="1"
              max="20"
            />
          </div>
        </div>
      </div>

      <!-- 混合题型模式 -->
      <div v-else class="mixed-mode">
        <div class="form-group">
          <label for="mixedDifficulty">难度：</label>
          <select id="mixedDifficulty" v-model="mixedForm.difficulty">
            <option value="easy">简单</option>
            <option value="medium">中等</option>
            <option value="hard">困难</option>
          </select>
        </div>

        <div class="question-types-config">
          <h4>题目类型配置</h4>
          <div class="types-grid">
            <div
              v-for="typeConfig in mixedForm.questionTypes"
              :key="typeConfig.type"
              class="type-config-card"
              :class="{ enabled: typeConfig.enabled }"
            >
              <div class="type-header">
                <label class="type-checkbox">
                  <input
                    type="checkbox"
                    v-model="typeConfig.enabled"
                    @change="updateTotalCount"
                  />
                  <span class="type-name">{{ getQuestionTypeLabel(typeConfig.type) }}</span>
                </label>
              </div>
              <div v-if="typeConfig.enabled" class="type-count">
                <label>数量：</label>
                <input
                  type="number"
                  v-model.number="typeConfig.count"
                  min="1"
                  max="10"
                  @input="updateTotalCount"
                />
              </div>
            </div>
          </div>
          <div class="total-count">
            <strong>总题目数：{{ totalQuestionCount }}</strong>
          </div>
        </div>
      </div>

      <div class="form-actions">
        <button
          @click="generateQuestions"
          :disabled="isGenerating || !canGenerate"
          class="btn-primary"
        >
          {{ isGenerating ? '生成中...' : '生成题目' }}
        </button>
        
        <button
          v-if="generatedQuestions.length > 0"
          @click="createQuiz"
          :disabled="isGenerating"
          class="btn-success"
        >
          创建测验
        </button>
      </div>
    </div>

    <!-- AI服务选择 -->
    <div class="ai-service-selector">
      <label>AI服务：</label>
      <div class="service-options">
        <label class="service-option">
          <input type="radio" v-model="aiService" value="gemini" @change="switchAIService" />
          <span>Gemini API</span>
        </label>
        <label class="service-option">
          <input type="radio" v-model="aiService" value="ollama" @change="switchAIService" />
          <span>本地 Ollama</span>
        </label>
      </div>

      <!-- 本地模型选择 -->
      <div v-if="aiService === 'ollama'" class="model-selector">
        <label>本地模型：</label>
        <div class="model-options">
          <label class="model-option recommended">
            <input type="radio" v-model="selectedModel" value="qwen2.5:7b" @change="switchModel" />
            <span>Qwen2.5 7B</span>
            <small>🏆 强烈推荐 - 中文优化，质量最高</small>
          </label>
          <label class="model-option recommended">
            <input type="radio" v-model="selectedModel" value="llama3.1:latest" @change="switchModel" />
            <span>Llama3.1 Latest</span>
            <small>🎯 推荐 - 4.9GB, 逻辑推理强</small>
          </label>
          <label class="model-option">
            <input type="radio" v-model="selectedModel" value="llama3.2:3b" @change="switchModel" />
            <span>Llama3.2 3B</span>
            <small>✅ 可用 - 2.0GB, 质量中等</small>
          </label>
          <label class="model-option not-recommended">
            <input type="radio" v-model="selectedModel" value="llama3.2:1b" @change="switchModel" />
            <span>Llama3.2 1B</span>
            <small>⚠️ 不推荐 - 1.3GB, 质量较低</small>
          </label>
        </div>
      </div>
    </div>

    <!-- 连接状态 -->
    <div class="connection-status" :class="{ connected: isConnected, disconnected: !isConnected }">
      <span class="status-indicator"></span>
      {{ getConnectionStatusText() }}
    </div>

    <!-- 错误消息 -->
    <div v-if="errorMessage" class="error-message">
      <span class="error-icon">⚠️</span>
      {{ errorMessage }}
      <button @click="errorMessage = ''" class="close-error">✕</button>
    </div>

    <!-- 生成进度（优化版） -->
    <div v-if="isGenerating" class="generation-progress">
      <div class="progress-header">
        <h3>🤖 AI正在生成题目...</h3>
        <div class="loading-container">
          <div class="loading-spinner"></div>
          <div class="loading-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
      <div class="progress-content">
        <div class="progress-stats">
          <div class="stat-item">
            <span class="stat-label">目标数量:</span>
            <span class="stat-value">{{ getCurrentTargetCount() }}道</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">当前模式:</span>
            <span class="stat-value">{{ generationMode === 'single' ? '单一题型' : '混合题型' }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">AI服务:</span>
            <span class="stat-value">{{ aiService === 'gemini' ? 'Gemini API' : 'Ollama' }}</span>
          </div>
        </div>
        <div class="generation-text">
          <pre>{{ generationText || '正在连接AI服务...' }}</pre>
        </div>
      </div>
    </div>

    <!-- 生成的题目预览 -->
    <div v-if="generatedQuestions.length > 0 && !isGenerating" class="generated-questions">
      <div class="questions-header">
        <h3>生成的题目 ({{ generatedQuestions.length }}道)</h3>
        <div v-if="showCountWarning" class="count-warning">
          ⚠️ 实际生成数量与设置不符，已自动调整
        </div>
      </div>
      
      <div class="questions-list">
        <div
          v-for="(question, index) in generatedQuestions"
          :key="question.id"
          class="question-preview"
        >
          <div class="question-header">
            <span class="question-number">第{{ index + 1 }}题</span>
            <span class="question-type">{{ getQuestionTypeLabel(question.type) }}</span>
            <button @click="removeQuestion(index)" class="btn-remove">删除</button>
          </div>
          
          <div class="question-content">
            <p class="question-text">{{ question.content }}</p>
            
            <!-- 选择题选项 -->
            <div v-if="question.options && question.options.length > 0" class="options">
              <div
                v-for="option in question.options"
                :key="option.id"
                class="option"
                :class="{ correct: isCorrectOption(question, option.id) }"
              >
                {{ option.id }}. {{ option.text }}
              </div>
            </div>
            
            <!-- 正确答案 -->
            <div class="correct-answer">
              <strong>正确答案：</strong>
              <span v-if="Array.isArray(question.correctAnswer)">
                {{ question.correctAnswer.join(', ') }}
              </span>
              <span v-else>{{ question.correctAnswer }}</span>
            </div>
            
            <!-- 解析 -->
            <div v-if="question.explanation" class="explanation">
              <strong>解析：</strong>{{ question.explanation }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { useQuizStore } from '@/stores/counter'
import { questionService } from '@/services/questionService'
import { ollamaService } from '@/services/ollamaService'
import { geminiService } from '@/services/geminiService'
import FileUploader from './FileUploader.vue'
import { appConfig, isServiceAvailable } from '@/config/env'
import type { Question, QuestionType, QuestionGenerationRequest, Quiz, MixedQuestionGenerationRequest, QuestionTypeConfig } from '@/types/quiz'
import type { ParsedFileContent } from '@/services/fileParserService'

const router = useRouter()
const quizStore = useQuizStore()

// 响应式数据 - 使用 shallowRef 优化性能
const isConnected = ref(false)
const isGenerating = ref(false)
const generationText = ref('')
const generatedQuestions = shallowRef<Question[]>([]) // 使用 shallowRef 避免深度响应
const generationMode = ref<'single' | 'mixed'>('single')
const totalQuestionCount = ref(0)
const aiService = ref<'gemini' | 'ollama'>('gemini')
const selectedModel = ref(appConfig.ollama.defaultModel)
const showCountWarning = ref(false)
const contentSource = ref<'manual' | 'file'>('manual')
const uploadedFile = shallowRef<ParsedFileContent | null>(null) // 使用 shallowRef 优化文件对象
const errorMessage = ref('')

// 单一题型表单（使用环境变量默认值）
const form = ref<QuestionGenerationRequest>({
  topic: '',
  questionType: appConfig.questionGeneration.defaultType as QuestionType,
  difficulty: appConfig.questionGeneration.defaultDifficulty as 'easy' | 'medium' | 'hard',
  count: appConfig.questionGeneration.defaultCount,
  language: 'zh' as 'zh' | 'en'
})

// 混合题型表单（使用环境变量默认值）
const mixedForm = ref<MixedQuestionGenerationRequest>({
  topic: '',
  difficulty: appConfig.questionGeneration.defaultDifficulty as 'easy' | 'medium' | 'hard',
  language: 'zh' as 'zh' | 'en',
  questionTypes: [
    { type: 'single_choice' as QuestionType, count: 2, enabled: true },
    { type: 'multiple_choice' as QuestionType, count: 1, enabled: false },
    { type: 'true_false' as QuestionType, count: 1, enabled: false },
    { type: 'fill_blank' as QuestionType, count: 1, enabled: false },
    { type: 'essay' as QuestionType, count: 1, enabled: false }
  ]
})

// 计算属性
const canGenerate = computed(() => {
  // 检查是否有内容（手动输入或文件上传）
  const hasContent = contentSource.value === 'file'
    ? uploadedFile.value !== null
    : (generationMode.value === 'single'
        ? form.value.topic.trim() !== ''
        : mixedForm.value.topic.trim() !== '')

  if (generationMode.value === 'single') {
    return hasContent
  } else {
    return hasContent && mixedForm.value.questionTypes.some((config: QuestionTypeConfig) => config.enabled)
  }
})

const currentTopic = computed({
  get: () => generationMode.value === 'single' ? form.value.topic : mixedForm.value.topic,
  set: (value: string) => {
    if (generationMode.value === 'single') {
      form.value.topic = value
    } else {
      mixedForm.value.topic = value
    }
  }
})



// 切换AI服务
function switchAIService() {
  questionService.setAIService(aiService.value)
  if (aiService.value === 'ollama') {
    ollamaService.setModel(selectedModel.value)
  }
  checkConnection()
}

// 切换本地模型
function switchModel() {
  if (aiService.value === 'ollama') {
    ollamaService.setModel(selectedModel.value)
    checkConnection()
  }
}

// 切换内容来源
function switchContentSource() {
  if (contentSource.value === 'manual') {
    uploadedFile.value = null
  } else {
    // 切换到文件模式时，清空手动输入的内容
    if (generationMode.value === 'single') {
      form.value.topic = ''
    } else {
      mixedForm.value.topic = ''
    }
  }
}

// 处理文件上传
function handleFileUploaded(file: ParsedFileContent) {
  uploadedFile.value = file
  // 将文件内容设置为主题
  const content = `基于以下文档内容生成题目：\n\n${file.content}`
  if (generationMode.value === 'single') {
    form.value.topic = content
  } else {
    mixedForm.value.topic = content
  }
}

// 处理文件移除
function handleFileRemoved() {
  uploadedFile.value = null
  if (generationMode.value === 'single') {
    form.value.topic = ''
  } else {
    mixedForm.value.topic = ''
  }
}

// 处理文件内容更新
function handleContentUpdated(content: string) {
  const updatedContent = `基于以下文档内容生成题目：\n\n${content}`
  if (generationMode.value === 'single') {
    form.value.topic = updatedContent
  } else {
    mixedForm.value.topic = updatedContent
  }
}

// 获取连接状态文本
function getConnectionStatusText() {
  const serviceName = aiService.value === 'gemini' ? 'Gemini API' : 'Ollama'
  return isConnected.value ? `${serviceName}已连接` : `${serviceName}未连接`
}

// 检查连接状态
async function checkConnection() {
  if (aiService.value === 'gemini') {
    if (!isServiceAvailable.gemini()) {
      isConnected.value = false
      errorMessage.value = 'Gemini API Key 未设置，请在 .env 文件中配置 VITE_GEMINI_API_KEY'
      return
    }
    isConnected.value = await geminiService.checkConnection()
  } else {
    isConnected.value = await ollamaService.checkConnection()
  }
}

// 防抖函数
function debounce<T extends (...args: unknown[]) => unknown>(func: T, wait: number): T {
  let timeout: ReturnType<typeof setTimeout>
  return ((...args: unknown[]) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }) as T
}

// 更新总题目数量（防抖优化）
const updateTotalCount = debounce(() => {
  totalQuestionCount.value = mixedForm.value.questionTypes
    .filter((config: QuestionTypeConfig) => config.enabled)
    .reduce((sum: number, config: QuestionTypeConfig) => sum + config.count, 0)
}, 100)

// 错误处理函数
function handleError(error: unknown, defaultMessage: string = '操作失败') {
  console.error('Error:', error)

  let message = defaultMessage
  if (error instanceof Error) {
    message = error.message
  } else if (typeof error === 'string') {
    message = error
  }

  errorMessage.value = message

  // 3秒后自动清除错误信息
  setTimeout(() => {
    errorMessage.value = ''
  }, 3000)
}



// 获取当前目标题目数量
function getCurrentTargetCount(): number {
  if (generationMode.value === 'single') {
    return form.value.count
  } else {
    return totalQuestionCount.value
  }
}

// 生成题目
async function generateQuestions() {
  if (generationMode.value === 'single') {
    await generateSingleTypeQuestions()
  } else {
    await generateMixedTypeQuestions()
  }
}

// 生成单一题型题目
async function generateSingleTypeQuestions() {
  if (!form.value.topic.trim()) return

  isGenerating.value = true
  generationText.value = ''
  generatedQuestions.value = []
  showCountWarning.value = false

  try {
    const questions = await questionService.generateQuestionsStream(
      form.value,
      (text: string) => {
        generationText.value = text
      }
    )

    generatedQuestions.value = questions

    // 检查题目数量是否符合预期
    if (questions.length !== form.value.count) {
      showCountWarning.value = true
      console.warn(`题目数量不符：期望${form.value.count}道，实际生成${questions.length}道`)
    }
  } catch (error) {
    handleError(error, '生成题目失败，请检查AI服务是否正常运行')
  } finally {
    isGenerating.value = false
  }
}

// 生成混合题型题目
async function generateMixedTypeQuestions() {
  if (!mixedForm.value.topic.trim()) return

  const enabledTypes = mixedForm.value.questionTypes.filter((config: QuestionTypeConfig) => config.enabled)
  if (enabledTypes.length === 0) {
    alert('请至少选择一种题目类型')
    return
  }

  isGenerating.value = true
  generationText.value = ''
  generatedQuestions.value = []

  try {
    const allQuestions: Question[] = []

    for (const typeConfig of enabledTypes) {
      const request: QuestionGenerationRequest = {
        topic: mixedForm.value.topic,
        questionType: typeConfig.type,
        difficulty: mixedForm.value.difficulty,
        count: typeConfig.count,
        language: mixedForm.value.language
      }

      generationText.value += `\n正在生成${getQuestionTypeLabel(typeConfig.type)}...\n`

      const questions = await questionService.generateQuestionsStream(
        request,
        (text: string) => {
          generationText.value += text
        }
      )

      allQuestions.push(...questions)
    }

    generatedQuestions.value = allQuestions
  } catch (error) {
    console.error('生成题目失败:', error)
    alert('生成题目失败，请检查Ollama服务是否正常运行')
  } finally {
    isGenerating.value = false
  }
}

// 创建测验
function createQuiz() {
  if (generatedQuestions.value.length === 0) return

  const currentTopic = generationMode.value === 'single' ? form.value.topic : mixedForm.value.topic

  let description = ''
  if (generationMode.value === 'single') {
    description = `关于"${currentTopic}"的${getQuestionTypeLabel(form.value.questionType)}`
  } else {
    const enabledTypes = mixedForm.value.questionTypes.filter((config: QuestionTypeConfig) => config.enabled)
    const typeLabels = enabledTypes.map((config: QuestionTypeConfig) =>
      `${config.count}道${getQuestionTypeLabel(config.type)}`
    ).join('、')
    description = `关于"${currentTopic}"的混合题型测验（${typeLabels}）`
  }

  const quiz: Quiz = {
    id: `quiz_${Date.now()}`,
    title: `${currentTopic} - 测验`,
    description: description,
    questions: generatedQuestions.value,
    totalPoints: generatedQuestions.value.reduce((sum: number, q: Question) => sum + q.points, 0),
    createdAt: new Date()
  }

  quizStore.addQuiz(quiz)
  alert('测验创建成功！')
  router.push('/quizzes')
}

// 删除题目
function removeQuestion(index: number) {
  generatedQuestions.value.splice(index, 1)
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

// 组件挂载时检查连接
onMounted(() => {
  // 设置默认AI服务
  questionService.setAIService(aiService.value)
  // 设置默认本地模型
  ollamaService.setModel(selectedModel.value)
  checkConnection()
  updateTotalCount()
})
</script>

<style scoped>
.quiz-generator {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.generator-header {
  text-align: center;
  margin-bottom: 30px;
}

.generator-header h2 {
  color: #2c3e50;
  margin-bottom: 10px;
}

.generator-form {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.content-source-selector {
  display: flex;
  gap: 20px;
  margin: 10px 0 15px 0;
}

.source-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 8px 12px;
  border: 2px solid #e9ecef;
  border-radius: 6px;
  transition: all 0.3s;
  font-weight: normal;
}

.source-option:hover {
  border-color: #3498db;
  background: #f8f9fa;
}

.source-option input[type="radio"] {
  margin: 0;
}

.source-option input[type="radio"]:checked + span {
  color: #3498db;
  font-weight: 600;
}

.manual-input,
.file-input {
  margin-top: 10px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 20px;
}

.ai-service-selector {
  margin-bottom: 20px;
  padding: 20px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.ai-service-selector label {
  display: block;
  margin-bottom: 10px;
  font-weight: 600;
  color: #2c3e50;
}

.service-options {
  display: flex;
  gap: 20px;
}

.service-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 10px 15px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  transition: all 0.3s;
  font-weight: normal;
}

.service-option:hover {
  border-color: #3498db;
  background: #f8f9fa;
}

.service-option input[type="radio"] {
  margin: 0;
}

.service-option input[type="radio"]:checked + span {
  color: #3498db;
  font-weight: 600;
}

.model-selector {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #e9ecef;
}

.model-selector label {
  display: block;
  margin-bottom: 10px;
  font-weight: 600;
  color: #2c3e50;
  font-size: 14px;
}

.model-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.model-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 8px 12px;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  transition: all 0.3s;
  font-weight: normal;
  background: #f8f9fa;
}

.model-option:hover {
  border-color: #3498db;
  background: white;
}

.model-option input[type="radio"] {
  margin: 0;
}

.model-option input[type="radio"]:checked + span {
  color: #3498db;
  font-weight: 600;
}

.model-option small {
  color: #7f8c8d;
  font-size: 12px;
  margin-left: auto;
}

.model-option.recommended {
  border-color: #27ae60;
  background: #e8f5e8;
}

.model-option.recommended:hover {
  border-color: #27ae60;
  background: #d5f4d5;
}

.model-option.recommended small {
  color: #27ae60;
  font-weight: 600;
}

.model-option.not-recommended {
  border-color: #e74c3c;
  background: #fdf2f2;
}

.model-option.not-recommended small {
  color: #e74c3c;
  font-weight: 600;
}

.mode-selector {
  display: flex;
  gap: 20px;
  margin-top: 10px;
}

.mode-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 10px 15px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  transition: all 0.3s;
}

.mode-option:hover {
  border-color: #3498db;
  background: #f8f9fa;
}

.mode-option input[type="radio"] {
  margin: 0;
}

.mode-option input[type="radio"]:checked + span {
  color: #3498db;
  font-weight: 600;
}

.single-mode,
.mixed-mode {
  margin-top: 20px;
}

.question-types-config {
  margin-top: 20px;
}

.question-types-config h4 {
  margin: 0 0 20px 0;
  color: #2c3e50;
  font-size: 18px;
}

.types-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 15px;
  margin-bottom: 20px;
}

.type-config-card {
  border: 2px solid #e9ecef;
  border-radius: 10px;
  padding: 20px;
  transition: all 0.3s;
  background: #f8f9fa;
}

.type-config-card.enabled {
  border-color: #3498db;
  background: white;
  box-shadow: 0 2px 10px rgba(52, 152, 219, 0.1);
}

.type-header {
  margin-bottom: 15px;
}

.type-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-weight: 600;
  color: #2c3e50;
}

.type-checkbox input[type="checkbox"] {
  margin: 0;
  transform: scale(1.2);
}

.type-name {
  font-size: 16px;
}

.type-count {
  display: flex;
  align-items: center;
  gap: 10px;
}

.type-count label {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

.type-count input {
  width: 80px;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.total-count {
  text-align: center;
  padding: 15px;
  background: #e8f5e8;
  border-radius: 8px;
  color: #27ae60;
  font-size: 18px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 600;
  color: #2c3e50;
}

.form-group textarea,
.form-group select,
.form-group input {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 14px;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.form-actions {
  display: flex;
  gap: 15px;
  margin-top: 30px;
}

.btn-primary,
.btn-success {
  padding: 12px 24px;
  border: none;
  border-radius: 5px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-primary {
  background-color: #3498db;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #2980b9;
}

.btn-success {
  background-color: #27ae60;
  color: white;
}

.btn-success:hover:not(:disabled) {
  background-color: #229954;
}

.btn-primary:disabled,
.btn-success:disabled {
  background-color: #bdc3c7;
  cursor: not-allowed;
}

.connection-status {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 15px;
  border-radius: 5px;
  font-size: 14px;
  margin-bottom: 20px;
}

.connection-status.connected {
  background-color: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.connection-status.disconnected {
  background-color: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 15px 0;
  padding: 12px 16px;
  background: #fee;
  border: 1px solid #fcc;
  border-radius: 8px;
  color: #c33;
  font-size: 14px;
  animation: slideIn 0.3s ease-out;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .container {
    padding: 10px;
  }

  .form-row {
    flex-direction: column;
    gap: 15px;
  }

  .form-group {
    margin-bottom: 15px;
  }

  .content-source-selector {
    flex-direction: column;
    gap: 10px;
  }

  .source-option {
    padding: 12px;
    text-align: center;
  }

  .progress-stats {
    flex-direction: column;
    gap: 10px;
  }

  .stat-item {
    text-align: center;
  }

  .questions-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .question-preview {
    padding: 15px;
  }

  .model-options {
    grid-template-columns: 1fr;
  }

  .ai-service-selector {
    flex-direction: column;
    gap: 10px;
  }
}

.error-icon {
  font-size: 16px;
}

.close-error {
  margin-left: auto;
  background: none;
  border: none;
  color: #c33;
  cursor: pointer;
  font-size: 16px;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s;
}

.close-error:hover {
  background: rgba(204, 51, 51, 0.1);
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.connected .status-indicator {
  background-color: #28a745;
}

.disconnected .status-indicator {
  background-color: #dc3545;
}

.generation-progress {
  background: white;
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.progress-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
}

.spinner {
  width: 20px;
  height: 20px;
  border: 2px solid #f3f3f3;
  border-top: 2px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 优化的加载动画样式 */
.loading-container {
  display: flex;
  align-items: center;
  gap: 15px;
}

.loading-spinner {
  width: 24px;
  height: 24px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #007bff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-dots {
  display: flex;
  gap: 4px;
}

.loading-dots span {
  width: 8px;
  height: 8px;
  background: #007bff;
  border-radius: 50%;
  animation: bounce 1.4s ease-in-out infinite both;
}

.loading-dots span:nth-child(1) { animation-delay: -0.32s; }
.loading-dots span:nth-child(2) { animation-delay: -0.16s; }
.loading-dots span:nth-child(3) { animation-delay: 0s; }

@keyframes bounce {
  0%, 80%, 100% {
    transform: scale(0);
  }
  40% {
    transform: scale(1);
  }
}

.progress-stats {
  display: flex;
  gap: 20px;
  padding: 15px;
  background: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
  border-radius: 8px 8px 0 0;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 12px;
  color: #6c757d;
  font-weight: 500;
}

.stat-value {
  font-size: 14px;
  color: #495057;
  font-weight: 600;
}

.generation-text {
  padding: 15px;
  max-height: 300px;
  overflow-y: auto;
  background: #ffffff;
}

.generation-text pre {
  margin: 0;
  white-space: pre-wrap;
  font-family: 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.4;
  color: #495057;
}

.progress-content pre {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 5px;
  white-space: pre-wrap;
  max-height: 300px;
  overflow-y: auto;
}

.generated-questions {
  background: white;
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.questions-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.count-warning {
  background: #fff3cd;
  color: #856404;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #ffeaa7;
  font-size: 14px;
  font-weight: 500;
}

.questions-list {
  margin-top: 20px;
}

.question-preview {
  border: 1px solid #e9ecef;
  border-radius: 8px;
  margin-bottom: 20px;
  overflow: hidden;
}

.question-header {
  background: #f8f9fa;
  padding: 15px;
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

.btn-remove {
  background: #e74c3c;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.btn-remove:hover {
  background: #c0392b;
}

.question-content {
  padding: 20px;
}

.question-text {
  font-size: 16px;
  margin-bottom: 15px;
  line-height: 1.5;
}

.options {
  margin: 15px 0;
}

.option {
  padding: 8px 12px;
  margin: 5px 0;
  border-radius: 4px;
  background: #f8f9fa;
}

.option.correct {
  background: #d4edda;
  border-left: 4px solid #28a745;
}

.correct-answer {
  margin: 15px 0;
  padding: 10px;
  background: #e8f5e8;
  border-radius: 4px;
}

.explanation {
  margin: 15px 0;
  padding: 10px;
  background: #f0f8ff;
  border-radius: 4px;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column;
  }

  .question-header {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }

  .mode-selector {
    flex-direction: column;
    gap: 10px;
  }

  .types-grid {
    grid-template-columns: 1fr;
  }

  .type-config-card {
    padding: 15px;
  }
}
</style>
