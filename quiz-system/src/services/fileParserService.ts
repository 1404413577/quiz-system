import mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'

// 设置 PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

export interface ParsedFileContent {
  fileName: string
  fileSize: number
  fileType: string
  content: string
  wordCount: number
  summary: string
}

export class FileParserService {
  // 支持的文件类型
  private supportedTypes = [
    'text/plain',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/pdf',
    'text/markdown'
  ]

  // 检查文件类型是否支持
  isSupportedFile(file: File): boolean {
    return this.supportedTypes.includes(file.type) || 
           this.getSupportedExtensions().some(ext => file.name.toLowerCase().endsWith(ext))
  }

  // 获取支持的文件扩展名
  getSupportedExtensions(): string[] {
    return ['.txt', '.docx', '.pdf', '.md']
  }

  // 解析文件内容
  async parseFile(file: File): Promise<ParsedFileContent> {
    if (!this.isSupportedFile(file)) {
      throw new Error(`不支持的文件类型: ${file.type}`)
    }

    let content = ''
    const fileType = this.getFileType(file)

    try {
      switch (fileType) {
        case 'txt':
        case 'md':
          content = await this.parseTextFile(file)
          break
        case 'docx':
          content = await this.parseDocxFile(file)
          break
        case 'pdf':
          content = await this.parsePdfFile(file)
          break
        default:
          throw new Error(`不支持的文件类型: ${fileType}`)
      }

      // 清理和格式化内容
      content = this.cleanContent(content)

      return {
        fileName: file.name,
        fileSize: file.size,
        fileType: fileType,
        content: content,
        wordCount: this.countWords(content),
        summary: this.generateSummary(content)
      }
    } catch (error) {
      console.error('文件解析失败:', error)
      throw new Error(`文件解析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  // 获取文件类型
  private getFileType(file: File): string {
    const extension = file.name.toLowerCase().split('.').pop()
    return extension || 'unknown'
  }

  // 解析文本文件
  private async parseTextFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        resolve(e.target?.result as string || '')
      }
      reader.onerror = () => reject(new Error('文本文件读取失败'))
      reader.readAsText(file, 'UTF-8')
    })
  }

  // 解析 DOCX 文件
  private async parseDocxFile(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer })
    return result.value
  }

  // 解析 PDF 文件
  private async parsePdfFile(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    
    let fullText = ''
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const textContent = await page.getTextContent()
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ')
      fullText += pageText + '\n'
    }
    
    return fullText
  }

  // 清理文本内容
  private cleanContent(content: string): string {
    return content
      .replace(/\r\n/g, '\n')  // 统一换行符
      .replace(/\n{3,}/g, '\n\n')  // 合并多余的空行
      .replace(/\s+/g, ' ')  // 合并多余的空格
      .trim()
  }

  // 统计字数
  private countWords(content: string): number {
    // 中文字符 + 英文单词
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length
    const englishWords = (content.match(/[a-zA-Z]+/g) || []).length
    return chineseChars + englishWords
  }

  // 生成内容摘要
  private generateSummary(content: string): string {
    const maxLength = 200
    if (content.length <= maxLength) {
      return content
    }
    
    // 尝试在句号处截断
    const truncated = content.substring(0, maxLength)
    const lastPeriod = Math.max(
      truncated.lastIndexOf('。'),
      truncated.lastIndexOf('.'),
      truncated.lastIndexOf('！'),
      truncated.lastIndexOf('？')
    )
    
    if (lastPeriod > maxLength * 0.7) {
      return truncated.substring(0, lastPeriod + 1) + '...'
    }
    
    return truncated + '...'
  }

  // 验证文件大小
  validateFileSize(file: File, maxSizeMB: number = 10): boolean {
    const maxSizeBytes = maxSizeMB * 1024 * 1024
    return file.size <= maxSizeBytes
  }

  // 获取文件大小的友好显示
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B'
    
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}

// 创建默认实例
export const fileParserService = new FileParserService()
