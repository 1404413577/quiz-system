<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuizStore } from '@/stores/counter'
import { ollamaService } from '@/services/ollamaService'
import type { Quiz } from '@/types/quiz'

const router = useRouter()
const quizStore = useQuizStore()

const isConnected = ref(false)
const recentQuizzes = ref<Quiz[]>([])

async function checkOllamaConnection() {
  isConnected.value = await ollamaService.checkConnection()
}

function loadRecentQuizzes() {
  quizStore.loadFromLocalStorage()
  recentQuizzes.value = quizStore.quizzes.slice(0, 3)
}

onMounted(() => {
  checkOllamaConnection()
  loadRecentQuizzes()
})
</script>

<template>
  <div class="home-view">
    <!-- 英雄区域 -->
    <section class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">智能测验系统</h1>
        <p class="hero-subtitle">
          基于AI的在线测验平台，使用Ollama大模型智能生成各种类型的测验题目
        </p>
        <div class="hero-actions">
          <router-link to="/generator" class="btn-primary btn-large">
            🚀 开始创建测验
          </router-link>
          <router-link to="/quizzes" class="btn-secondary btn-large">
            📚 查看我的测验
          </router-link>
        </div>
      </div>
    </section>

    <!-- 功能特性 -->
    <section class="features-section">
      <div class="container">
        <h2 class="section-title">核心功能</h2>
        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon">🤖</div>
            <h3>AI智能生成</h3>
            <p>基于Ollama大模型，智能生成高质量的测验题目，支持多种难度和题型</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">📝</div>
            <h3>多种题型</h3>
            <p>支持单选题、多选题、判断题、填空题和解答题等多种题型</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">⚡</div>
            <h3>实时答题</h3>
            <p>流畅的答题体验，实时保存答案，支持题目导航和进度跟踪</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">📊</div>
            <h3>详细分析</h3>
            <p>完整的答题报告，包含得分分析、错题解析和学习建议</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">💾</div>
            <h3>本地存储</h3>
            <p>所有数据本地存储，保护隐私，支持离线使用</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">📱</div>
            <h3>响应式设计</h3>
            <p>完美适配各种设备，手机、平板、电脑都能流畅使用</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 系统状态 -->
    <section class="status-section">
      <div class="container">
        <h2 class="section-title">系统状态</h2>
        <div class="status-grid">
          <div class="status-card">
            <div class="status-header">
              <h3>Ollama连接状态</h3>
              <div class="status-indicator" :class="{ connected: isConnected, disconnected: !isConnected }">
                <span class="indicator-dot"></span>
                {{ isConnected ? '已连接' : '未连接' }}
              </div>
            </div>
            <p v-if="isConnected" class="status-message success">
              ✅ Ollama服务运行正常，可以开始生成题目
            </p>
            <p v-else class="status-message error">
              ❌ 无法连接到Ollama服务，请确保Ollama正在运行
            </p>
            <div class="status-actions">
              <button @click="checkOllamaConnection" class="btn-refresh">
                🔄 重新检测
              </button>
            </div>
          </div>

          <div class="status-card">
            <div class="status-header">
              <h3>测验统计</h3>
            </div>
            <div class="stats-grid">
              <div class="stat-item">
                <span class="stat-value">{{ quizStore.quizzes.length }}</span>
                <span class="stat-label">总测验数</span>
              </div>
              <div class="stat-item">
                <span class="stat-value">{{ quizStore.quizResults.length }}</span>
                <span class="stat-label">完成次数</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 最近的测验 -->
    <section v-if="recentQuizzes.length > 0" class="recent-section">
      <div class="container">
        <h2 class="section-title">最近的测验</h2>
        <div class="recent-grid">
          <div
            v-for="quiz in recentQuizzes"
            :key="quiz.id"
            class="recent-card"
            @click="router.push('/quizzes')"
          >
            <h3>{{ quiz.title }}</h3>
            <p>{{ quiz.description }}</p>
            <div class="recent-meta">
              <span>{{ quiz.questions.length }} 道题</span>
              <span>{{ quiz.totalPoints }} 分</span>
            </div>
          </div>
        </div>
        <div class="recent-actions">
          <router-link to="/quizzes" class="btn-outline">查看全部测验</router-link>
        </div>
      </div>
    </section>

    <!-- 快速开始 -->
    <section class="quick-start-section">
      <div class="container">
        <h2 class="section-title">快速开始</h2>
        <div class="steps-grid">
          <div class="step-card">
            <div class="step-number">1</div>
            <h3>启动Ollama</h3>
            <p>确保本地Ollama服务正在运行</p>
          </div>

          <div class="step-card">
            <div class="step-number">2</div>
            <h3>创建测验</h3>
            <p>输入主题，选择题型和难度</p>
          </div>

          <div class="step-card">
            <div class="step-number">3</div>
            <h3>开始答题</h3>
            <p>AI生成题目后即可开始测验</p>
          </div>

          <div class="step-card">
            <div class="step-number">4</div>
            <h3>查看结果</h3>
            <p>获得详细的答题分析和建议</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
