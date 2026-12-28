<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { TOTAL_BANK_QUESTIONS, QUESTION_BANK } from '@/data/questionBank'
import { useQuizStore } from '@/stores/quiz'

const store = useQuizStore()
const showResetDialog = ref(false)

onMounted(() => {
  store.load()
})

function resetData() {
  store.resetAll()
  showResetDialog.value = false
}
</script>

<template>
  <div class="about container">
    <div class="page-head fade-up">
      <span class="eyebrow">About · 关于</span>
      <h1 class="display">关于这个<em>测验系统。</em></h1>
      <p class="lead">
        一个纯前端运行的智能测验工具：内置 {{ QUESTION_BANK.length }} 个主题、{{ TOTAL_BANK_QUESTIONS }}
        道精选题目，也可以接入 Gemini 或本地 Ollama，根据主题和文档生成新题。
      </p>
    </div>

    <div class="about-grid">
      <section class="about-card glass fade-up">
        <span class="card-icon">🧩</span>
        <h2>能做什么</h2>
        <ul>
          <li>从内置题库快速生成单选、多选、判断、填空与解答题。</li>
          <li>输入任意主题，让 AI 按指定题型和数量出题。</li>
          <li>导入 .txt / .md / .docx 文档，基于内容生成测验。</li>
          <li>答题过程自动保存，刷新页面也能继续作答。</li>
          <li>提交后自动评分，逐题展示正确答案与解析。</li>
        </ul>
      </section>

      <section class="about-card glass fade-up" style="animation-delay: 0.05s">
        <span class="card-icon">🛠️</span>
        <h2>技术栈</h2>
        <div class="tech-tags">
          <span class="pill">Vue 3</span>
          <span class="pill">TypeScript</span>
          <span class="pill">Vite</span>
          <span class="pill">Pinia</span>
          <span class="pill">Vue Router</span>
          <span class="pill">@google/genai</span>
          <span class="pill">Ollama</span>
          <span class="pill">mammoth</span>
        </div>
        <p class="card-text">
          单页应用，构建产物为纯静态文件，可部署到 GitHub Pages、任意静态托管或 Docker。
          没有后端服务，所有逻辑都在浏览器中完成。
        </p>
      </section>

      <section class="about-card glass fade-up" style="animation-delay: 0.1s">
        <span class="card-icon">🔒</span>
        <h2>数据与隐私</h2>
        <ul>
          <li>测验、成绩与进行中的答题进度保存在浏览器 localStorage。</li>
          <li>Gemini API Key 只保存在当前浏览器，不会上传到本站服务器。</li>
          <li>AI 请求由浏览器直接发送到你配置的 Gemini API 或本地 Ollama。</li>
          <li>清除浏览器站点数据或点击下方“清空本地数据”即可删除全部记录。</li>
        </ul>
      </section>

      <section class="about-card glass fade-up" style="animation-delay: 0.15s">
        <span class="card-icon">✨</span>
        <h2>AI 配置说明</h2>
        <div class="guide-block">
          <h3>Google Gemini</h3>
          <p>
            在 Google AI Studio 创建 API Key，然后在「创建测验 → AI 生成」中填写 Key
            并选择模型（默认 <code>gemini-2.0-flash</code>）。
          </p>
        </div>
        <div class="guide-block">
          <h3>本地 Ollama</h3>
          <p>
            本机安装并启动 Ollama，拉取模型（例如 <code>ollama pull qwen2.5:7b</code>）。
            如果网页通过 HTTPS 访问本地 HTTP 服务，需要允许跨域：设置环境变量
            <code>OLLAMA_ORIGINS=*</code> 后重启 Ollama。
          </p>
        </div>
        <p class="card-text">不配置 AI 也可以正常使用内置题库的全部功能。</p>
      </section>

      <section class="about-card glass fade-up" style="animation-delay: 0.2s">
        <span class="card-icon">📊</span>
        <h2>评分规则</h2>
        <ul>
          <li>单选题：选项完全一致得分。</li>
          <li>多选题：全部选对且没有多选才得分。</li>
          <li>判断题：对 / 错判断一致得分。</li>
          <li>填空题：忽略大小写、空格与常见标点，支持用 <code>|</code> 分隔多个等价答案。</li>
          <li>解答题：不计入自动评分，提交后展示你的回答与参考答案。</li>
        </ul>
      </section>

      <section class="about-card glass fade-up" style="animation-delay: 0.25s">
        <span class="card-icon">💾</span>
        <h2>本地数据</h2>
        <div class="data-stats">
          <div>
            <strong>{{ store.stats.quizzes }}</strong>
            <span>套测验</span>
          </div>
          <div>
            <strong>{{ store.stats.attempts }}</strong>
            <span>条成绩</span>
          </div>
          <div>
            <strong>{{ store.stats.averagePercentage }}%</strong>
            <span>平均得分</span>
          </div>
        </div>
        <p class="card-text">清空后将删除所有测验、成绩与答题进度，且无法恢复。</p>
        <button type="button" class="btn btn-danger btn-sm" @click="showResetDialog = true">
          清空本地数据
        </button>
      </section>
    </div>

    <div class="about-footer glass fade-up">
      <div>
        <strong>智能测验系统 · AI Quiz Studio</strong>
        <p>Vue 3 + TypeScript 构建，支持 GitHub Pages 与 Docker 部署。</p>
      </div>
      <div class="about-links">
        <a
          href="https://github.com/1404413577/quiz-system"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-ghost btn-sm"
        >
          项目仓库 ↗
        </a>
        <a
          href="https://1404413577.github.io/yijiao-personal-site/"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-ghost btn-sm"
        >
          个人主页 ↗
        </a>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showResetDialog" class="dialog-overlay" @click.self="showResetDialog = false">
        <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <h3 id="reset-title">清空全部本地数据？</h3>
          <p>将删除所有测验、成绩记录与答题进度，此操作无法撤销。</p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-ghost" @click="showResetDialog = false">取消</button>
            <button type="button" class="btn btn-danger" @click="resetData">确认清空</button>
          </div>
        </div>
      </div>
    </Teleport>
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

