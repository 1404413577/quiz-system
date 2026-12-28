import { QUESTION_BANK, getBankTopic, type BankQuestion } from '@/data/questionBank'
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  QuestionType,
  type AIConfig,
  type Difficulty,
  type Option,
  type Question,
  type QuestionGenerationRequest,
  type Quiz,
} from '@/types/quiz'
import { GeminiService } from './geminiService'
import { OllamaService } from './ollamaService'

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

function pointsForDifficulty(difficulty: Difficulty): number {
  if (difficulty === 'easy') return 5
  if (difficulty === 'hard') return 15
  return 10
}

function toQuestion(bankQuestion: BankQuestion, topicTitle: string): Question {
  return {
    id: createId('q'),
    type: bankQuestion.type,
    content: bankQuestion.content,
    options: bankQuestion.options?.map((option) => ({ ...option })),
    correctAnswer: Array.isArray(bankQuestion.correctAnswer)
      ? [...bankQuestion.correctAnswer]
      : bankQuestion.correctAnswer,
    explanation: bankQuestion.explanation,
    points: bankQuestion.points ?? pointsForDifficulty(bankQuestion.difficulty),
    createdAt: new Date().toISOString(),
    difficulty: bankQuestion.difficulty,
    topic: topicTitle,
  }
}

function pickFromPool(
  pool: BankQuestion[],
  count: number,
  difficulty: Difficulty | 'all',
): BankQuestion[] {
  const preferred =
    difficulty === 'all' ? pool : pool.filter((question) => question.difficulty === difficulty)
  const fallback = difficulty === 'all' ? [] : pool.filter((question) => question.difficulty !== difficulty)
  return [...shuffle(preferred), ...shuffle(fallback)].slice(0, Math.max(0, count))
}

export interface BankGenerationOptions {
  topicId: string
  difficulty?: Difficulty | 'all'
  types?: { type: QuestionType; count: number }[]
  count?: number
}

export function generateFromBank(options: BankGenerationOptions): Question[] {
  const topic = getBankTopic(options.topicId)
  if (!topic) {
    throw new Error('未找到对应的内置题库')
  }

  const difficulty = options.difficulty ?? 'all'
  const activeTypes = (options.types ?? []).filter((item) => item.count > 0)
  let picked: BankQuestion[] = []

  if (activeTypes.length > 0) {
    for (const item of activeTypes) {
      const pool = topic.questions.filter((question) => question.type === item.type)
      picked.push(...pickFromPool(pool, item.count, difficulty))
    }
  } else {
    picked = pickFromPool(topic.questions, options.count ?? 5, difficulty)
  }

  if (picked.length === 0) {
    throw new Error('该题库中没有符合条件的题目，请调整题型或难度')
  }

  return shuffle(picked).map((question) => toQuestion(question, topic.title))
}

export function buildBankQuiz(
  topicId: string,
  count = 6,
  options: { difficulty?: Difficulty | 'all'; types?: { type: QuestionType; count: number }[] } = {},
): Quiz {
  const topic = getBankTopic(topicId)
  if (!topic) throw new Error('未找到对应的内置题库')
  const questions = generateFromBank({
    topicId,
    difficulty: options.difficulty ?? 'all',
    types: options.types,
    count,
  })
  const difficulty = options.difficulty && options.difficulty !== 'all' ? options.difficulty : undefined
  return {
    id: createId('quiz'),
    title: `${topic.title} · 随堂测验`,
    description: `来自内置题库的 ${questions.length} 道题，涵盖${topic.title}的核心知识点。`,
    questions,
    totalPoints: questions.reduce((sum, question) => sum + question.points, 0),
    createdAt: new Date().toISOString(),
    source: 'bank',
    topic: topic.title,
    difficulty,
  }
}

export function getBankStats() {
  return {
    topics: QUESTION_BANK.length,
    questions: QUESTION_BANK.reduce((sum, topic) => sum + topic.questions.length, 0),
  }
}

