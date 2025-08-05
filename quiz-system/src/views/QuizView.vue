<template>
  <div class="quiz-view">
    <QuizTaking />
  </div>
</template>

<script setup lang="ts">
import QuizTaking from '@/components/QuizTaking.vue'
</script>

<style scoped>
.quiz-view {
  min-height: 100vh;
  background: #f8f9fa;
}
</style>