.about-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.about-card {
  padding: 24px;
  border-radius: 26px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.card-icon {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  font-size: 20px;
  background: linear-gradient(135deg, rgba(0, 184, 169, 0.14), rgba(91, 124, 250, 0.14));
}

.about-card h2 {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.about-card ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.about-card li {
  position: relative;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
}

.about-card li::before {
  content: '•';
  position: absolute;
  left: 2px;
  color: var(--accent);
  font-weight: 800;
}

.card-text {
  font-size: 13px;
  line-height: 1.75;
  color: var(--muted);
}

.tech-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.guide-block {
  width: 100%;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid var(--line);
}

.guide-block h3 {
  font-size: 13px;
  font-weight: 800;
  color: var(--ink);
  margin-bottom: 4px;
}

.guide-block p {
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--muted);
}

code {
  padding: 1px 5px;
  border-radius: 6px;
  background: rgba(12, 22, 51, 0.07);
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--ink-2);
}

.data-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
}

.data-stats div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid var(--line);
}

.data-stats strong {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.data-stats span {
  font-size: 11px;
  color: var(--muted);
  font-weight: 600;
}

.about-footer {
  margin-top: 20px;
  padding: 22px 24px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.about-footer strong {
  font-size: 14px;
  font-weight: 800;
}

.about-footer p {
  margin-top: 3px;
  font-size: 12px;
  color: var(--muted);
}

.about-links {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

@media (max-width: 860px) {
  .about-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .about-card {
    padding: 18px;
  }

  .about-footer {
    padding: 18px;
  }

  .about-links {
    width: 100%;
  }

  .about-links .btn {
    flex: 1;
  }
}
</style>
