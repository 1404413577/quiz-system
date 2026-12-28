<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AIConfigPanel from '@/components/AIConfigPanel.vue'
import FileUploader from '@/components/FileUploader.vue'
import { QUESTION_BANK, getBankTopic } from '@/data/questionBank'
import { loadAIConfig, saveAIConfig } from '@/services/aiConfig'
import { createId, generateFromBank, generateWithAI } from '@/services/questionService'
import { useQuizStore } from '@/stores/quiz'
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  QuestionType,
  type AIConfig,
  type Difficulty,
  type Question,
  type QuestionGenerationRequest,
  type Quiz,
  type UploadedFile,
} from '@/types/quiz'

type SourceMode = 'bank' | 'ai' | 'file'

const route = useRoute()
const router = useRouter()
const store = useQuizStore()

const source = ref<SourceMode>('bank')
const bankTopicId = ref(QUESTION_BANK[0]!.id)
const bankDifficulty = ref<Difficulty | 'all'>('all')
const aiTopic = ref('')
const aiContext = ref('')
const aiDifficulty = ref<Difficulty>('medium')
const aiConfig = reactive<AIConfig>(loadAIConfig())
const uploadedFile = ref<UploadedFile | null>(null)

const typeCounts = reactive<Record<QuestionType, number>>({
  [QuestionType.SINGLE_CHOICE]: 3,
  [QuestionType.MULTIPLE_CHOICE]: 1,
  [QuestionType.TRUE_FALSE]: 2,
  [QuestionType.FILL_BLANK]: 1,
  [QuestionType.ESSAY]: 0,
})

const typeOptions = [
  { type: QuestionType.SINGLE_CHOICE, label: '单选题', hint: '四选一，考查概念辨析', icon: 'A' },
  { type: QuestionType.MULTIPLE_CHOICE, label: '多选题', hint: '多个正确选项，全部选对得分', icon: 'M' },
  { type: QuestionType.TRUE_FALSE, label: '判断题', hint: '判断陈述的对错', icon: 'T' },
  { type: QuestionType.FILL_BLANK, label: '填空题', hint: '填写关键词，支持多个等价答案', icon: 'F' },
  { type: QuestionType.ESSAY, label: '解答题', hint: '主观题，不计入自动评分，展示参考答案', icon: 'E' },
]

const quizTitle = ref('')
const quizDescription = ref('')
const generatedQuestions = ref<Question[]>([])
const generating = ref(false)
const error = ref('')
const notice = ref('')

const difficultyOptions: { value: Difficulty | 'all'; label: string }[] = [
  { value: 'all', label: '全部难度' },
  { value: 'easy', label: '简单' },
  { value: 'medium', label: '中等' },
  { value: 'hard', label: '困难' },
]

const aiDifficultyOptions: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: '简单' },
  { value: 'medium', label: '中等' },
  { value: 'hard', label: '困难' },
]

const selectedBankTopic = computed(() => getBankTopic(bankTopicId.value))

const activeTypes = computed(() =>
  typeOptions
    .map((option) => ({ type: option.type, count: Math.max(0, Number(typeCounts[option.type]) || 0) }))
    .filter((item) => item.count > 0),
)

const totalCount = computed(() => activeTypes.value.reduce((sum, item) => sum + item.count, 0))

const sourceLabel = computed(() => {
  if (source.value === 'bank') return '内置题库'
  if (source.value === 'ai') return 'AI 生成'
  return '文件导入'
})

const fileBaseName = computed(() => uploadedFile.value?.fileName.replace(/\.[^.]+$/, '') || '')

const defaultTitle = computed(() => {
  if (source.value === 'bank') {
    const topic = selectedBankTopic.value
    const suffix = bankDifficulty.value === 'all' ? '随堂测验' : `${DIFFICULTY_LABELS[bankDifficulty.value]}测验`
    return `${topic?.title ?? '内置题库'} · ${suffix}`
  }
  if (source.value === 'ai') {
    return `${aiTopic.value.trim() || 'AI 主题'} · 智能测验`
  }
  return `${fileBaseName.value || '文档'} · 文档测验`
})