function buildPrompt(request: QuestionGenerationRequest): string {
  const typeLines = request.questionTypes
    .filter((item) => item.count > 0)
    .map((item) => `- ${QUESTION_TYPE_LABELS[item.type]}（${item.type}）：${item.count} 道`)
    .join('\n')
  const total = request.questionTypes.reduce((sum, item) => sum + item.count, 0)
  const context = request.context?.trim()
    ? `\n参考内容（请优先基于以下内容出题）：\n"""\n${request.context.trim().slice(0, 6000)}\n"""\n`
    : ''

  return `你是一位严谨的出题专家。请根据要求生成一套测验题目，并只返回合法 JSON，不要输出 Markdown 代码块或任何解释文字。

主题：${request.topic}
难度：${DIFFICULTY_LABELS[request.difficulty]}
语言：${request.language === 'zh' ? '简体中文' : 'English'}
题目总数：${total} 道
题型与数量：
${typeLines}
${context}
返回格式必须严格如下：
{
  "questions": [
    {
      "type": "single_choice",
      "content": "题干",
      "options": [
        { "id": "A", "text": "选项 A" },
        { "id": "B", "text": "选项 B" },
        { "id": "C", "text": "选项 C" },
        { "id": "D", "text": "选项 D" }
      ],
      "correctAnswer": "A",
      "explanation": "解析",
      "points": 10
    }
  ]
}

规则：
1. type 只能是 single_choice、multiple_choice、true_false、fill_blank、essay 之一。
2. 单选题和多选题必须提供 4 个选项，id 依次为 A、B、C、D；单选题 correctAnswer 为单个字母，多选题 correctAnswer 为字母数组（如 ["A","C"]）。
3. 判断题 correctAnswer 只能是 "对" 或 "错"，不需要 options。
4. 填空题 correctAnswer 为字符串，多个可接受答案用 | 分隔；不需要 options。
5. 解答题 correctAnswer 为参考答案要点，不需要 options。
6. 每题都要有简洁清晰的 explanation，points 为 5~15 的整数。
7. 必须生成恰好 ${total} 道题，且各题型数量与要求完全一致；题目不要重复，答案必须准确。`
}

function extractJson(raw: string): unknown {
  let text = raw.trim()
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()

  const tryParse = (value: string): unknown => {
    try {
      return JSON.parse(value)
    } catch {
      return undefined
    }
  }

  const direct = tryParse(text)
  if (direct !== undefined) return direct

  const objectStart = text.indexOf('{')
  const objectEnd = text.lastIndexOf('}')
  if (objectStart !== -1 && objectEnd > objectStart) {
    const parsed = tryParse(text.slice(objectStart, objectEnd + 1))
    if (parsed !== undefined) return parsed
  }

  const arrayStart = text.indexOf('[')
  const arrayEnd = text.lastIndexOf(']')
  if (arrayStart !== -1 && arrayEnd > arrayStart) {
    const parsed = tryParse(text.slice(arrayStart, arrayEnd + 1))
    if (parsed !== undefined) return parsed
  }

  throw new Error('AI 返回的内容不是合法 JSON，请重试或更换模型')
}

function normalizeOptions(raw: unknown): Option[] {
  if (!Array.isArray(raw)) return []
  const options: Option[] = []
  raw.forEach((item, index) => {
    if (typeof item === 'string') {
      options.push({ id: String.fromCharCode(65 + index), text: item.trim() })
    } else if (item && typeof item === 'object') {
      const record = item as Record<string, unknown>
      const id = String(record.id ?? String.fromCharCode(65 + index)).trim().toUpperCase()
      const text = String(record.text ?? record.label ?? record.content ?? '').trim()
      if (text) options.push({ id: id || String.fromCharCode(65 + index), text })
    }
  })
  return options
}

function normalizeTrueFalse(value: unknown): '对' | '错' {
  if (typeof value === 'boolean') return value ? '对' : '错'
  const text = String(value ?? '').trim().toLowerCase()
  if (['对', '正确', 'true', 't', 'yes', '是', '√', '1'].includes(text)) return '对'
  if (['错', '错误', 'false', 'f', 'no', '否', '×', '0'].includes(text)) return '错'
  throw new Error('判断题答案无法识别')
}

