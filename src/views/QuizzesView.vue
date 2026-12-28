<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuizStore } from '@/stores/quiz'
import type { Quiz, QuizResult } from '@/types/quiz'

const router = useRouter()
const store = useQuizStore()

const search = ref('')
const deleteTarget = ref<Quiz | null>(null)

const filteredQuizzes = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  if (!keyword) return store.quizzes
  return store.quizzes.filter(
    (quiz) =>
      quiz.title.toLowerCase().includes(keyword) ||
      quiz.description.toLowerCase().includes(keyword) ||
      (quiz.topic ?? '').toLowerCase().includes(keyword),
  )
})

onMounted(() => {
  store.load()
})

function startQuiz(quiz: Quiz) {
  store.startQuiz(quiz)
  router.push('/quiz')
}

function viewResult(result: QuizResult) {
  router.push(`/result/${result.id}`)
}

function confirmDelete() {
  if (!deleteTarget.value) return
  store.removeQuiz(deleteTarget.value.id)
  deleteTarget.value = null
}

function sourceLabel(source?: Quiz['source']): string {
  if (source === 'bank') return '内置题库'
  if (source === 'ai') return 'AI 生成'
  if (source === 'file') return '文件导入'
  return '自定义'
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function scoreClass(percentage: number): string {
  if (percentage >= 80) return 'badge-success'
  if (percentage >= 60) return 'badge-warning'
  return 'badge-danger'
}
</script>

<template>
  <div class="quizzes container">
    <div class="page-head fade-up">
      <div>
        <span class="eyebrow">Library · 我的测验</span>
        <h1 class="display">已经出好的<em>测验。</em></h1>
        <p class="lead">所有测验与成绩都保存在当前浏览器，随时可以重新作答或查看解析。</p>
      </div>
      <RouterLink to="/generator" class="btn btn-primary btn-lg">+ 创建新测验</RouterLink>
    </div>

    <div class="stats-row fade-up" style="animation-delay: 0.05s">
      <div class="stat-card glass">
        <span class="stat-label">测验数量</span>
        <strong>{{ store.stats.quizzes }}</strong>
      </div>
      <div class="stat-card glass">
        <span class="stat-label">完成次数</span>
        <strong>{{ store.stats.attempts }}</strong>
      </div>
      <div class="stat-card glass">
        <span class="stat-label">平均得分</span>
        <strong>{{ store.stats.averagePercentage }}<small>%</small></strong>
      </div>
      <div class="stat-card glass">
        <span class="stat-label">题目总数</span>
        <strong>{{ store.stats.questions }}</strong>
      </div>
    </div>

    <div v-if="store.quizzes.length === 0" class="empty-state glass fade-up">
      <span class="empty-icon">✦</span>
      <h3>还没有保存的测验</h3>
      <p>去创建一套新测验吧，可以从内置题库快速生成，也可以用 AI 根据主题或文档出题。</p>
      <div class="empty-actions">
        <RouterLink to="/generator" class="btn btn-primary">创建测验</RouterLink>
        <RouterLink to="/" class="btn btn-ghost">浏览内置题库</RouterLink>
      </div>
    </div>

    <template v-else>
      <div v-if="store.quizzes.length > 3" class="toolbar fade-up">
        <input
          v-model="search"
          class="input search-input"
          type="search"
          placeholder="搜索测验标题、主题或描述…"
          aria-label="搜索测验"
        />
        <span class="text-muted toolbar-count">共 {{ filteredQuizzes.length }} 套测验</span>
      </div>

      <div v-if="filteredQuizzes.length === 0" class="empty-state glass">
        <span class="empty-icon">🔍</span>
        <h3>没有匹配的测验</h3>
        <p>换个关键词试试，或者清空搜索条件。</p>
        <div class="empty-actions">
          <button type="button" class="btn btn-ghost" @click="search = ''">清空搜索</button>
        </div>
      </div>

      <div v-else class="quiz-grid">
        <article
          v-for="(quiz, index) in filteredQuizzes"
          :key="quiz.id"
          class="quiz-card glass fade-up"
          :style="{ animationDelay: `${Math.min(index, 6) * 0.04}s` }"
        >
          <div class="quiz-top">
            <div class="quiz-tags">
              <span class="badge badge-accent">{{ quiz.questions.length }} 题</span>
              <span class="badge badge-neutral">{{ quiz.totalPoints }} 分</span>
              <span class="badge badge-blue">{{ sourceLabel(quiz.source) }}</span>
            </div>
            <button
              type="button"
              class="btn btn-ghost btn-sm delete-btn"
              aria-label="删除测验"
              @click="deleteTarget = quiz"
            >
              删除
            </button>
          </div>

          <h2>{{ quiz.title }}</h2>
          <p class="quiz-desc">{{ quiz.description }}</p>

          <div class="quiz-meta">
            <span>创建于 {{ formatDate(quiz.createdAt) }}</span>
            <span v-if="quiz.topic">· {{ quiz.topic }}</span>
          </div>

          <div class="quiz-actions">
            <button type="button" class="btn btn-primary" @click="startQuiz(quiz)">
              开始测验 →
            </button>
          </div>

          <div v-if="store.getQuizResults(quiz.id).length" class="history">
            <div class="history-head">
              <strong>最近成绩</strong>
              <span>{{ store.getQuizResults(quiz.id).length }} 次记录</span>
            </div>
            <button
              v-for="result in store.getQuizResults(quiz.id).slice(0, 3)"
              :key="result.id"
              type="button"
              class="history-row"
              @click="viewResult(result)"
            >
              <span class="history-date">{{ formatDateTime(result.completedAt) }}</span>
              <span class="history-score">
                {{ result.score }} / {{ result.totalPoints }} 分
              </span>
              <span class="badge" :class="scoreClass(result.percentage)">
                {{ result.percentage }}%
              </span>
              <span class="history-arrow">→</span>
            </button>
          </div>
        </article>
      </div>
    </template>

    <Teleport to="body">
      <div v-if="deleteTarget" class="dialog-overlay" @click.self="deleteTarget = null">
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <h3 id="delete-title">删除这套测验？</h3>
          <p>
            将删除「{{ deleteTarget.title }}」以及它的
            {{ store.getQuizResults(deleteTarget.id).length }} 条成绩记录，此操作无法撤销。
          </p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-ghost" @click="deleteTarget = null">取消</button>
            <button type="button" class="btn btn-danger" @click="confirmDelete">确认删除</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 26px;
}