const defaultDescription = computed(() => {
  if (source.value === 'bank') {
    return `来自内置题库的 ${totalCount.value} 道题，涵盖${selectedBankTopic.value?.title ?? '核心知识'}的核心知识点。`
  }
  if (source.value === 'ai') {
    return `围绕「${aiTopic.value.trim() || '自定义主题'}」生成的 ${totalCount.value} 道题，难度：${DIFFICULTY_LABELS[aiDifficulty.value]}。`
  }
  return `基于文档「${uploadedFile.value?.fileName || ''}」生成的 ${totalCount.value} 道题，难度：${DIFFICULTY_LABELS[aiDifficulty.value]}。`
})

const aiReady = computed(() => {
  if (source.value === 'bank') return true
  if (aiConfig.service === 'gemini') return Boolean(aiConfig.geminiApiKey.trim())
  return Boolean(aiConfig.ollamaBaseUrl.trim())
})

const canGenerate = computed(() => {
  if (generating.value) return false
  if (totalCount.value <= 0 || totalCount.value > 20) return false
  if (source.value === 'bank') return Boolean(selectedBankTopic.value)
  if (source.value === 'ai') return Boolean(aiTopic.value.trim()) && aiReady.value
  return Boolean(uploadedFile.value?.content.trim()) && aiReady.value
})

const generateHint = computed(() => {
  if (totalCount.value <= 0) return '请至少选择一种题型并设置数量'
  if (totalCount.value > 20) return '单次最多生成 20 道题，请减少数量'
  if (source.value === 'ai' && !aiTopic.value.trim()) return '请输入测验主题'
  if (source.value === 'file' && !uploadedFile.value?.content.trim()) return '请先上传并解析文件'
  if (source.value !== 'bank' && !aiReady.value) {
    return aiConfig.service === 'gemini' ? '请填写 Gemini API Key，或切换到内置题库' : '请填写 Ollama 服务地址'
  }
  return ''
})

const configSignature = computed(() =>
  JSON.stringify({
    source: source.value,
    bankTopicId: bankTopicId.value,
    bankDifficulty: bankDifficulty.value,
    aiTopic: aiTopic.value,
    aiDifficulty: aiDifficulty.value,
    fileLength: uploadedFile.value?.content.length ?? 0,
    typeCounts,
  }),
)

watch(source, (value) => {
  generatedQuestions.value = []
  error.value = ''
  notice.value = ''
  quizTitle.value = ''
  quizDescription.value = ''
  if (value === 'bank') {
    typeCounts[QuestionType.ESSAY] = 0
  }
})

watch(configSignature, () => {
  if (generatedQuestions.value.length > 0) {
    generatedQuestions.value = []
    notice.value = ''
  }
  error.value = ''
})

onMounted(() => {
  store.load()
  const topicQuery = route.query.topic
  if (typeof topicQuery === 'string' && getBankTopic(topicQuery)) {
    source.value = 'bank'
    bankTopicId.value = topicQuery
  }
})

function bankAvailable(type: QuestionType): number {
  return selectedBankTopic.value?.questions.filter((question) => question.type === type).length ?? 0
}

function normalizeCount(type: QuestionType) {
  const value = Number(typeCounts[type]) || 0
  typeCounts[type] = Math.min(10, Math.max(0, Math.round(value)))
}

function toggleType(type: QuestionType) {
  if (source.value === 'bank' && type === QuestionType.ESSAY) return
  if (typeCounts[type] > 0) {
    typeCounts[type] = 0
  } else {
    typeCounts[type] = type === QuestionType.TRUE_FALSE ? 2 : 1
  }
}

function applyPreset(kind: 'quick' | 'full') {
  if (kind === 'quick') {
    typeCounts[QuestionType.SINGLE_CHOICE] = 3
    typeCounts[QuestionType.MULTIPLE_CHOICE] = 0
    typeCounts[QuestionType.TRUE_FALSE] = 2
    typeCounts[QuestionType.FILL_BLANK] = 0
    typeCounts[QuestionType.ESSAY] = 0
  } else {
    typeCounts[QuestionType.SINGLE_CHOICE] = 4
    typeCounts[QuestionType.MULTIPLE_CHOICE] = 2
    typeCounts[QuestionType.TRUE_FALSE] = 2
    typeCounts[QuestionType.FILL_BLANK] = 1
    typeCounts[QuestionType.ESSAY] = source.value === 'bank' ? 0 : 1
  }
}

