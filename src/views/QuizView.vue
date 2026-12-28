<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { isAnswerPresent, useQuizStore } from '@/stores/quiz'
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  QuestionType,
  type Option,
} from '@/types/quiz'

const router = useRouter()
const store = useQuizStore()

const showSubmitDialog = ref(false)
const showExitDialog = ref(false)
const elapsed = ref(0)
let timer: number | undefined

const quiz = computed(() => store.currentQuiz)
const question = computed(() => store.currentQuestion)
const total = computed(() => store.totalQuestions)
const index = computed(() => store.currentQuestionIndex)
const answeredCount = computed(() => store.answeredCount)
const unansweredCount = computed(() => Math.max(0, total.value - answeredCount.value))

const singleAnswer = computed<string>({
  get: () => {
    const current = question.value
    if (!current) return ''
    const answer = store.answers[current.id]
    return typeof answer === 'string' ? answer : ''
  },
  set: (value) => {
    if (question.value) store.setAnswer(question.value.id, value)
  },
})

const multipleAnswer = computed<string[]>({
  get: () => {
    const current = question.value
    if (!current) return []
    const answer = store.answers[current.id]
    return Array.isArray(answer) ? answer : []
  },
  set: (value) => {
    if (question.value) store.setAnswer(question.value.id, value)
  },
})

const textAnswer = computed<string>({
  get: () => {
    const current = question.value
    if (!current) return ''
    const answer = store.answers[current.id]
    return typeof answer === 'string' ? answer : ''
  },
  set: (value) => {
    if (question.value) store.setAnswer(question.value.id, value)
  },
})

function updateElapsed() {
  if (!store.startedAt) {
    elapsed.value = 0
    return
  }
  elapsed.value = Math.max(0, Math.floor((Date.now() - new Date(store.startedAt).getTime()) / 1000))
}

