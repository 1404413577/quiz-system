<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { useQuizStore } from '@/stores/quiz'

const store = useQuizStore()

onMounted(() => {
  store.load()
})
</script>

<template>
  <div class="app-shell">
    <div class="aurora-bg" aria-hidden="true">
      <span class="blob blob-1"></span>
      <span class="blob blob-2"></span>
      <span class="blob blob-3"></span>
      <span class="blob blob-4"></span>
    </div>

    <header class="site-header">
      <div class="container header-inner">
        <RouterLink to="/" class="brand" aria-label="智能测验系统首页">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M9 10h14M9 16h9M9 22h11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
              <circle cx="23" cy="22" r="4.2" fill="#c8f56a" />
              <path d="m21 22 1.5 1.5 2.8-3" stroke="#06101f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <span class="brand-text">
            <strong>智能测验系统</strong>
            <span>AI Quiz Studio</span>
          </span>
        </RouterLink>

        <nav class="nav" aria-label="主导航">
          <RouterLink to="/" class="nav-link" exact-active-class="is-active">首页</RouterLink>
          <RouterLink to="/quizzes" class="nav-link" active-class="is-active">我的测验</RouterLink>
          <RouterLink to="/generator" class="nav-link" active-class="is-active">创建测验</RouterLink>
          <RouterLink to="/about" class="nav-link" active-class="is-active">关于</RouterLink>
        </nav>

        <div class="header-actions">
          <span class="pill header-pill">
            <span class="status-dot"></span>
            本地保存
          </span>
        </div>
      </div>
    </header>

    <main class="site-main">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-brand">
          <span class="brand-mark small" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M9 10h14M9 16h9M9 22h11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
              <circle cx="23" cy="22" r="4.2" fill="#c8f56a" />
              <path d="m21 22 1.5 1.5 2.8-3" stroke="#06101f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <div>
            <strong>智能测验系统</strong>
            <p>内置题库 · AI 出题 · 自动评分 · 本地保存</p>
          </div>
        </div>
        <div class="footer-links">
          <RouterLink to="/generator">创建测验</RouterLink>
          <RouterLink to="/quizzes">我的测验</RouterLink>
          <RouterLink to="/about">关于与隐私</RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>
