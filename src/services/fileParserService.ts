import { appConfig } from '@/config/env'

export interface ParsedFileContent {
  fileName: string
  fileSize: number
  fileType: string
  content: string
  wordCount: number
  summary: string
}

export class FileParserService {
  private supportedTypes = [
    'text/plain',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/markdown',
  ]

  isSupportedFile(file: File): boolean {
    return (
      this.supportedTypes.includes(file.type) ||
      this.getSupportedExtensions().some((ext) => file.name.toLowerCase().endsWith(ext))
    )
  }

  getSupportedExtensions(): string[] {
    return appConfig.fileUpload.supportedFileTypes
  }

  async parseFile(file: File): Promise<ParsedFileContent> {
    if (!this.isSupportedFile(file)) {
      throw new Error(`不支持的文件类型，请上传 ${this.getSupportedExtensions().join(' / ')} 文件`)
    }

    const fileType = this.getFileType(file)
    let content = ''

    try {
      switch (fileType) {
        case 'txt':
        case 'md':
          content = await this.parseTextFile(file)
          break
        case 'docx':
          content = await this.parseDocxFile(file)
          break
        default:
          throw new Error(`不支持的文件类型: ${fileType}`)
      }

      content = this.cleanContent(content)
      if (!content) {
        throw new Error('文件内容为空，无法解析')
      }

      return {
        fileName: file.name,
        fileSize: file.size,
        fileType,
        content,
        wordCount: this.countWords(content),
        summary: this.generateSummary(content),
      }
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`文件解析失败：${error.message}`)
      }
      throw new Error('文件解析失败：未知错误')
    }
  }

  private getFileType(file: File): string {
    return file.name.toLowerCase().split('.').pop() || 'unknown'
  }

  private async parseTextFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve((e.target?.result as string) || '')
      reader.onerror = () => reject(new Error('文本文件读取失败'))
      reader.readAsText(file, 'UTF-8')
    })
  }

  private async parseDocxFile(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer()
    const mammoth = (await import('mammoth')).default
    const result = await mammoth.extractRawText({ arrayBuffer })
    return result.value
  }

  private cleanContent(content: string): string {
    return content
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }

  private countWords(content: string): number {
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length
    const englishWords = (content.match(/[a-zA-Z]+/g) || []).length
    return chineseChars + englishWords
  }

  private generateSummary(content: string): string {
    const maxLength = 200
    if (content.length <= maxLength) return content
    const truncated = content.substring(0, maxLength)
    const lastPeriod = Math.max(
      truncated.lastIndexOf('。'),
      truncated.lastIndexOf('.'),
      truncated.lastIndexOf('！'),
      truncated.lastIndexOf('？'),
    )
    if (lastPeriod > maxLength * 0.7) {
      return truncated.substring(0, lastPeriod + 1) + '...'
    }
    return truncated + '...'
  }

  validateFileSize(file: File, maxSizeMB?: number): boolean {
    const maxSize = maxSizeMB || appConfig.fileUpload.maxFileSize
    return file.size <= maxSize * 1024 * 1024
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}

export const fileParserService = new FileParserService()