function normalizeQuestion(raw: unknown, request: QuestionGenerationRequest, index: number): Question {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`第 ${index + 1} 题格式无效`)
  }
  const record = raw as Record<string, unknown>
  const typeValue = String(record.type ?? '').trim()
  if (!Object.values(QuestionType).includes(typeValue as QuestionType)) {
    throw new Error(`第 ${index + 1} 题题型无效：${typeValue || '空'}`)
  }
  const type = typeValue as QuestionType
  const content = String(record.content ?? record.question ?? record.title ?? '').trim()
  if (!content) {
    throw new Error(`第 ${index + 1} 题缺少题干`)
  }

  const explanation = String(record.explanation ?? record.analysis ?? '').trim()
  const rawPoints = Number(record.points)
  const points = Number.isFinite(rawPoints) && rawPoints > 0 ? Math.min(100, Math.round(rawPoints)) : 10
  const base = {
    id: createId('q'),
    type,
    content,
    explanation,
    points,
    createdAt: new Date().toISOString(),
    difficulty: request.difficulty,
    topic: request.topic,
  }

  if (type === QuestionType.SINGLE_CHOICE || type === QuestionType.MULTIPLE_CHOICE) {
    const options = normalizeOptions(record.options)
    if (options.length < 2) {
      throw new Error(`第 ${index + 1} 题缺少有效选项`)
    }
    const optionIds = options.map((option) => option.id)
    const rawAnswer = record.correctAnswer ?? record.answer
    const resolveId = (value: unknown): string => {
      const text = String(value ?? '').trim()
      const upper = text.toUpperCase()
      if (optionIds.includes(upper)) return upper
      const matched = options.find((option) => option.text.trim() === text)
      if (matched) return matched.id
      throw new Error(`第 ${index + 1} 题答案与选项不匹配`)
    }

    if (type === QuestionType.SINGLE_CHOICE) {
      const answer = resolveId(Array.isArray(rawAnswer) ? rawAnswer[0] : rawAnswer)
      return { ...base, options, correctAnswer: answer }
    }

    const answerList = Array.isArray(rawAnswer)
      ? rawAnswer
      : String(rawAnswer ?? '')
          .split(/[,，、|\s]+/)
          .filter(Boolean)
    const answers = [...new Set(answerList.map(resolveId))]
    if (answers.length === 0) {
      throw new Error(`第 ${index + 1} 题缺少正确答案`)
    }
    return { ...base, options, correctAnswer: answers }
  }

  if (type === QuestionType.TRUE_FALSE) {
    return { ...base, correctAnswer: normalizeTrueFalse(record.correctAnswer ?? record.answer) }
  }

  if (type === QuestionType.FILL_BLANK) {
    const rawAnswer = record.correctAnswer ?? record.answer
    const answer = Array.isArray(rawAnswer) ? rawAnswer.join('|') : String(rawAnswer ?? '').trim()
    if (!answer) throw new Error(`第 ${index + 1} 题缺少正确答案`)
    return { ...base, correctAnswer: answer }
  }

  const rawAnswer = record.correctAnswer ?? record.answer ?? record.referenceAnswer
  const answer = Array.isArray(rawAnswer) ? rawAnswer.join('\n') : String(rawAnswer ?? '').trim()
  return { ...base, correctAnswer: answer }
}

export function parseAIResponse(raw: string, request: QuestionGenerationRequest): Question[] {
  const parsed = extractJson(raw)
  let list: unknown[] = []
  if (Array.isArray(parsed)) {
    list = parsed
  } else if (parsed && typeof parsed === 'object') {
    const record = parsed as Record<string, unknown>
    if (Array.isArray(record.questions)) list = record.questions
    else if (Array.isArray(record.data)) list = record.data
  }

  if (list.length === 0) {
    throw new Error('AI 返回的内容中没有题目，请重试')
  }

  const questions: Question[] = []
  let firstError = ''
  list.forEach((item, index) => {
    try {
      questions.push(normalizeQuestion(item, request, index))
    } catch (error) {
      if (!firstError) firstError = error instanceof Error ? error.message : '题目解析失败'
    }
  })

  if (questions.length === 0) {
    throw new Error(firstError || 'AI 返回的题目无法解析，请重试')
  }

  const requested = request.questionTypes.reduce((sum, item) => sum + item.count, 0)
  return requested > 0 ? questions.slice(0, requested) : questions
}

export async function generateWithAI(
  request: QuestionGenerationRequest,
  config: AIConfig,
): Promise<Question[]> {
  const prompt = buildPrompt(request)
  const raw =
    config.service === 'gemini'
      ? await new GeminiService(config).generateJson(prompt)
      : await new OllamaService(config).generateJson(prompt)
  return parseAIResponse(raw, request)
}
