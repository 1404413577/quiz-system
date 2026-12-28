<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { QUESTION_BANK, TOTAL_BANK_QUESTIONS } from '@/data/questionBank'
import { buildBankQuiz } from '@/services/questionService'
import { useQuizStore } from '@/stores/quiz'
import type { Quiz } from '@/types/quiz'

const router = useRouter()
const store = useQuizStore()

const recentQuizzes = computed(() => store.quizzes.slice(0, 3))
const demoSelected = ref<string | null>(null)
const demoOptions = [
  { id: 'A', text: 'string' },
  { id: 'B', text: 'number' },
  { id: 'C', text: 'object' },
  { id: 'D', text: 'boolean' },
]

function quickStart(topicId: string) {
  const quiz = buildBankQuiz(topicId, 5)
  store.addQuiz(quiz)
  store.startQuiz(quiz)
  router.push('/quiz')
}

function goGenerate(topicId: string) {
  router.push({ path: '/generator', query: { topic: topicId } })
}

function startQuiz(quiz: Quiz) {
  store.startQuiz(quiz)
  router.push('/quiz')
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`
}
</script>

<template>
  <div class="home">
    <section class="hero container">
      <div class="hero-copy fade-up">
        <span class="eyebrow">AI Quiz Studio · 智能出题</span>
        <h1 class="display">把任何主题，变成一场<em>好玩的测验。</em></h1>
        <p class="lead">
          内置 8 大主题题库，开箱即用；也可以输入主题或导入文档，让 Gemini / Ollama
          为你出题。答题后自动评分、逐题解析，所有数据保存在浏览器本地。
        </p>
        <div class="hero-actions">
          <RouterLink to="/generator" class="btn btn-primary btn-lg">开始创建测验 →</RouterLink>
          <RouterLink to="/quizzes" class="btn btn-ghost btn-lg">浏览我的测验</RouterLink>
        </div>
        <div class="hero-stats">
          <div class="stat">
            <strong>{{ QUESTION_BANK.length }}</strong>
            <span>内置主题</span>
          </div>
          <div class="stat">
            <strong>{{ TOTAL_BANK_QUESTIONS }}</strong>
            <span>精选题目</span>
          </div>
          <div class="stat">
            <strong>{{ store.stats.quizzes }}</strong>
            <span>我的测验</span>
          </div>
          <div class="stat">
            <strong>{{ store.stats.attempts }}</strong>
            <span>完成次数</span>
          </div>
        </div>
      </div>

      <div class="hero-visual fade-up" style="animation-delay: 0.12s">
        <div class="demo-card glass-strong">
          <div class="demo-top">
            <span class="badge badge-accent">单选题 · 10 分</span>
            <span class="demo-progress">1 / 5</span>
          </div>
          <h3>以下哪个不是 JavaScript 的原始类型？</h3>
          <div class="demo-options">
            <button
              v-for="option in demoOptions"
              :key="option.id"
              type="button"
              class="demo-option"
              :class="{
                selected: demoSelected === option.id,
                correct: demoSelected && option.id === 'C',
                wrong: demoSelected === option.id && option.id !== 'C',
              }"
              @click="demoSelected = option.id"
            >
              <span class="option-id">{{ option.id }}</span>
              <span>{{ option.text }}</span>
              <span v-if="demoSelected && option.id === 'C'" class="option-mark">✓</span>
              <span v-else-if="demoSelected === option.id" class="option-mark">×</span>
            </button>
          </div>
          <p v-if="demoSelected" class="demo-feedback">
            {{ demoSelected === 'C' ? '回答正确！object 是引用类型，不是原始类型。' : '再想想：object 属于引用类型，不是原始类型。' }}
          </p>
          <p v-else class="demo-feedback muted">点击选项试试看，正确答案是 C。</p>
        </div>
        <div class="float-chip chip-1">✦ 无需配置</div>
        <div class="float-chip chip-2">⚡ 自动评分</div>
        <div class="float-chip chip-3">🔒 本地保存</div>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <div>
          <span class="eyebrow">Question Bank</span>
          <h2 class="section-title">内置题库，打开就能测</h2>
          <p class="section-desc">每个主题都经过整理，覆盖核心概念与常见易错点。选择主题即可快速生成一套测验。</p>
        </div>
        <RouterLink to="/generator" class="btn btn-ghost">自定义出题 →</RouterLink>
      </div>

      <div class="topic-grid">
        <article
          v-for="(topic, index) in QUESTION_BANK"
          :key="topic.id"
          class="topic-card glass fade-up"
          :style="{ animationDelay: `${Math.min(index, 6) * 0.05}s` }"
        >
          <div class="topic-head">
            <span
              class="topic-icon"
              :style="{ background: `${topic.color}26`, color: 'var(--ink)' }"
            >
              {{ topic.icon }}
            </span>
            <span class="badge badge-neutral">{{ topic.questions.length }} 题</span>
          </div>
          <h3>{{ topic.title }}</h3>
          <p>{{ topic.description }}</p>
          <div class="topic-actions">
            <button type="button" class="btn btn-primary btn-sm" @click="quickStart(topic.id)">
              快速挑战
            </button>
            <button type="button" class="btn btn-ghost btn-sm" @click="goGenerate(topic.id)">
              去生成
            </button>
          </div>
        </article>
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <div>
          <span class="eyebrow">How it works</span>
          <h2 class="section-title">三步，完成一场测验</h2>
        </div>
      </div>
      <div class="steps">
        <div class="step glass fade-up">
          <span class="step-num">01</span>
          <h3>选择题库或输入主题</h3>
          <p>使用内置题库，或输入任意主题、导入 .txt / .md / .docx 文档作为出题范围。</p>
        </div>
        <div class="step glass fade-up" style="animation-delay: 0.08s">
          <span class="step-num">02</span>
          <h3>生成并保存测验</h3>
          <p>选择题型与数量，内置题库即时生成；AI 模式会输出结构化题目，可预览后保存。</p>
        </div>
        <div class="step glass fade-up" style="animation-delay: 0.16s">
          <span class="step-num">03</span>
          <h3>答题、评分、看解析</h3>
          <p>支持单选、多选、判断、填空与解答题，提交后自动评分并逐题展示解析。</p>
        </div>
      </div>
    </section>

    <section class="container section">
      <div class="recent-layout">
        <div class="recent-main">
          <div class="section-head">
            <div>
              <span class="eyebrow">Recent</span>
              <h2 class="section-title">最近的测验</h2>
            </div>
            <RouterLink v-if="store.quizzes.length" to="/quizzes" class="btn btn-ghost btn-sm">
              全部测验 →
            </RouterLink>
          </div>

          <div v-if="recentQuizzes.length" class="recent-list">
            <article v-for="quiz in recentQuizzes" :key="quiz.id" class="recent-card glass">
              <div class="recent-info">
                <div class="recent-tags">
                  <span class="badge badge-accent">{{ quiz.questions.length }} 题</span>
                  <span class="badge badge-neutral">{{ quiz.totalPoints }} 分</span>
                  <span class="badge badge-blue">{{ formatDate(quiz.createdAt) }}</span>
                </div>
                <h3>{{ quiz.title }}</h3>
                <p>{{ quiz.description }}</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" @click="startQuiz(quiz)">
                开始 →
              </button>
            </article>
          </div>
          <div v-else class="empty-state glass">
            <span class="empty-icon">✦</span>
            <h3>还没有测验</h3>
            <p>从上方题库快速挑战，或者去创建一个属于你的测验。</p>
            <div class="empty-actions">
              <RouterLink to="/generator" class="btn btn-primary">创建测验</RouterLink>
            </div>
          </div>
        </div>

        <aside class="ai-callout glass-strong fade-up">
          <span class="badge badge-violet">AI 模式 · 可选</span>
          <h3>让 AI 为你的内容出题</h3>
          <p>
            支持 Google Gemini API 与本地 Ollama。输入主题或导入文档，AI
            会按题型数量生成结构化题目，并附带解析。
          </p>
          <ul>
            <li>API Key 只保存在当前浏览器</li>
            <li>请求直接发往 Gemini 或本地 Ollama</li>
            <li>不配置 AI 也能使用全部内置题库</li>
          </ul>
          <RouterLink to="/generator" class="btn btn-dark btn-block">去试试 AI 出题 →</RouterLink>
        </aside>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  align-items: center;
  gap: 48px;
  padding-top: 20px;
  padding-bottom: 28px;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 6px;
}

.hero-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 26px;
  margin-top: 14px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  width: 100%;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat strong {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.stat span {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.hero-visual {
  position: relative;
  padding: 18px 8px;
}

.demo-card {
  position: relative;
  z-index: 1;
  padding: 26px;
  border-radius: 30px;
  background: rgba(255, 255, 255, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow: var(--shadow-lg);
  backdrop-filter: blur(22px);
  transform: rotate(1.2deg);
}

.demo-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.demo-progress {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  font-family: var(--font-mono);
}

.demo-card h3 {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.45;
}

.demo-options {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 18px;
}

.demo-option {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 13px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.72);
  font-size: 13.5px;
  font-weight: 600;
  text-align: left;
  color: var(--ink-2);
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.demo-option:hover {
  border-color: rgba(0, 184, 169, 0.5);
  transform: translateX(2px);
}

.demo-option.selected {
  border-color: var(--accent-2);
  background: var(--blue-soft);
}

.demo-option.correct {
  border-color: var(--success);
  background: var(--success-soft);
  color: #0b6b3d;
}

.demo-option.wrong {
  border-color: var(--danger);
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
  font-size: 11.5px;
  font-weight: 800;
  flex-shrink: 0;
}

.option-mark {
  margin-left: auto;
  font-weight: 800;
}

.demo-feedback {
  margin-top: 14px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--success);
  line-height: 1.6;
}

.demo-feedback.muted {
  color: var(--muted);
}

.float-chip {
  position: absolute;
  z-index: 2;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow: var(--shadow-md);
  font-size: 12px;
  font-weight: 800;
  color: var(--ink-2);
  animation: chipFloat 5s ease-in-out infinite alternate;
}

.chip-1 {
  top: 0;
  right: 4px;
}

.chip-2 {
  bottom: 6px;
  left: -8px;
  animation-delay: -1.6s;
}

.chip-3 {
  bottom: 46px;
  right: -6px;
  animation-delay: -3.2s;
}

@keyframes chipFloat {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(-9px);
  }
}

.section {
  margin-top: 72px;
}

.topic-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.topic-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px;
  border-radius: 24px;
  transition: transform 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
}

.topic-card:hover {
  transform: translateY(-4px);
  background: rgba(255, 255, 255, 0.82);
  box-shadow: var(--shadow-md);
}

.topic-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.topic-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.topic-card h3 {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-top: 2px;
}

.topic-card p {
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--muted);
  flex: 1;
}

.topic-actions {
  display: flex;
  gap: 8px;
  margin-top: 6px;
  flex-wrap: wrap;
}

.steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.step {
  padding: 24px;
  border-radius: 24px;
}

.step-num {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--accent-strong);
  background: var(--accent-soft);
  padding: 4px 9px;
  border-radius: 8px;
  margin-bottom: 14px;
}

.step h3 {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.step p {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.75;
  color: var(--muted);
}

.recent-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 0.85fr);
  gap: 24px;
  align-items: start;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.recent-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  border-radius: 22px;
}

.recent-info {
  min-width: 0;
}

.recent-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.recent-card h3 {
  font-size: 15.5px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.recent-card p {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ai-callout {
  padding: 26px;
  border-radius: 28px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: sticky;
  top: 96px;
}

.ai-callout h3 {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.3;
}

.ai-callout p {
  font-size: 13px;
  line-height: 1.75;
  color: var(--muted);
}

.ai-callout ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.ai-callout li {
  position: relative;
  padding-left: 18px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-2);
}

.ai-callout li::before {
  content: '✓';
  position: absolute;
  left: 0;
  color: var(--accent-strong);
  font-weight: 800;
}

.ai-callout .btn {
  margin-top: 6px;
}

@media (max-width: 1020px) {
  .topic-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 860px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 28px;
    padding-top: 8px;
  }

  .hero-visual {
    max-width: 520px;
    width: 100%;
    margin: 0 auto;
  }

  .recent-layout {
    grid-template-columns: 1fr;
  }

  .ai-callout {
    position: static;
  }

  .steps {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .topic-grid {
    grid-template-columns: 1fr;
  }

  .hero-stats {
    gap: 18px;
  }

  .stat strong {
    font-size: 20px;
  }

  .recent-card {
    flex-direction: column;
    align-items: flex-start;
  }

  .float-chip {
    display: none;
  }

  .demo-card {
    transform: none;
    padding: 20px;
  }
}
</style>