function buildRequest(): QuestionGenerationRequest {
  const topic =
    source.value === 'bank'
      ? selectedBankTopic.value?.title ?? ''
      : source.value === 'file'
        ? aiTopic.value.trim() || fileBaseName.value || '文档内容'
        : aiTopic.value.trim()
  const context =
    source.value === 'file' ? uploadedFile.value?.content : aiContext.value.trim() || undefined
  return {
    topic,
    difficulty:
      source.value === 'bank'
        ? bankDifficulty.value === 'all'
          ? 'medium'
          : bankDifficulty.value
        : aiDifficulty.value,
    language: 'zh',
    questionTypes: activeTypes.value,
    context,
  }
}

async function handleGenerate() {
  error.value = ''
  notice.value = ''
  if (totalCount.value <= 0) {
    error.value = '请至少选择一种题型并设置数量'
    return
  }
  if (totalCount.value > 20) {
    error.value = '单次最多生成 20 道题，请减少数量'
    return
  }

  if (source.value === 'bank') {
    try {
      const questions = generateFromBank({
        topicId: bankTopicId.value,
        difficulty: bankDifficulty.value,
        types: activeTypes.value,
      })
      generatedQuestions.value = questions
      if (!quizTitle.value.trim()) quizTitle.value = defaultTitle.value
      if (!quizDescription.value.trim()) quizDescription.value = defaultDescription.value
      notice.value = `已从「${selectedBankTopic.value?.title}」题库生成 ${questions.length} 道题`
      if (questions.length < totalCount.value) {
        notice.value += `（题库中符合条件的题目有限，已尽量匹配）`
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : '生成失败，请调整筛选条件'
    }
    return
  }

  if (source.value === 'ai' && !aiTopic.value.trim()) {
    error.value = '请输入测验主题'
    return
  }
  if (source.value === 'file' && !uploadedFile.value?.content.trim()) {
    error.value = '请先上传并解析文件'
    return
  }
  if (!aiReady.value) {
    error.value =
      aiConfig.service === 'gemini'
        ? '请填写 Gemini API Key，或切换到内置题库'
        : '请填写 Ollama 服务地址'
    return
  }

  saveAIConfig({ ...aiConfig })
  generating.value = true
  try {
    const questions = await generateWithAI(buildRequest(), { ...aiConfig })
    generatedQuestions.value = questions
    if (!quizTitle.value.trim()) quizTitle.value = defaultTitle.value
    if (!quizDescription.value.trim()) quizDescription.value = defaultDescription.value
    notice.value = `AI 已生成 ${questions.length} 道题`
    if (questions.length < totalCount.value) {
      notice.value += `（请求 ${totalCount.value} 道，实际返回 ${questions.length} 道）`
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : '生成失败，请检查 AI 配置后重试'
  } finally {
    generating.value = false
  }
}

function removeQuestion(index: number) {
  generatedQuestions.value.splice(index, 1)
  if (generatedQuestions.value.length === 0) {
    notice.value = ''
  }
}

function buildQuiz(): Quiz | null {
  const questions = generatedQuestions.value
  if (questions.length === 0) return null
  return {
    id: createId('quiz'),
    title: quizTitle.value.trim() || defaultTitle.value,
    description: quizDescription.value.trim() || defaultDescription.value,
    questions: questions.map((question) => ({
      ...question,
      options: question.options?.map((option) => ({ ...option })),
      correctAnswer: Array.isArray(question.correctAnswer)
        ? [...question.correctAnswer]
        : question.correctAnswer,
    })),
    totalPoints: questions.reduce((sum, question) => sum + question.points, 0),
    createdAt: new Date().toISOString(),
    source: source.value,
    topic:
      source.value === 'bank'
        ? selectedBankTopic.value?.title
        : source.value === 'file'
          ? uploadedFile.value?.fileName
          : aiTopic.value.trim(),
    difficulty:
      source.value === 'bank'
        ? bankDifficulty.value === 'all'
          ? undefined
          : bankDifficulty.value
        : aiDifficulty.value,
  }
}

function saveAndStart() {
  const quiz = buildQuiz()
  if (!quiz) return
  store.addQuiz(quiz)
  store.startQuiz(quiz)
  router.push('/quiz')
}

function saveOnly() {
  const quiz = buildQuiz()
  if (!quiz) return
  store.addQuiz(quiz)
  router.push('/quizzes')
}

function isCorrectOption(question: Question, optionId: string): boolean {
  if (Array.isArray(question.correctAnswer)) return question.correctAnswer.includes(optionId)
  return question.correctAnswer === optionId
}

function formatAnswer(question: Question): string {
  if (Array.isArray(question.correctAnswer)) return question.correctAnswer.join('、')
  return question.correctAnswer
}

function typeBadgeClass(type: QuestionType): string {
  switch (type) {
    case QuestionType.SINGLE_CHOICE:
      return 'badge-accent'
    case QuestionType.MULTIPLE_CHOICE:
      return 'badge-blue'
    case QuestionType.TRUE_FALSE:
      return 'badge-violet'
    case QuestionType.FILL_BLANK:
      return 'badge-warning'
    default:
      return 'badge-neutral'
  }
}
</script>

<template>
  <div class="generator container">
    <div class="page-head fade-up">
      <span class="eyebrow">Create · 创建测验</span>
      <h1 class="display">出一套<em>刚刚好的题。</em></h1>
      <p class="lead">
        从内置题库即时生成，或输入主题、导入文档让 AI 出题。预览确认后保存，即可开始答题。
      </p>
    </div>

    <div class="generator-layout">
      <div class="builder glass-strong fade-up">
        <section class="builder-section">
          <div class="section-label">
            <span class="step-index">01</span>
            <div>
              <h2>选择内容来源</h2>
              <p>内置题库无需配置；AI 与文件导入需要配置 Gemini 或本地 Ollama。</p>
            </div>
          </div>

          <div class="source-grid" role="radiogroup" aria-label="内容来源">
            <button
              type="button"
              class="source-card"
              :class="{ active: source === 'bank' }"
              role="radio"
              :aria-checked="source === 'bank'"
              @click="source = 'bank'"
            >
              <span class="source-icon">📚</span>
              <strong>内置题库</strong>
              <span>8 大主题，开箱即用</span>
            </button>
            <button
              type="button"
              class="source-card"
              :class="{ active: source === 'ai' }"
              role="radio"
              :aria-checked="source === 'ai'"
              @click="source = 'ai'"
            >
              <span class="source-icon">✨</span>
              <strong>AI 生成</strong>
              <span>输入任意主题出题</span>
            </button>
            <button
              type="button"
              class="source-card"
              :class="{ active: source === 'file' }"
              role="radio"
              :aria-checked="source === 'file'"
              @click="source = 'file'"
            >
              <span class="source-icon">📄</span>
              <strong>文件导入</strong>
              <span>基于文档内容出题</span>
            </button>
          </div>

          <template v-if="source === 'bank'">
            <div class="field">
              <label class="form-label" for="bank-topic">选择题库主题</label>
              <select id="bank-topic" v-model="bankTopicId" class="select">
                <option v-for="topic in QUESTION_BANK" :key="topic.id" :value="topic.id">
                  {{ topic.title }}（{{ topic.questions.length }} 题）
                </option>
              </select>
              <p v-if="selectedBankTopic" class="form-hint">{{ selectedBankTopic.description }}</p>
            </div>
            <div class="field">
              <span class="form-label">难度偏好</span>
              <div class="segmented">
                <button
                  v-for="option in difficultyOptions"
                  :key="option.value"
                  type="button"
                  class="segment"
                  :class="{ active: bankDifficulty === option.value }"
                  @click="bankDifficulty = option.value"
                >
                  {{ option.label }}
                </button>
              </div>
              <p class="form-hint">优先抽取所选难度的题目，数量不足时会自动补充其他难度。</p>
            </div>
          </template>

          <template v-else-if="source === 'ai'">
            <div class="field">
              <label class="form-label" for="ai-topic">测验主题</label>
              <input
                id="ai-topic"
                v-model="aiTopic"
                class="input"
                type="text"
                placeholder="例如：Vue 3 组合式 API、光合作用、产品经理面试…"
              />
            </div>
            <div class="field">
              <span class="form-label">难度</span>
              <div class="segmented">
                <button
                  v-for="option in aiDifficultyOptions"
                  :key="option.value"
                  type="button"
                  class="segment"
                  :class="{ active: aiDifficulty === option.value }"
                  @click="aiDifficulty = option.value"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>
            <div class="field">
              <label class="form-label" for="ai-context">补充范围（可选）</label>
              <textarea
                id="ai-context"
                v-model="aiContext"
                class="textarea"
                placeholder="可以粘贴知识点、课程大纲或参考资料，AI 会优先围绕这些内容出题。"
              ></textarea>
            </div>
            <AIConfigPanel :config="aiConfig" />
          </template>

          <template v-else>
            <FileUploader v-model="uploadedFile" />
            <div class="field">
              <label class="form-label" for="file-topic">测验主题（可选）</label>
              <input
                id="file-topic"
                v-model="aiTopic"
                class="input"
                type="text"
                placeholder="留空则使用文件名作为主题"
              />
            </div>
            <div class="field">
              <span class="form-label">难度</span>
              <div class="segmented">
                <button
                  v-for="option in aiDifficultyOptions"
                  :key="option.value"
                  type="button"
                  class="segment"
                  :class="{ active: aiDifficulty === option.value }"
                  @click="aiDifficulty = option.value"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>
            <AIConfigPanel :config="aiConfig" />
          </template>
        </section>

        <section class="builder-section">
          <div class="section-label">
            <span class="step-index">02</span>
            <div>
              <h2>选择题型与数量</h2>
              <p>单次最多 20 道题；解答题不计入自动评分，提交后展示参考答案。</p>
            </div>
          </div>

          <div class="preset-row">
            <span class="form-label">快速预设</span>
            <div class="preset-buttons">
              <button type="button" class="btn btn-ghost btn-sm" @click="applyPreset('quick')">
                快速 5 题
              </button>
              <button type="button" class="btn btn-ghost btn-sm" @click="applyPreset('full')">
                综合 10 题
              </button>
            </div>
          </div>

          <div class="type-list">
            <div
              v-for="option in typeOptions"
              :key="option.type"
              class="type-row"
              :class="{
                active: typeCounts[option.type] > 0,
                disabled: source === 'bank' && option.type === QuestionType.ESSAY,
              }"
            >
              <button
                type="button"
                class="type-check"
                :class="{ checked: typeCounts[option.type] > 0 }"
                :disabled="source === 'bank' && option.type === QuestionType.ESSAY"
                :aria-pressed="typeCounts[option.type] > 0"
                :aria-label="`切换${option.label}`"
                @click="toggleType(option.type)"
              >
                <span v-if="typeCounts[option.type] > 0">✓</span>
              </button>
              <span class="type-icon">{{ option.icon }}</span>
              <div class="type-info">
                <strong>{{ option.label }}</strong>
                <span>{{ option.hint }}</span>
                <span v-if="source === 'bank'" class="type-available">
                  题库可提供 {{ bankAvailable(option.type) }} 题
                </span>
              </div>
              <div class="count-control">
                <button
                  type="button"
                  class="count-btn"
                  :disabled="typeCounts[option.type] <= 0"
                  :aria-label="`减少${option.label}`"
                  @click="typeCounts[option.type] = Math.max(0, typeCounts[option.type] - 1)"
                >
                  −
                </button>
                <input
                  v-model.number="typeCounts[option.type]"
                  class="count-input"
                  type="number"
                  min="0"
                  max="10"
                  :disabled="source === 'bank' && option.type === QuestionType.ESSAY"
                  :aria-label="`${option.label}数量`"
                  @change="normalizeCount(option.type)"
                />
                <button
                  type="button"
                  class="count-btn"
                  :disabled="
                    typeCounts[option.type] >= 10 ||
                    (source === 'bank' && option.type === QuestionType.ESSAY)
                  "
                  :aria-label="`增加${option.label}`"
                  @click="typeCounts[option.type] = Math.min(10, typeCounts[option.type] + 1)"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </section>

        <section class="builder-section">
          <div class="section-label">
            <span class="step-index">03</span>
            <div>
              <h2>测验信息</h2>
              <p>留空会使用自动生成的标题与描述，生成后仍可修改。</p>
            </div>
          </div>
          <div class="field">
            <label class="form-label" for="quiz-title">测验标题</label>
            <input
              id="quiz-title"
              v-model="quizTitle"
              class="input"
              type="text"
              :placeholder="defaultTitle"
              maxlength="80"
            />
          </div>
          <div class="field">
            <label class="form-label" for="quiz-desc">测验描述</label>
            <textarea
              id="quiz-desc"
              v-model="quizDescription"
              class="textarea"
              :placeholder="defaultDescription"
              maxlength="240"
            ></textarea>
          </div>
        </section>

        <div class="generate-bar">
          <div class="generate-messages">
            <p v-if="error" class="message error" role="alert">{{ error }}</p>
            <p v-else-if="notice" class="message success">{{ notice }}</p>
            <p v-else-if="generateHint" class="message hint">{{ generateHint }}</p>
            <p v-else class="message hint">
              将生成 {{ totalCount }} 道题，来源：{{ sourceLabel }}
            </p>
          </div>
          <button
            type="button"
            class="btn btn-primary btn-lg"
            :disabled="!canGenerate"
            @click="handleGenerate"
          >
            <span v-if="generating" class="spinner"></span>
            {{ generating ? 'AI 正在出题…' : generatedQuestions.length ? '重新生成题目' : '生成题目' }}
          </button>
        </div>
      </div>

      <aside class="summary glass fade-up" style="animation-delay: 0.08s">
        <span class="eyebrow">Summary</span>
        <h2>本次出题</h2>
        <dl class="summary-list">
          <div>
            <dt>内容来源</dt>
            <dd>{{ sourceLabel }}</dd>
          </div>
          <div>
            <dt>主题</dt>
            <dd>
              {{
                source === 'bank'
                  ? selectedBankTopic?.title
                  : source === 'file'
                    ? aiTopic.trim() || fileBaseName || '文档内容'
                    : aiTopic.trim() || '待填写'
              }}
            </dd>
          </div>
          <div>
            <dt>难度</dt>
            <dd>
              {{
                source === 'bank'
                  ? bankDifficulty === 'all'
                    ? '全部难度'
                    : DIFFICULTY_LABELS[bankDifficulty]
                  : DIFFICULTY_LABELS[aiDifficulty]
              }}
            </dd>
          </div>
          <div>
            <dt>总题数</dt>
            <dd>{{ totalCount }} 题</dd>
          </div>
        </dl>

        <div class="summary-types">
          <div v-for="item in activeTypes" :key="item.type" class="summary-type">
            <span>{{ QUESTION_TYPE_LABELS[item.type] }}</span>
            <strong>× {{ item.count }}</strong>
          </div>
          <p v-if="activeTypes.length === 0" class="form-hint">还没有选择题型</p>
        </div>

        <div class="summary-tips">
          <strong>小提示</strong>
          <ul>
            <li>内置题库生成即时完成，不消耗任何额度。</li>
            <li>AI 模式建议一次生成 5–10 题，质量更稳定。</li>
            <li>生成后可以逐题预览，删除不满意的题目再保存。</li>
          </ul>
        </div>
      </aside>
    </div>

    <section v-if="generatedQuestions.length" class="preview-section fade-up">
      <div class="preview-head">
        <div>
          <span class="eyebrow">Preview</span>
          <h2 class="section-title">题目预览（{{ generatedQuestions.length }} 题）</h2>
          <p class="section-desc">检查题目与答案，确认无误后保存并开始测验。</p>
        </div>
        <div class="preview-actions">
          <button type="button" class="btn btn-ghost" :disabled="generating" @click="handleGenerate">
            重新生成
          </button>
          <button type="button" class="btn btn-ghost" @click="saveOnly">仅保存</button>
          <button type="button" class="btn btn-primary" @click="saveAndStart">保存并开始测验 →</button>
        </div>
      </div>

      <div class="preview-list">
        <article v-for="(question, index) in generatedQuestions" :key="question.id" class="question-card glass">
          <div class="question-head">
            <div class="question-meta">
              <span class="question-index">{{ String(index + 1).padStart(2, '0') }}</span>
              <span class="badge" :class="typeBadgeClass(question.type)">
                {{ QUESTION_TYPE_LABELS[question.type] }}
              </span>
              <span class="badge badge-neutral">{{ question.points }} 分</span>
              <span v-if="question.difficulty" class="badge badge-neutral">
                {{ DIFFICULTY_LABELS[question.difficulty] }}
              </span>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" @click="removeQuestion(index)">
              移除
            </button>
          </div>

          <h3 class="question-content">{{ question.content }}</h3>

          <div v-if="question.options?.length" class="preview-options">
            <div
              v-for="option in question.options"
              :key="option.id"
              class="preview-option"
              :class="{ correct: isCorrectOption(question, option.id) }"
            >
              <span class="option-id">{{ option.id }}</span>
              <span>{{ option.text }}</span>
              <span v-if="isCorrectOption(question, option.id)" class="option-correct">✓ 正确答案</span>
            </div>
          </div>

          <div v-else class="answer-line">
            <span class="answer-label">参考答案</span>
            <span class="answer-value">{{ formatAnswer(question) }}</span>
          </div>

          <p v-if="question.explanation" class="explanation">
            <strong>解析</strong>
            {{ question.explanation }}
          </p>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page-head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 30px;
}

