<template>
  <div class="file-uploader">
    <div class="upload-header">
      <h4>📁 文件导入</h4>
      <p>上传文档文件，基于内容生成测验题目</p>
    </div>

    <!-- 文件上传区域 -->
    <div 
      class="upload-area"
      :class="{ 
        'drag-over': isDragOver,
        'has-file': uploadedFile,
        'uploading': isUploading
      }"
      @drop="handleDrop"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @click="triggerFileInput"
    >
      <input
        ref="fileInput"
        type="file"
        :accept="acceptedTypes"
        @change="handleFileSelect"
        style="display: none"
      />

      <div v-if="!uploadedFile && !isUploading" class="upload-prompt">
        <div class="upload-icon">📄</div>
        <div class="upload-text">
          <p><strong>点击选择文件</strong> 或 <strong>拖拽文件到此处</strong></p>
          <p class="upload-hint">支持格式：{{ supportedFormats }}</p>
          <p class="upload-hint">最大文件大小：10MB</p>
        </div>
      </div>

      <div v-if="isUploading" class="uploading-state">
        <div class="upload-progress">
          <div class="progress-circle">
            <svg viewBox="0 0 36 36" class="circular-chart">
              <path class="circle-bg"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path class="circle"
                :stroke-dasharray="`${uploadProgress}, 100`"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div class="progress-text">{{ Math.round(uploadProgress) }}%</div>
          </div>
        </div>
        <div class="upload-status">
          <p class="status-text">{{ uploadStatusText }}</p>
          <div class="status-details">
            <span>{{ uploadStage }}</span>
          </div>
        </div>
      </div>

      <div v-if="uploadedFile && !isUploading" class="file-info">
        <div class="file-details">
          <div class="file-icon">📄</div>
          <div class="file-meta">
            <h5>{{ uploadedFile.fileName }}</h5>
            <p>{{ formatFileSize(uploadedFile.fileSize) }} • {{ uploadedFile.wordCount }} 字</p>
            <p class="file-type">{{ getFileTypeLabel(uploadedFile.fileType) }}</p>
          </div>
          <button @click="removeFile" class="remove-btn" title="移除文件">
            ✕
          </button>
        </div>
      </div>
    </div>

    <!-- 文件内容预览 -->
    <div v-if="uploadedFile && showPreview" class="content-preview">
      <div class="preview-header">
        <h5>📖 内容预览</h5>
        <button @click="togglePreview" class="toggle-btn">
          {{ showPreview ? '收起' : '展开' }}
        </button>
      </div>
      <div class="preview-content">
        <div class="content-summary">
          <strong>内容摘要：</strong>
          <p>{{ uploadedFile.summary }}</p>
        </div>
        <div class="content-full">
          <strong>完整内容：</strong>
          <textarea 
            v-model="editableContent"
            class="content-textarea"
            placeholder="文件内容将显示在这里..."
            @input="updateContent"
          ></textarea>
        </div>
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="errorMessage" class="error-message">
      ⚠️ {{ errorMessage }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { fileParserService, type ParsedFileContent } from '@/services/fileParserService'

// Props
interface Props {
  modelValue?: ParsedFileContent | null
}

// Emits
interface Emits {
  (e: 'update:modelValue', value: ParsedFileContent | null): void
  (e: 'file-uploaded', file: ParsedFileContent): void
  (e: 'file-removed'): void
  (e: 'content-updated', content: string): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 响应式数据
const fileInput = ref<HTMLInputElement>()
const isDragOver = ref(false)
const isUploading = ref(false)
const uploadedFile = ref<ParsedFileContent | null>(props.modelValue || null)
const showPreview = ref(false)
const errorMessage = ref('')
const editableContent = ref('')
const uploadProgress = ref(0)
const uploadStatusText = ref('')
const uploadStage = ref('')

// 计算属性
const acceptedTypes = computed(() => {
  return fileParserService.getSupportedExtensions().join(',')
})

const supportedFormats = computed(() => {
  return fileParserService.getSupportedExtensions().join(', ')
})

// 方法
function triggerFileInput() {
  if (!isUploading.value) {
    fileInput.value?.click()
  }
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
  isDragOver.value = true
}

function handleDragLeave() {
  isDragOver.value = false
}

function handleDrop(e: DragEvent) {
  e.preventDefault()
  isDragOver.value = false
  
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    handleFile(files[0])
  }
}

function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files && files.length > 0) {
    handleFile(files[0])
  }
}