.page-head > div {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 24px;
}

.stat-card {
  padding: 16px 18px;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.stat-card strong {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.stat-card small {
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
  margin-left: 2px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.search-input {
  max-width: 360px;
}

.toolbar-count {
  font-size: 12.5px;
  font-weight: 600;
}

.quiz-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}

.quiz-card {
  padding: 22px;
  border-radius: 26px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
}

.quiz-card:hover {
  transform: translateY(-3px);
  background: rgba(255, 255, 255, 0.8);
  box-shadow: var(--shadow-md);
}

.quiz-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.quiz-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.delete-btn {
  color: var(--muted);
  flex-shrink: 0;
}

.delete-btn:hover {
  color: var(--danger);
  border-color: rgba(229, 72, 77, 0.3);
  background: var(--danger-soft);
}

.quiz-card h2 {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.4;
  margin-top: 2px;
}

.quiz-desc {
  font-size: 13px;
  line-height: 1.7;
  color: var(--muted);
}

.quiz-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 11.5px;
  color: var(--muted);
}

.quiz-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.history {
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2px;
}

.history-head strong {
  font-size: 12px;
  font-weight: 800;
  color: var(--ink-2);
}

.history-head span {
  font-size: 11.5px;
  color: var(--muted);
}

.history-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  text-align: left;
  transition: background 0.2s ease, transform 0.2s ease;
}

.history-row:hover {
  background: #fff;
  transform: translateX(2px);
}

.history-date {
  color: var(--muted);
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-score {
  font-weight: 700;
  color: var(--ink-2);
  white-space: nowrap;
}

.history-arrow {
  color: var(--muted);
  font-weight: 700;
}

@media (max-width: 860px) {
  .stats-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .quiz-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .page-head .btn {
    width: 100%;
  }

  .search-input {
    max-width: none;
  }

  .quiz-card {
    padding: 18px;
  }
}
</style>
