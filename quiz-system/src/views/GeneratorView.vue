<template>
  <div class="generator-view">
    <QuizGenerator />
  </div>
</template>

<script setup lang="ts">
import QuizGenerator from '@/components/QuizGenerator.vue'
</script>

<style scoped>
.generator-view {
  min-height: 100vh;
  background: #f8f9fa;
}
</style>