.generator-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.72fr);
  gap: 22px;
  align-items: start;
}

.builder {
  padding: 26px;
  border-radius: 30px;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.builder-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.builder-section + .builder-section {
  padding-top: 26px;
  border-top: 1px solid var(--line);
}

.section-label {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.step-index {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.section-label h2 {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.section-label p {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
}

.source-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.source-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 14px;
  border-radius: 18px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.55);
  text-align: left;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.source-card:hover {
  border-color: rgba(0, 184, 169, 0.45);
  transform: translateY(-2px);
}

.source-card.active {
  border-color: var(--accent);
  background: rgba(0, 184, 169, 0.08);
  box-shadow: 0 8px 20px rgba(0, 150, 160, 0.12);
}

.source-icon {
  font-size: 20px;
  line-height: 1;
  margin-bottom: 4px;
}

.source-card strong {
  font-size: 13.5px;
  font-weight: 800;
}

.source-card span:last-child {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.5;
}

.segmented {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  background: rgba(12, 22, 51, 0.05);
  align-self: flex-start;
}

.segment {
  padding: 8px 14px;
  border: none;
  border-radius: 11px;
  background: transparent;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--muted);
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.segment.active {
  background: #fff;
  color: var(--ink);
  box-shadow: 0 4px 12px rgba(24, 44, 92, 0.08);
}

.preset-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.preset-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.type-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.type-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.48);
  transition: border-color 0.2s ease, background 0.2s ease;
}

.type-row.active {
  border-color: rgba(0, 184, 169, 0.4);
  background: rgba(255, 255, 255, 0.78);
}

.type-row.disabled {
  opacity: 0.55;
}

.type-check {
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  border: 1.5px solid var(--line-strong);
  background: #fff;
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  flex-shrink: 0;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.type-check.checked {
  background: var(--accent);
  border-color: var(--accent);
}

.type-check:disabled {
  cursor: not-allowed;
}

.type-icon {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: rgba(12, 22, 51, 0.06);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-2);
  flex-shrink: 0;
}

.type-info {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}

.type-info strong {
  font-size: 13.5px;
  font-weight: 800;
}

.type-info span {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.5;
}

.type-info .type-available {
  color: var(--accent-strong);
  font-weight: 600;
}

.count-control {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 12px;
  background: rgba(12, 22, 51, 0.05);
  flex-shrink: 0;
}

.count-btn {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 9px;
  background: #fff;
  font-size: 15px;
  font-weight: 700;
  color: var(--ink-2);
  transition: background 0.2s ease, color 0.2s ease;
}

.count-btn:hover:not(:disabled) {
  background: var(--accent);
  color: #fff;
}

.count-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.count-input {
  width: 38px;
  padding: 4px 0;
  border: none;
  background: transparent;
  text-align: center;
  font-size: 13px;
  font-weight: 800;
  -moz-appearance: textfield;
}

.count-input::-webkit-outer-spin-button,
.count-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.count-input:focus {
  outline: none;
}

.generate-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding-top: 22px;
  border-top: 1px solid var(--line);
}

