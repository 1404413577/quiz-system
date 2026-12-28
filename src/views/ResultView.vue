<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isAnswerPresent, useQuizStore } from '@/stores/quiz'
import {
  QUESTION_TYPE_LABELS,
  QuestionType,
  type Question,
  type UserAnswer,
} from '@/types/quiz'

const route = useRoute()
const router = useRouter()
const store = useQuizStore()

onMounted(() => {
  store.load()
})

const result = computed(() => store.getResult(String(route.params.id)))
const quiz = computed(() => (result.value ? store.getQuiz(result.value.quizId) : undefined))

const reviewItems = computed(() => {
  if (!result.value || !quiz.value) return []
  return quiz.value.questions.map((question, index) => ({
    question,
    index,
    userAnswer: result.value!.userAnswers.find((item) => item.questionId === question.id),
  }))
})

const hasObjective = computed(() => (result.value?.totalPoints ?? 0) > 0)

const wrongCount = computed(() => {
  if (!result.value) return 0
  return result.value.userAnswers.filter(
    (item) =>
      item.isCorrect === false &&
      isAnswerPresent(item.answer) &&
      quiz.value?.questions.find((question) => question.id === item.questionId)?.type !==
        QuestionType.ESSAY,
  ).length
})

const unansweredCount = computed(() => {
  if (!result.value || !quiz.value) return 0
  return quiz.value.questions.filter((question) => {
    if (question.type === QuestionType.ESSAY) return false
    const answer = result.value!.userAnswers.find((item) => item.questionId === question.id)
    return !isAnswerPresent(answer?.answer)
  }).length
})

const evaluation = computed(() => {
  if (!result.value) return { title: '', desc: '' }
  if (!hasObjective.value) {
    return {
      title: '已完成主观题',
      desc: '本套测验只包含解答题，请对照参考答案进行自评。',
    }
  }
  const percentage = result.value.percentage
  if (percentage >= 90) {
    return { title: '太棒了，几乎满分！', desc: '知识点掌握得非常扎实，可以挑战更高难度的题目了。' }
  }
  if (percentage >= 80) {
    return { title: '表现优秀！', desc: '大部分题目都答对了，看看错题解析，把细节补齐就更稳了。' }
  }
  if (percentage >= 60) {
    return { title: '基础不错，继续加油', desc: '核心概念已经掌握，重点复习错题与解析，再测一次会更好。' }
  }
  return { title: '还有提升空间', desc: '别灰心，逐题看看解析，理解思路后再重新挑战一次。' }
})

