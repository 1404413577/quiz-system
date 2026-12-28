<script setup lang="ts">
import { ref } from 'vue'
import { fileParserService } from '@/services/fileParserService'
import type { UploadedFile } from '@/types/quiz'

const props = defineProps<{ modelValue: UploadedFile | null }>()
const emit = defineEmits<{ 'update:modelValue': [value: UploadedFile | null] }>()

const inputRef = ref<HTMLInputElement | null>(null)
const dragging = ref(false)
const parsing = ref(false)
const error = ref('')

async function handleFile(file: File) {
  error.value = ''
  if (!fileParserService.isSupportedFile(file)) {
    error.value = `不支持的文件类型，请上传 ${fileParserService.getSupportedExtensions().join(' / ')} 文件`
    return
  }
  if (!fileParserService.validateFileSize(file)) {
    error.value = '文件过大，请上传 10MB 以内的文件'
    return
  }

  parsing.value = true
  try {
    const parsed = await fileParserService.parseFile(file)
    emit('update:modelValue', {
      fileName: parsed.fileName,
      content: parsed.content,
      wordCount: parsed.wordCount,
      fileSize: parsed.fileSize,
    })
  } catch (err) {
    error.value = err instanceof Error ? err.message : '文件解析失败'
  } finally {
    parsing.value = false
  }
}

function openPicker() {
  inputRef.value?.click()
}

function onInputChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void handleFile(file)
  input.value = ''
}

function onDrop(event: DragEvent) {
  dragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) void handleFile(file)
}

function removeFile() {
  error.value = ''
  emit('update:modelValue', null)
}

function updateContent(event: Event) {
  if (!props.modelValue) return
  emit('update:modelValue', {
    ...props.modelValue,
    content: (event.target as HTMLTextAreaElement).value,
  })
}
</script>

<template>
  <div class="uploader">
    <input
      ref="inputRef"
      class="sr-only"
      type="file"
      accept=".txt,.md,.docx"
      @change="onInputChange"
    />

    <div
      v-if="!modelValue"
      class="drop-zone"
      :class="{ dragging, parsing }"
      role="button"
      tabindex="0"
      @click="openPicker"
      @keydown.enter.prevent="openPicker"
      @keydown.space.prevent="openPicker"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <span class="drop-icon" aria-hidden="true">
        <span v-if="parsing" class="spinner spinner-dark"></span>
        <span v-else>⇪</span>
      </span>
      <strong>{{ parsing ? '正在解析文件…' : '点击选择或拖拽文件到这里' }}</strong>
      <p>支持 .txt / .md / .docx，单个文件不超过 10MB</p>
    </div>

    <div v-else class="file-card">
      <div class="file-head">
        <div class="file-info">
          <span class="file-icon" aria-hidden="true">DOC</span>
          <div>
            <strong>{{ modelValue.fileName }}</strong>
            <p>
              {{ fileParserService.formatFileSize(modelValue.fileSize) }} ·
              {{ modelValue.wordCount }} 字
            </p>
          </div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="removeFile">移除</button>
      </div>
      <div class="field">
        <label class="form-label" for="file-content">解析内容（可编辑）</label>
        <textarea
          id="file-content"
          class="textarea file-textarea"
          :value="modelValue.content"
          placeholder="文件解析后的文本内容"
          @input="updateContent"
        ></textarea>
        <p class="form-hint">AI 将基于以上内容出题，你可以先删改不需要的部分。</p>
      </div>
    </div>

    <p v-if="error" class="upload-error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.uploader {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.drop-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 30px 20px;
  border-radius: 20px;
  border: 1.5px dashed rgba(12, 22, 51, 0.2);
  background: rgba(255, 255, 255, 0.55);
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.drop-zone:hover,
.drop-zone.dragging {
  border-color: var(--accent);
  background: rgba(0, 184, 169, 0.07);
}

.drop-zone.dragging {
  transform: scale(1.01);
}

.drop-zone.parsing {
  pointer-events: none;
  opacity: 0.8;
}

.drop-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  font-size: 22px;
  color: var(--accent-strong);
  background: var(--accent-soft);
  margin-bottom: 4px;
}

.drop-zone strong {
  font-size: 14px;
  font-weight: 800;
}

.drop-zone p {
  font-size: 12px;
  color: var(--muted);
}

.file-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid var(--line);
}

.file-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.file-info {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.file-icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #3555c9;
  background: var(--blue-soft);
  flex-shrink: 0;
}

.file-info strong {
  display: block;
  font-size: 13.5px;
  font-weight: 800;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-info p {
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
}

.file-textarea {
  min-height: 150px;
  font-size: 13px;
}

.upload-error {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--danger);
}
</style>