async function handleFile(file: File) {
  errorMessage.value = ''

  // 验证文件是否存在
  if (!file) {
    errorMessage.value = '请选择一个文件'
    return
  }

  // 验证文件类型
  if (!fileParserService.isSupportedFile(file)) {
    errorMessage.value = `不支持的文件类型：${file.type || '未知'}。支持的格式：${supportedFormats.value}`
    return
  }

  // 验证文件大小
  if (!fileParserService.validateFileSize(file)) {
    errorMessage.value = `文件大小超过10MB限制（当前：${formatFileSize(file.size)}）`
    return
  }

  // 验证文件内容不为空
  if (file.size === 0) {
    errorMessage.value = '文件内容为空，请选择有内容的文件'
    return
  }

  isUploading.value = true
  uploadProgress.value = 0
  uploadStatusText.value = '正在解析文件...'
  uploadStage.value = '准备中'

  try {
    // 模拟进度更新
    uploadStage.value = '读取文件'
    uploadProgress.value = 20
    await new Promise(resolve => setTimeout(resolve, 200))

    uploadStage.value = '解析内容'
    uploadProgress.value = 50

    const parsedContent = await fileParserService.parseFile(file)

    uploadProgress.value = 80
    uploadStage.value = '验证内容'
    await new Promise(resolve => setTimeout(resolve, 100))

    // 验证解析后的内容
    if (!parsedContent.content || parsedContent.content.trim().length === 0) {
      throw new Error('文件内容为空或无法解析')
    }

    // 验证内容长度
    if (parsedContent.content.length < 10) {
      throw new Error('文件内容过短，无法生成有效的题目')
    }

    uploadProgress.value = 100
    uploadStage.value = '完成'
    uploadStatusText.value = '文件解析成功！'

    // 短暂显示完成状态
    await new Promise(resolve => setTimeout(resolve, 300))

    uploadedFile.value = parsedContent
    editableContent.value = parsedContent.content
    showPreview.value = true

    emit('update:modelValue', parsedContent)
    emit('file-uploaded', parsedContent)

    // 显示成功消息
    console.log(`文件解析成功：${parsedContent.fileName}（${parsedContent.wordCount} 字）`)
  } catch (error) {
    console.error('文件处理失败:', error)

    let message = '文件解析失败'
    if (error instanceof Error) {
      message = error.message
    } else if (typeof error === 'string') {
      message = error
    }

    errorMessage.value = message

    // 清理状态
    uploadedFile.value = null
    editableContent.value = ''
    showPreview.value = false
  } finally {
    isUploading.value = false
    uploadProgress.value = 0
    uploadStatusText.value = ''
    uploadStage.value = ''
  }
}

function removeFile() {
  uploadedFile.value = null
  editableContent.value = ''
  showPreview.value = false
  errorMessage.value = ''
  
  if (fileInput.value) {
    fileInput.value.value = ''
  }
  
  emit('update:modelValue', null)
  emit('file-removed')
}

function togglePreview() {
  showPreview.value = !showPreview.value
}

function updateContent() {
  if (uploadedFile.value) {
    uploadedFile.value.content = editableContent.value
    uploadedFile.value.wordCount = countWords(editableContent.value)
    emit('content-updated', editableContent.value)
  }
}

// 本地字数统计方法
function countWords(content: string): number {
  const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length
  const englishWords = (content.match(/[a-zA-Z]+/g) || []).length
  return chineseChars + englishWords
}

function formatFileSize(bytes: number): string {
  return fileParserService.formatFileSize(bytes)
}

function getFileTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    'txt': '文本文件',
    'md': 'Markdown文件',
    'docx': 'Word文档',
    'pdf': 'PDF文档'
  }
  return labels[type] || type.toUpperCase()
}
</script>

<style scoped>
.file-uploader {
  margin-bottom: 20px;
}

.upload-header {
  margin-bottom: 15px;
}

.upload-header h4 {
  margin: 0 0 5px 0;
  color: #2c3e50;
  font-size: 18px;
}

.upload-header p {
  margin: 0;
  color: #7f8c8d;
  font-size: 14px;
}

.upload-area {
  border: 2px dashed #bdc3c7;
  border-radius: 10px;
  padding: 30px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  background: #f8f9fa;
}

.upload-area:hover {
  border-color: #3498db;
  background: #ecf0f1;
}

.upload-area.drag-over {
  border-color: #3498db;
  background: #e3f2fd;
}

.upload-area.has-file {
  border-color: #27ae60;
  background: #e8f5e8;
}

.upload-area.uploading {
  border-color: #f39c12;
  background: #fef9e7;
  cursor: not-allowed;
}

.upload-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
}

.upload-icon {
  font-size: 48px;
  opacity: 0.6;
}

.upload-text p {
  margin: 5px 0;
}

.upload-hint {
  font-size: 12px;
  color: #95a5a6;
}

.uploading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 20px;
}

.upload-progress {
  position: relative;
}

.progress-circle {
  position: relative;
  width: 80px;
  height: 80px;
}

.circular-chart {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.circle-bg {
  fill: none;
  stroke: #e9ecef;
  stroke-width: 3;
}

.circle {
  fill: none;
  stroke: #28a745;
  stroke-width: 3;
  stroke-linecap: round;
  transition: stroke-dasharray 0.3s ease;
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 14px;
  font-weight: 600;
  color: #495057;
}

.upload-status {
  text-align: center;
}

.status-text {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #495057;
}

.status-details {
  font-size: 14px;
  color: #6c757d;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.file-info {
  text-align: left;
}

.file-details {
  display: flex;
  align-items: center;
  gap: 15px;
}

.file-icon {
  font-size: 32px;
}

.file-meta h5 {
  margin: 0 0 5px 0;
  color: #2c3e50;
}

.file-meta p {
  margin: 2px 0;
  font-size: 14px;
  color: #7f8c8d;
}

.file-type {
  color: #27ae60;
  font-weight: 600;
}

.remove-btn {
  margin-left: auto;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  cursor: pointer;
  font-size: 16px;
  transition: background 0.3s;
}

.remove-btn:hover {
  background: #c0392b;
}

.content-preview {
  margin-top: 20px;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  overflow: hidden;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  background: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
}

.preview-header h5 {
  margin: 0;
  color: #2c3e50;
}

.toggle-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 5px 10px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.preview-content {
  padding: 15px;
}

.content-summary {
  margin-bottom: 20px;
}

.content-summary p {
  margin: 5px 0;
  padding: 10px;
  background: #f8f9fa;
  border-radius: 4px;
  font-style: italic;
}

.content-textarea {
  width: 100%;
  min-height: 200px;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: monospace;
  font-size: 14px;
  resize: vertical;
}

.error-message {
  margin-top: 10px;
  padding: 10px;
  background: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
  border-radius: 4px;
  font-size: 14px;
}
</style>