const ringStyle = computed(() => {
  const percentage = result.value?.percentage ?? 0
  if (!hasObjective.value) {
    return { background: 'conic-gradient(rgba(12, 22, 51, 0.12) 360deg, rgba(12, 22, 51, 0.08) 0deg)' }
  }
  return {
    background: `conic-gradient(var(--accent) ${percentage * 3.6}deg, rgba(12, 22, 51, 0.08) 0deg)`,
  }
})

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds} 秒`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (mins >= 60) {
    const hours = Math.floor(mins / 60)
    return `${hours} 小时 ${mins % 60} 分`
  }
  return secs > 0 ? `${mins} 分 ${secs} 秒` : `${mins} 分钟`
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function retake() {
  if (!quiz.value) return
  store.startQuiz(quiz.value)
  router.push('/quiz')
}

function isCorrectOption(question: Question, optionId: string): boolean {
  if (Array.isArray(question.correctAnswer)) return question.correctAnswer.includes(optionId)
  return question.correctAnswer === optionId
}

function isSelectedOption(userAnswer: UserAnswer | undefined, optionId: string): boolean {
  if (!userAnswer) return false
  if (Array.isArray(userAnswer.answer)) return userAnswer.answer.includes(optionId)
  return userAnswer.answer === optionId
}

function formatAnswer(answer: string | string[] | undefined): string {
  if (Array.isArray(answer)) return answer.length ? answer.join('、') : '未作答'
  return answer && answer.trim() ? answer : '未作答'
}

function statusOf(userAnswer: UserAnswer | undefined, question: Question): {
  label: string
  className: string
} {
  if (question.type === QuestionType.ESSAY) {
    return { label: '主观题', className: 'badge-violet' }
  }
  if (!isAnswerPresent(userAnswer?.answer)) {
    return { label: '未作答', className: 'badge-neutral' }
  }
  if (userAnswer?.isCorrect) {
    return { label: '回答正确', className: 'badge-success' }
  }
  return { label: '回答错误', className: 'badge-danger' }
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
  <div class="result-page container">
    <div v-if="!result" class="empty-state glass fade-up">
      <span class="empty-icon">🔎</span>
      <h3>没有找到这份成绩</h3>
      <p>成绩可能已被删除，或者链接不正确。去「我的测验」看看其他记录吧。</p>
      <div class="empty-actions">
        <RouterLink to="/quizzes" class="btn btn-primary">我的测验</RouterLink>
        <RouterLink to="/generator" class="btn btn-ghost">创建测验</RouterLink>
      </div>
    </div>

    <template v-else>
      <section class="result-hero glass-strong fade-up">
        <div class="score-ring" :style="ringStyle">
          <div class="score-ring-inner">
            <template v-if="hasObjective">
              <strong>{{ result.percentage }}<small>%</small></strong>
              <span>{{ result.score }} / {{ result.totalPoints }} 分</span>
            </template>
            <template v-else>
              <strong class="essay-only">主观</strong>
              <span>对照参考答案自评</span>
            </template>
          </div>
        </div>

        <div class="hero-info">
          <span class="eyebrow">Result · 测验结果</span>
          <h1>{{ evaluation.title }}</h1>
          <p class="hero-desc">{{ evaluation.desc }}</p>
          <div class="hero-quiz">
            <strong>{{ result.quizTitle }}</strong>
            <span>完成于 {{ formatDateTime(result.completedAt) }}</span>
          </div>

          <div class="result-stats">
            <div class="result-stat">
              <span>答对</span>
              <strong>{{ result.correctCount }} 题</strong>
            </div>
            <div class="result-stat">
              <span>答错</span>
              <strong>{{ wrongCount }} 题</strong>
            </div>
            <div class="result-stat">
              <span>未作答</span>
              <strong>{{ unansweredCount }} 题</strong>
            </div>
            <div class="result-stat">
              <span>用时</span>
              <strong>{{ formatTime(result.timeSpent) }}</strong>
            </div>
          </div>

          <div class="hero-actions">
            <button v-if="quiz" type="button" class="btn btn-primary" @click="retake">
              重新测验 →
            </button>
            <RouterLink to="/quizzes" class="btn btn-ghost">返回我的测验</RouterLink>
            <RouterLink to="/generator" class="btn btn-ghost">再创建一套</RouterLink>
          </div>
        </div>
      </section>

      <section v-if="reviewItems.length" class="review-section">
        <div class="section-head">
          <div>
            <span class="eyebrow">Review</span>
            <h2 class="section-title">逐题解析</h2>
            <p class="section-desc">
              共 {{ result.totalQuestions }} 题，其中 {{ result.essayCount ?? 0 }} 道主观题不计入自动评分。
            </p>
          </div>
        </div>

        <div class="review-list">
          <article
            v-for="item in reviewItems"
            :key="item.question.id"
            class="review-card glass fade-up"
            :style="{ animationDelay: `${Math.min(item.index, 8) * 0.03}s` }"
          >
            <div class="review-head">
              <div class="review-meta">
                <span class="review-index">{{ String(item.index + 1).padStart(2, '0') }}</span>
                <span class="badge" :class="typeBadgeClass(item.question.type)">
                  {{ QUESTION_TYPE_LABELS[item.question.type] }}
                </span>
                <span class="badge" :class="statusOf(item.userAnswer, item.question).className">
                  {{ statusOf(item.userAnswer, item.question).label }}
                </span>
                <span class="badge badge-neutral">{{ item.question.points }} 分</span>
              </div>
              <span v-if="item.userAnswer?.points" class="earned">
                +{{ item.userAnswer.points }} 分
              </span>
            </div>

            <h3 class="review-content">{{ item.question.content }}</h3>

            <div v-if="item.question.options?.length" class="review-options">
              <div
                v-for="option in item.question.options"
                :key="option.id"
                class="review-option"
                :class="{
                  correct: isCorrectOption(item.question, option.id),
                  selected: isSelectedOption(item.userAnswer, option.id),
                  'wrong-selected':
                    isSelectedOption(item.userAnswer, option.id) &&
                    !isCorrectOption(item.question, option.id),
                }"
              >
                <span class="option-id">{{ option.id }}</span>
                <span class="option-text">{{ option.text }}</span>
                <span class="option-tags">
                  <span v-if="isSelectedOption(item.userAnswer, option.id)" class="option-tag">
                    你的选择
                  </span>
                  <span v-if="isCorrectOption(item.question, option.id)" class="option-tag correct-tag">
                    正确答案
                  </span>
                </span>
              </div>
            </div>

            <div v-else class="answer-compare">
              <div class="compare-row">
                <span class="compare-label">你的答案</span>
                <span
                  class="compare-value"
                  :class="{
                    'is-wrong':
                      item.question.type !== QuestionType.ESSAY &&
                      !isAnswerPresent(item.userAnswer?.answer),
                  }"
                >
                  {{ formatAnswer(item.userAnswer?.answer) }}
                </span>
              </div>
              <div class="compare-row">
                <span class="compare-label">
                  {{ item.question.type === QuestionType.ESSAY ? '参考答案' : '正确答案' }}
                </span>
                <span class="compare-value correct-value">{{ formatAnswer(item.question.correctAnswer) }}</span>
              </div>
            </div>

            <p v-if="item.question.explanation" class="review-explanation">
              <strong>解析</strong>
              {{ item.question.explanation }}
            </p>
          </article>
        </div>
      </section>

      <section v-else class="no-review glass">
        <p>原测验已被删除，无法展示逐题解析。</p>
        <RouterLink to="/quizzes" class="btn btn-ghost btn-sm">返回我的测验</RouterLink>
      </section>
    </template>
  </div>
</template>

<style scoped>
.result-hero {
  display: flex;
  align-items: center;
  gap: 36px;
  padding: 34px;
  border-radius: 32px;
  margin-bottom: 40px;
}

.score-ring {
  width: 190px;
  height: 190px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  padding: 12px;
  box-shadow: 0 18px 40px rgba(0, 150, 160, 0.16);
}

.score-ring-inner {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
  padding: 10px;
}

.score-ring-inner strong {
  font-size: 46px;
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 1;
  color: var(--ink);
}

.score-ring-inner strong small {
  font-size: 18px;
  font-weight: 800;
  color: var(--muted);
  margin-left: 2px;
}

.score-ring-inner strong.essay-only {
  font-size: 30px;
  letter-spacing: -0.03em;
}

.score-ring-inner span {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  line-height: 1.4;
}

.hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.hero-info h1 {
  font-size: clamp(1.6rem, 3vw, 2.3rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.hero-desc {
  font-size: 14px;
  line-height: 1.7;
  color: var(--muted);
}

.hero-quiz {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 12px;
  margin-top: 2px;
}

.hero-quiz strong {
  font-size: 14px;
  font-weight: 800;
}

.hero-quiz span {
  font-size: 12px;
  color: var(--muted);
}

.result-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  width: 100%;
  margin-top: 8px;
}

.result-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid var(--line);
}

.result-stat span {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}

.result-stat strong {
  font-size: 14px;
  font-weight: 800;
  color: var(--ink);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.review-section {
  margin-top: 8px;
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.review-card {
  padding: 22px;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.review-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.review-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.review-index {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.earned {
  font-size: 12.5px;
  font-weight: 800;
  color: var(--success);
  white-space: nowrap;
}

.review-content {
  font-size: 15.5px;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.55;
}

.review-options {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.review-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 13px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.55);
  font-size: 13px;
  color: var(--ink-2);
}

.review-option.correct {
  border-color: rgba(15, 157, 88, 0.4);
  background: var(--success-soft);
  color: #0b6b3d;
}

.review-option.wrong-selected {
  border-color: rgba(229, 72, 77, 0.4);
  background: var(--danger-soft);
  color: #a52a2f;
}

.option-id {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: rgba(12, 22, 51, 0.06);
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}

.option-text {
  flex: 1;
  line-height: 1.55;
}

.option-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  justify-content: flex-end;
}

.option-tag {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(12, 22, 51, 0.07);
  white-space: nowrap;
}

.correct-tag {
  background: rgba(15, 157, 88, 0.16);
  color: #0b6b3d;
}

.answer-compare {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.compare-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid var(--line);
  font-size: 13px;
}

.compare-label {
  font-size: 11.5px;
  font-weight: 800;
  color: var(--muted);
  flex-shrink: 0;
  min-width: 56px;
}

.compare-value {
  font-weight: 600;
  color: var(--ink-2);
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.65;
}

.compare-value.is-wrong {
  color: var(--danger);
}

.correct-value {
  color: #0b6b3d;
}

.review-explanation {
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--muted);
  padding-top: 10px;
  border-top: 1px dashed var(--line);
}

.review-explanation strong {
  color: var(--ink-2);
  margin-right: 6px;
}

.no-review {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 20px 24px;
  border-radius: 22px;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 860px) {
  .result-hero {
    flex-direction: column;
    align-items: flex-start;
    gap: 24px;
    padding: 24px;
  }

  .score-ring {
    width: 160px;
    height: 160px;
    align-self: center;
  }

  .score-ring-inner strong {
    font-size: 38px;
  }

  .result-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .review-card {
    padding: 18px;
  }

  .review-option {
    flex-wrap: wrap;
  }

  .option-tags {
    flex-basis: 100%;
    justify-content: flex-start;
    padding-left: 34px;
  }

  .hero-actions .btn {
    flex: 1;
  }
}
</style>