onMounted(() => {
  store.load()
  updateElapsed()
  timer = window.setInterval(updateElapsed, 1000)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (mins >= 60) {
    const hours = Math.floor(mins / 60)
    return `${hours}:${String(mins % 60).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function isSelected(option: Option): boolean {
  const current = question.value
  if (!current) return false
  if (current.type === QuestionType.MULTIPLE_CHOICE) {
    return multipleAnswer.value.includes(option.id)
  }
  return singleAnswer.value === option.id
}

function selectOption(option: Option) {
  const current = question.value
  if (!current) return
  if (current.type === QuestionType.MULTIPLE_CHOICE) {
    const selected = multipleAnswer.value
    multipleAnswer.value = selected.includes(option.id)
      ? selected.filter((id) => id !== option.id)
      : [...selected, option.id]
  } else {
    singleAnswer.value = option.id
  }
}

function selectTrueFalse(value: '对' | '错') {
  singleAnswer.value = value
}

function goTo(target: number) {
  store.goTo(target)
}

function next() {
  if (store.isLastQuestion) {
    showSubmitDialog.value = true
  } else {
    store.next()
  }
}

function previous() {
  store.previous()
}

function isAnswered(questionId: string): boolean {
  return isAnswerPresent(store.answers[questionId])
}

function submitQuiz() {
  showSubmitDialog.value = false
  const result = store.finishQuiz()
  if (result) {
    router.push(`/result/${result.id}`)
  }
}

function exitQuiz() {
  showExitDialog.value = false
  store.abandonQuiz()
  router.push('/quizzes')
}
</script>

<template>
  <div class="quiz-page container">
    <div v-if="!quiz || !question" class="empty-state glass fade-up">
      <span class="empty-icon">📝</span>
      <h3>没有正在进行的测验</h3>
      <p>从「我的测验」选择一套开始，或者去创建一套新的测验。</p>
      <div class="empty-actions">
        <RouterLink to="/quizzes" class="btn btn-primary">我的测验</RouterLink>
        <RouterLink to="/generator" class="btn btn-ghost">创建测验</RouterLink>
      </div>
    </div>

    <template v-else>
      <div class="quiz-topbar glass fade-up">
        <div class="quiz-title-wrap">
          <span class="eyebrow">Quiz in progress</span>
          <h1>{{ quiz.title }}</h1>
          <p v-if="quiz.description">{{ quiz.description }}</p>
        </div>
        <div class="topbar-right">
          <span class="pill timer-pill">
            <span class="timer-dot"></span>
            用时 {{ formatTime(elapsed) }}
          </span>
          <button type="button" class="btn btn-ghost btn-sm" @click="showExitDialog = true">
            退出测验
          </button>
        </div>
      </div>

      <div class="progress-row fade-up" style="animation-delay: 0.04s">
        <div class="progress-track" role="progressbar" :aria-valuenow="store.progress" aria-valuemin="0" aria-valuemax="100">
          <span class="progress-fill" :style="{ width: `${store.progress}%` }"></span>
        </div>
        <div class="progress-meta">
          <span>第 <strong>{{ index + 1 }}</strong> / {{ total }} 题</span>
          <span>已作答 {{ answeredCount }} / {{ total }}</span>
        </div>
      </div>

      <div class="quiz-layout">
        <section class="question-panel glass-strong fade-up" style="animation-delay: 0.08s">
          <div class="question-head">
            <div class="question-tags">
              <span class="badge badge-accent">{{ QUESTION_TYPE_LABELS[question.type] }}</span>
              <span class="badge badge-neutral">{{ question.points }} 分</span>
              <span v-if="question.difficulty" class="badge badge-neutral">
                {{ DIFFICULTY_LABELS[question.difficulty] }}
              </span>
              <span v-if="question.topic" class="badge badge-blue">{{ question.topic }}</span>
            </div>
            <span class="question-number">{{ String(index + 1).padStart(2, '0') }}</span>
          </div>

          <h2 class="question-content">{{ question.content }}</h2>

          <div
            v-if="
              question.type === QuestionType.SINGLE_CHOICE ||
              question.type === QuestionType.MULTIPLE_CHOICE
            "
            class="options"
            :class="{ multiple: question.type === QuestionType.MULTIPLE_CHOICE }"
          >
            <button
              v-for="option in question.options"
              :key="option.id"
              type="button"
              class="option-btn"
              :class="{
                selected: isSelected(option),
                multi: question.type === QuestionType.MULTIPLE_CHOICE,
              }"
              :aria-pressed="isSelected(option)"
              @click="selectOption(option)"
            >
              <span class="option-id">{{ option.id }}</span>
              <span class="option-text">{{ option.text }}</span>
              <span class="option-indicator" aria-hidden="true">
                {{ isSelected(option) ? '✓' : '' }}
              </span>
            </button>
            <p v-if="question.type === QuestionType.MULTIPLE_CHOICE" class="answer-hint">
              多选题：请选出所有正确选项，全部选对才得分。
            </p>
          </div>

          <div v-else-if="question.type === QuestionType.TRUE_FALSE" class="tf-grid">
            <button
              type="button"
              class="tf-btn"
              :class="{ selected: singleAnswer === '对' }"
              :aria-pressed="singleAnswer === '对'"
              @click="selectTrueFalse('对')"
            >
              <span class="tf-icon">✓</span>
              <span>对</span>
            </button>
            <button
              type="button"
              class="tf-btn wrong"
              :class="{ selected: singleAnswer === '错' }"
              :aria-pressed="singleAnswer === '错'"
              @click="selectTrueFalse('错')"
            >
              <span class="tf-icon">×</span>
              <span>错</span>
            </button>
          </div>

          <div v-else-if="question.type === QuestionType.FILL_BLANK" class="text-answer">
            <label class="form-label" :for="`answer-${question.id}`">你的答案</label>
            <input
              :id="`answer-${question.id}`"
              v-model="textAnswer"
              class="input answer-input"
              type="text"
              placeholder="请输入答案…"
              autocomplete="off"
            />
            <p class="answer-hint">忽略大小写、空格与常见标点；多个等价答案均可得分。</p>
          </div>

          <div v-else class="text-answer">
            <label class="form-label" :for="`answer-${question.id}`">你的回答</label>
            <textarea
              :id="`answer-${question.id}`"
              v-model="textAnswer"
              class="textarea answer-textarea"
              placeholder="写下你的回答或要点…"
            ></textarea>
            <p class="answer-hint">解答题不计入自动评分，提交后可查看参考答案。</p>
          </div>

          <div class="question-actions">
            <button
              type="button"
              class="btn btn-ghost"
              :disabled="index === 0"
              @click="previous"
            >
              ← 上一题
            </button>
            <button
              v-if="!store.isLastQuestion"
              type="button"
              class="btn btn-primary"
              @click="next"
            >
              下一题 →
            </button>
            <button v-else type="button" class="btn btn-primary" @click="showSubmitDialog = true">
              提交测验 →
            </button>
          </div>
        </section>

        <aside class="nav-panel glass fade-up" style="animation-delay: 0.12s">
          <div class="nav-head">
            <h2>答题卡</h2>
            <span>{{ answeredCount }} / {{ total }} 已答</span>
          </div>
          <div class="nav-grid">
            <button
              v-for="(item, i) in quiz.questions"
              :key="item.id"
              type="button"
              class="nav-cell"
              :class="{
                active: i === index,
                answered: isAnswered(item.id),
              }"
              :aria-label="`第 ${i + 1} 题${isAnswered(item.id) ? '，已作答' : '，未作答'}`"
              :aria-current="i === index ? 'step' : undefined"
              @click="goTo(i)"
            >
              {{ i + 1 }}
            </button>
          </div>
          <div class="nav-legend">
            <span><i class="dot current"></i>当前</span>
            <span><i class="dot done"></i>已答</span>
            <span><i class="dot todo"></i>未答</span>
          </div>
          <div class="nav-summary">
            <p>已作答 {{ answeredCount }} 题，还有 {{ unansweredCount }} 题未作答。</p>
            <button type="button" class="btn btn-primary btn-block" @click="showSubmitDialog = true">
              提交测验
            </button>
          </div>
        </aside>
      </div>
    </template>

    <Teleport to="body">
      <div v-if="showSubmitDialog" class="dialog-overlay" @click.self="showSubmitDialog = false">
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="submit-title">
          <h3 id="submit-title">确认提交测验？</h3>
          <p>
            你已作答 {{ answeredCount }} / {{ total }} 题<span v-if="unansweredCount > 0">，还有
              <strong>{{ unansweredCount }}</strong> 题未作答</span>。提交后将立即评分并生成解析。
          </p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-ghost" @click="showSubmitDialog = false">
              继续答题
            </button>
            <button type="button" class="btn btn-primary" @click="submitQuiz">确认提交</button>
          </div>
        </div>
      </div>

      <div v-if="showExitDialog" class="dialog-overlay" @click.self="showExitDialog = false">
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="exit-title">
          <h3 id="exit-title">退出本次测验？</h3>
          <p>当前作答进度会被放弃，不会生成成绩记录。你可以随时重新开始这套测验。</p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-ghost" @click="showExitDialog = false">
              继续答题
            </button>
            <button type="button" class="btn btn-danger" @click="exitQuiz">退出测验</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.quiz-topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 22px 24px;
  border-radius: 26px;
  margin-bottom: 16px;
}

.quiz-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.quiz-title-wrap h1 {
  font-size: clamp(1.3rem, 2.4vw, 1.8rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.3;
}

.quiz-title-wrap p {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
  flex-shrink: 0;
}

.timer-pill {
  font-family: var(--font-mono);
  font-size: 12px;
  background: rgba(255, 255, 255, 0.8);
}

.timer-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
  animation: pulse 1.8s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.82);
  }
}

.progress-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}

.progress-track {
  height: 8px;
  border-radius: 999px;
  background: rgba(12, 22, 51, 0.08);
  overflow: hidden;
}

.progress-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--accent), var(--accent-2) 60%, var(--accent-3));
  transition: width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.progress-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.progress-meta strong {
  color: var(--ink);
}

.quiz-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 0.65fr);
  gap: 18px;
  align-items: start;
}

.question-panel {
  padding: 28px;
  border-radius: 28px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.question-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.question-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.question-number {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
}

.question-content {
  font-size: clamp(1.1rem, 2vw, 1.35rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.55;
}

.options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.option-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1.5px solid var(--line);
  background: rgba(255, 255, 255, 0.62);
  text-align: left;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-2);
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.option-btn:hover {
  border-color: rgba(0, 184, 169, 0.5);
  background: #fff;
  transform: translateX(2px);
}

.option-btn.selected {
  border-color: var(--accent);
  background: rgba(0, 184, 169, 0.1);
  color: var(--ink);
  box-shadow: 0 8px 20px rgba(0, 150, 160, 0.12);
}

.option-id {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: rgba(12, 22, 51, 0.06);
  font-size: 12px;
  font-weight: 800;
  flex-shrink: 0;
  transition: background 0.2s ease, color 0.2s ease;
}

.option-btn.selected .option-id {
  background: var(--accent);
  color: #fff;
}

.option-text {
  flex: 1;
  line-height: 1.6;
}

.option-indicator {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1.5px solid var(--line-strong);
  font-size: 12px;
  font-weight: 800;
  color: #fff;
  flex-shrink: 0;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.option-btn.multi .option-indicator {
  border-radius: 8px;
}

.option-btn.selected .option-indicator {
  background: var(--accent);
  border-color: var(--accent);
}

.answer-hint {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
  margin-top: 2px;
}

.tf-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.tf-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  border-radius: 18px;
  border: 1.5px solid var(--line);
  background: rgba(255, 255, 255, 0.62);
  font-size: 16px;
  font-weight: 800;
  color: var(--ink-2);
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}

.tf-btn:hover {
  border-color: rgba(0, 184, 169, 0.5);
  background: #fff;
  transform: translateY(-2px);
}

.tf-btn.selected {
  border-color: var(--success);
  background: var(--success-soft);
  color: #0b6b3d;
  box-shadow: 0 8px 20px rgba(15, 157, 88, 0.14);
}

.tf-btn.wrong.selected {
  border-color: var(--danger);
  background: var(--danger-soft);
  color: #a52a2f;
  box-shadow: 0 8px 20px rgba(229, 72, 77, 0.14);
}

.tf-icon {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: rgba(12, 22, 51, 0.06);
  font-size: 15px;
}

.text-answer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.answer-input {
  padding: 14px 16px;
  font-size: 15px;
}

.answer-textarea {
  min-height: 160px;
  padding: 14px 16px;
  font-size: 14px;
}

.question-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
  flex-wrap: wrap;
}

.nav-panel {
  padding: 22px;
  border-radius: 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: sticky;
  top: 96px;
}

.nav-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.nav-head h2 {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.nav-head span {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.nav-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 7px;
}

.nav-cell {
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 11px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.6);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-2);
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
}

.nav-cell:hover {
  transform: translateY(-1px);
  border-color: var(--line-strong);
}

.nav-cell.answered {
  background: var(--accent-soft);
  border-color: rgba(0, 184, 169, 0.35);
  color: var(--accent-strong);
}

.nav-cell.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
  box-shadow: 0 6px 14px rgba(12, 22, 51, 0.22);
}

.nav-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
}

.nav-legend span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 3px;
  display: inline-block;
}

.dot.current {
  background: var(--ink);
}

.dot.done {
  background: var(--accent);
}

.dot.todo {
  background: rgba(12, 22, 51, 0.16);
}

.nav-summary {
  padding-top: 14px;
  border-top: 1px dashed var(--line);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.nav-summary p {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
}

@media (max-width: 900px) {
  .quiz-layout {
    grid-template-columns: 1fr;
  }

  .nav-panel {
    position: static;
    order: -1;
  }

  .nav-grid {
    grid-template-columns: repeat(10, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .quiz-topbar {
    flex-direction: column;
    padding: 18px;
  }

  .topbar-right {
    width: 100%;
    justify-content: space-between;
  }

  .question-panel {
    padding: 20px;
    border-radius: 24px;
  }

  .nav-panel {
    padding: 18px;
  }

  .nav-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .question-actions .btn {
    flex: 1;
  }
}
</style>