.generate-messages {
  flex: 1;
  min-width: 200px;
}

.message {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.6;
}

.message.error {
  color: var(--danger);
}

.message.success {
  color: var(--success);
}

.message.hint {
  color: var(--muted);
}

.summary {
  padding: 24px;
  border-radius: 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  position: sticky;
  top: 96px;
}

.summary h2 {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.summary-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.summary-list div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--line);
}

.summary-list dt {
  font-size: 12px;
  color: var(--muted);
  flex-shrink: 0;
}

.summary-list dd {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  text-align: right;
  word-break: break-word;
}

.summary-types {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.summary-type {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.6);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-2);
}

.summary-type strong {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--accent-strong);
}

.summary-tips {
  padding: 14px;
  border-radius: 16px;
  background: rgba(0, 184, 169, 0.07);
}

.summary-tips strong {
  font-size: 12.5px;
  font-weight: 800;
  color: var(--accent-strong);
}

.summary-tips ul {
  margin: 8px 0 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.summary-tips li {
  font-size: 12px;
  line-height: 1.65;
  color: var(--ink-2);
}

.preview-section {
  margin-top: 40px;
}

.preview-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.preview-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preview-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.question-card {
  padding: 22px;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.question-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.question-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
}

.question-index {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.question-content {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.55;
}

.preview-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.preview-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 13px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  color: var(--ink-2);
}

.preview-option.correct {
  border-color: rgba(15, 157, 88, 0.4);
  background: var(--success-soft);
  color: #0b6b3d;
  font-weight: 600;
}

.option-id {
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: rgba(12, 22, 51, 0.06);
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}

.option-correct {
  margin-left: auto;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.answer-line {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 13px;
  background: var(--success-soft);
  font-size: 13px;
  color: #0b6b3d;
}

.answer-label {
  font-size: 11.5px;
  font-weight: 800;
  flex-shrink: 0;
}

.answer-value {
  font-weight: 600;
  white-space: pre-wrap;
  word-break: break-word;
}

.explanation {
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--muted);
  padding-top: 10px;
  border-top: 1px dashed var(--line);
}

.explanation strong {
  color: var(--ink-2);
  margin-right: 6px;
}

@media (max-width: 960px) {
  .generator-layout {
    grid-template-columns: 1fr;
  }

  .summary {
    position: static;
  }
}

@media (max-width: 640px) {
  .builder {
    padding: 18px;
    border-radius: 24px;
  }

  .source-grid {
    grid-template-columns: 1fr;
  }

  .source-card {
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .source-icon {
    margin-bottom: 0;
  }

  .source-card span:last-child {
    flex-basis: 100%;
    padding-left: 28px;
  }

  .type-row {
    flex-wrap: wrap;
  }

  .type-info {
    flex-basis: calc(100% - 80px);
  }

  .count-control {
    margin-left: auto;
  }

  .preview-options {
    grid-template-columns: 1fr;
  }

  .question-card {
    padding: 18px;
  }

  .generate-bar .btn {
    width: 100%;
  }
}
</style>
