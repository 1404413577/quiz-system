<template>
  <div class="result-view">
    <QuizResult />
  </div>
</template>

<script setup lang="ts">
import QuizResult from '@/components/QuizResult.vue'
</script>

<style scoped>
.result-view {
  min-height: 100vh;
  background: #f8f9fa;
}
</style>
