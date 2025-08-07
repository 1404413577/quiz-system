<template>
  <div class="quizzes-view">
    <QuizList />
  </div>
</template>

<script setup lang="ts">
import QuizList from '@/components/QuizList.vue'
</script>

<style scoped>
.quizzes-view {
  min-height: 100vh;
  background: #f8f9fa;
}
</style>
