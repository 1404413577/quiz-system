<template>
  <div class="quiz-list">
    <div class="list-header">
      <h2>我的测验</h2>
      <router-link to="/generator" class="btn-primary">
        <i class="icon-plus"></i>
        创建新测验
      </router-link>
    </div>

    <div v-if="quizzes.length === 0" class="empty-state">
      <div class="empty-icon">📝</div>
      <h3>还没有测验</h3>
      <p>点击"创建新测验"开始生成你的第一个测验</p>
      <router-link to="/generator" class="btn-primary">开始创建</router-link>
    </div>

    <div v-else class="quiz-grid">
      <div
        v-for="quiz in quizzes"
        :key="quiz.id"
        class="quiz-card"
      >
        <div class="quiz-card-header">
          <h3>{{ quiz.title }}</h3>
          <div class="quiz-actions">
            <button @click="startQuiz(quiz)" class="btn-start">开始测验</button>
            <button @click="deleteQuiz(quiz.id)" class="btn-delete">删除</button>
          </div>
        </div>
        
        <div class="quiz-card-body">
          <p class="quiz-description">{{ quiz.description }}</p>
          
          <div class="quiz-stats">
            <div class="stat">
              <span class="stat-label">题目数量</span>
              <span class="stat-value">{{ quiz.questions.length }}</span>
            </div>
            <div class="stat">
              <span class="stat-label">总分</span>
              <span class="stat-value">{{ quiz.totalPoints }}</span>
            </div>
            <div class="stat">
              <span class="stat-label">创建时间</span>
              <span class="stat-value">{{ formatDate(quiz.createdAt) }}</span>
            </div>
          </div>

          <div class="question-types">
            <span
              v-for="type in getQuestionTypes(quiz)"
              :key="type"
              class="type-tag"
            >
              {{ getQuestionTypeLabel(type) }}
            </span>
          </div>
        </div>

        <!-- 历史成绩 -->
        <div v-if="getQuizResults(quiz.id).length > 0" class="quiz-results">
          <h4>历史成绩</h4>
          <div class="results-list">
            <div
              v-for="result in getQuizResults(quiz.id).slice(0, 3)"
              :key="result.id"
              class="result-item"
            >
              <span class="result-score">{{ result.percentage }}%</span>
              <span class="result-date">{{ formatDate(result.completedAt) }}</span>
            </div>
          </div>
          <button
            v-if="getQuizResults(quiz.id).length > 3"
            @click="viewAllResults(quiz.id)"
            class="btn-view-more"
          >
            查看全部 ({{ getQuizResults(quiz.id).length }})
          </button>
        </div>
      </div>
    </div>

    <!-- 删除确认对话框 -->
    <div v-if="showDeleteDialog" class="dialog-overlay" @click="cancelDelete">
      <div class="dialog" @click.stop>
        <h3>确认删除</h3>
        <p>确定要删除这个测验吗？此操作无法撤销。</p>
        <div class="dialog-actions">
          <button @click="cancelDelete" class="btn-cancel">取消</button>
          <button @click="confirmDelete" class="btn-danger">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuizStore } from '@/stores/counter'
import type { Quiz, QuestionType } from '@/types/quiz'

const router = useRouter()
const quizStore = useQuizStore()

// 响应式数据
const showDeleteDialog = ref(false)
const quizToDelete = ref<string | null>(null)

// 计算属性
const quizzes = computed(() => quizStore.quizzes)

// 开始测验
function startQuiz(quiz: Quiz) {
  quizStore.startQuiz(quiz)
  router.push('/quiz')
}

// 删除测验
function deleteQuiz(quizId: string) {
  quizToDelete.value = quizId
  showDeleteDialog.value = true
}

function confirmDelete() {
  if (quizToDelete.value) {
    quizStore.removeQuiz(quizToDelete.value)
  }
  cancelDelete()
}

function cancelDelete() {
  showDeleteDialog.value = false
  quizToDelete.value = null
}

// 获取测验结果
function getQuizResults(quizId: string) {
  return quizStore.quizResults.filter(result => result.quizId === quizId)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
}

// 查看所有结果
function viewAllResults(quizId: string) {
  router.push(`/results/${quizId}`)
}

// 获取测验中的题目类型
function getQuestionTypes(quiz: Quiz): QuestionType[] {
  const types = new Set<QuestionType>()
  quiz.questions.forEach(q => types.add(q.type))
  return Array.from(types)
}

// 获取题目类型标签
function getQuestionTypeLabel(type: QuestionType): string {
  const labels = {
    single_choice: '单选',
    multiple_choice: '多选',
    true_false: '判断',
    fill_blank: '填空',
    essay: '解答'
  }
  return labels[type] || type
}

// 格式化日期
function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 组件挂载时加载数据
onMounted(() => {
  quizStore.loadFromLocalStorage()
})
</script>

<style scoped>
.quiz-list {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.list-header h2 {
  color: #2c3e50;
  margin: 0;
}

.btn-primary {
  background-color: #3498db;
  color: white;
  padding: 12px 20px;
  border: none;
  border-radius: 6px;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  transition: background-color 0.3s;
}

.btn-primary:hover {
  background-color: #2980b9;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.empty-state h3 {
  color: #2c3e50;
  margin-bottom: 10px;
}

.empty-state p {
  color: #7f8c8d;
  margin-bottom: 30px;
}

.quiz-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.quiz-card {
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.quiz-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.quiz-card-header {
  background: #f8f9fa;
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
}

.quiz-card-header h3 {
  margin: 0 0 15px 0;
  color: #2c3e50;
  font-size: 18px;
}

.quiz-actions {
  display: flex;
  gap: 10px;
}

.btn-start {
  background-color: #27ae60;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.btn-start:hover {
  background-color: #229954;
}

.btn-delete {
  background-color: #e74c3c;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
}

.btn-delete:hover {
  background-color: #c0392b;
}

.quiz-card-body {
  padding: 20px;
}

.quiz-description {
  color: #7f8c8d;
  margin-bottom: 20px;
  line-height: 1.5;
}

.quiz-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 20px;
}

.stat {
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 12px;
  color: #7f8c8d;
  margin-bottom: 4px;
}

.stat-value {
  display: block;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
}

.question-types {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.type-tag {
  background: #3498db;
  color: white;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
}

.quiz-results {
  padding: 20px;
  border-top: 1px solid #e9ecef;
  background: #f8f9fa;
}

.quiz-results h4 {
  margin: 0 0 15px 0;
  color: #2c3e50;
  font-size: 14px;
}

.results-list {
  margin-bottom: 15px;
}

.result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #e9ecef;
}

.result-item:last-child {
  border-bottom: none;
}

.result-score {
  font-weight: 600;
  color: #27ae60;
}

.result-date {
  font-size: 12px;
  color: #7f8c8d;
}

.btn-view-more {
  background: none;
  border: 1px solid #3498db;
  color: #3498db;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.3s;
}

.btn-view-more:hover {
  background: #3498db;
  color: white;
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
  max-width: 400px;
  width: 90%;
}

.dialog h3 {
  margin: 0 0 15px 0;
  color: #2c3e50;
}

.dialog p {
  margin: 0 0 25px 0;
  color: #7f8c8d;
  line-height: 1.5;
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

.btn-danger {
  background: #e74c3c;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-danger:hover {
  background: #c0392b;
}

@media (max-width: 768px) {
  .list-header {
    flex-direction: column;
    gap: 20px;
    align-items: stretch;
  }
  
  .quiz-grid {
    grid-template-columns: 1fr;
  }
  
  .quiz-stats {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  
  .quiz-actions {
    flex-direction: column;
  }
}
</style>