<style scoped>
.home-view {
  min-height: 100vh;
}

.hero-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 80px 20px;
  text-align: center;
}

.hero-content {
  max-width: 800px;
  margin: 0 auto;
}

.hero-title {
  font-size: 48px;
  font-weight: 700;
  margin: 0 0 20px 0;
  line-height: 1.2;
}

.hero-subtitle {
  font-size: 20px;
  margin: 0 0 40px 0;
  opacity: 0.9;
  line-height: 1.5;
}

.hero-actions {
  display: flex;
  gap: 20px;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-primary,
.btn-secondary,
.btn-outline,
.btn-refresh {
  padding: 12px 24px;
  border-radius: 8px;
  text-decoration: none;
  font-size: 16px;
  font-weight: 600;
  transition: all 0.3s;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn-large {
  padding: 16px 32px;
  font-size: 18px;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover {
  background: #2980b9;
  transform: translateY(-2px);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
}

.btn-outline {
  background: transparent;
  color: #3498db;
  border: 2px solid #3498db;
}

.btn-outline:hover {
  background: #3498db;
  color: white;
}

.btn-refresh {
  background: #f39c12;
  color: white;
  font-size: 14px;
  padding: 8px 16px;
}

.btn-refresh:hover {
  background: #e67e22;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.section-title {
  text-align: center;
  font-size: 36px;
  font-weight: 700;
  margin: 0 0 50px 0;
  color: #2c3e50;
}

.features-section {
  padding: 80px 20px;
  background: white;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 30px;
}

.feature-card {
  text-align: center;
  padding: 40px 20px;
  border-radius: 12px;
  background: #f8f9fa;
  transition: transform 0.3s, box-shadow 0.3s;
}

.feature-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.feature-icon {
  font-size: 48px;
  margin-bottom: 20px;
}

.feature-card h3 {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 15px 0;
  color: #2c3e50;
}

.feature-card p {
  font-size: 16px;
  line-height: 1.6;
  color: #7f8c8d;
  margin: 0;
}

.status-section {
  padding: 80px 20px;
  background: #f8f9fa;
}

.status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 30px;
}

.status-card {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.status-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.status-header h3 {
  margin: 0;
  color: #2c3e50;
  font-size: 20px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 20px;
}

.status-indicator.connected {
  background: #d4edda;
  color: #155724;
}

.status-indicator.disconnected {
  background: #f8d7da;
  color: #721c24;
}

.indicator-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.connected .indicator-dot {
  background: #28a745;
}

.disconnected .indicator-dot {
  background: #dc3545;
}

.status-message {
  margin: 15px 0;
  padding: 12px;
  border-radius: 6px;
  font-size: 14px;
}

.status-message.success {
  background: #d4edda;
  color: #155724;
}

.status-message.error {
  background: #f8d7da;
  color: #721c24;
}

.status-actions {
  margin-top: 20px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.stat-item {
  text-align: center;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
}

.stat-value {
  display: block;
  font-size: 32px;
  font-weight: 700;
  color: #3498db;
  line-height: 1;
}

.stat-label {
  display: block;
  font-size: 14px;
  color: #7f8c8d;
  margin-top: 8px;
}

.recent-section {
  padding: 80px 20px;
  background: white;
}

.recent-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
}

.recent-card {
  padding: 25px;
  border: 1px solid #e9ecef;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.recent-card:hover {
  border-color: #3498db;
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

.recent-card h3 {
  margin: 0 0 10px 0;
  color: #2c3e50;
  font-size: 18px;
}

.recent-card p {
  margin: 0 0 15px 0;
  color: #7f8c8d;
  font-size: 14px;
  line-height: 1.5;
}

.recent-meta {
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: #95a5a6;
}

.recent-actions {
  text-align: center;
}

.quick-start-section {
  padding: 80px 20px;
  background: #f8f9fa;
}

.steps-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 30px;
}

.step-card {
  text-align: center;
  padding: 30px 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  position: relative;
}

.step-number {
  width: 50px;
  height: 50px;
  background: #3498db;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  margin: 0 auto 20px auto;
}

.step-card h3 {
  margin: 0 0 15px 0;
  color: #2c3e50;
  font-size: 20px;
}

.step-card p {
  margin: 0;
  color: #7f8c8d;
  line-height: 1.5;
}

@media (max-width: 768px) {
  .hero-title {
    font-size: 36px;
  }

  .hero-subtitle {
    font-size: 18px;
  }

  .hero-actions {
    flex-direction: column;
    align-items: center;
  }

  .section-title {
    font-size: 28px;
  }

  .features-grid,
  .status-grid,
  .recent-grid,
  .steps-grid {
    grid-template-columns: 1fr;
  }

  .status-header {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .hero-title {
    font-size: 28px;
  }

  .hero-subtitle {
    font-size: 16px;
  }

  .section-title {
    font-size: 24px;
  }

  .feature-card,
  .status-card,
  .step-card {
    padding: 20px 15px;
  }
}
</style>
