import { ollamaService } from './ollamaService'
import { geminiService } from './geminiService'
import type { Question, QuestionType, QuestionGenerationRequest, Option } from '@/types/quiz'

// AI服务类型
export type AIServiceType = 'ollama' | 'gemini'

export class QuestionService {
  private aiService: AIServiceType = 'gemini' // 默认使用Gemini

  // 设置AI服务
  setAIService(service: AIServiceType) {
    this.aiService = service
  }

  // 获取当前AI服务
  getCurrentAIService(): AIServiceType {
    return this.aiService
  }

  // 生成题目的提示词模板（改进版）
  private getPromptTemplate(request: QuestionGenerationRequest): string {
    const { topic, questionType, difficulty, count, language } = request
    
    const difficultyMap = {
      easy: '简单',
      medium: '中等',
      hard: '困难'
    }
    
    const typeMap = {
      single_choice: '单选题',
      multiple_choice: '多选题',
      true_false: '判断题',
      fill_blank: '填空题',
      essay: '解答题'
    }

    let prompt = `请严格按照要求生成${count}道关于"${topic}"的${typeMap[questionType]}，难度为${difficultyMap[difficulty]}。

⚠️ 重要：必须生成恰好${count}道题目，不能多也不能少！`
    
    if (language === 'zh') {
      prompt += `请用中文回答。`
    } else {
      prompt += `Please answer in English.`
    }

    switch (questionType) {
      case 'single_choice':
        // 根据AI服务类型调整提示词
        if (this.aiService === 'gemini') {
          prompt += `
格式要求：
每道题包含：
1. 题目内容
2. 4个选项（A、B、C、D）
3. 正确答案（只能有一个）
4. 解析

重要提醒：
- 单选题必须只有一个正确答案
- 其他三个选项必须是错误的
- 选项要有明显的区别
- 避免"以上都是"或"以上都不是"的选项

示例格式：
**题目1**
JavaScript中哪个关键字用于声明常量？
A. var
B. let
C. const
D. function
正确答案：C
解析：const关键字用于声明常量，一旦赋值后不能修改。

---`
        } else {
          // 针对小模型的强化提示词
          prompt += `
格式要求：
每道题包含：
1. 题目内容
2. 4个选项（A、B、C、D）
3. 正确答案（只能有一个）
4. 解析

⚠️ 严格要求（必须遵守）：
- 单选题只能有一个正确答案，其他三个必须是错误的
- 不要生成"以上都是"、"以上都不是"、"A和B都对"等选项
- 每个选项必须是具体的、不同的答案
- 正确答案必须是确定的、无争议的
- 错误选项要明显错误，不能模糊

错误示例（不要这样做）：
题目：JavaScript中的数据类型有哪些？
A. number ❌（这样会导致多个正确答案）
B. string ❌
C. boolean ❌
D. 以上都是 ❌

正确示例：
**题目1**
JavaScript中哪个关键字用于声明常量？
A. var（错误：var声明变量，不是常量）
B. let（错误：let声明变量，不是常量）
C. const（正确：const声明常量）
D. function（错误：function用于声明函数）
正确答案：C
解析：const关键字用于声明常量，一旦赋值后不能修改。

---`
        }
        break
        
      case 'multiple_choice':
        prompt += `
格式要求：
每道题包含：
1. 题目内容
2. 4-6个选项（A、B、C、D、E、F）
3. 正确答案（可能多个）
4. 解析

示例格式：
题目1：[题目内容]
A. [选项A]
B. [选项B]
C. [选项C]
D. [选项D]
正确答案：A,C
解析：[解析内容]

---`
        break
        
      case 'true_false':
        prompt += `
格式要求：
每道题包含：
1. 题目内容（陈述句）
2. 正确答案（对/错 或 True/False）
3. 解析

示例格式：
题目1：[题目内容]
正确答案：对
解析：[解析内容]

---`
        break
        
      case 'fill_blank':
        prompt += `
格式要求：
每道题包含：
1. 题目内容（用___表示空白处）
2. 正确答案
3. 解析

示例格式：
题目1：[题目内容，用___表示需要填空的地方]
正确答案：[答案]
解析：[解析内容]

---`
        break
        
      case 'essay':
        prompt += `
格式要求：
每道题包含：
1. 题目内容
2. 参考答案要点
3. 评分标准

示例格式：
题目1：[题目内容]
参考答案：[参考答案要点]
评分标准：[评分标准]

---`
        break
    }

    // 在提示词结尾再次强调数量要求
    prompt += `

🔢 最终提醒：请确保生成恰好${count}道题目！
- 如果题目数量不足${count}道，请继续生成直到达到${count}道
- 如果题目数量超过${count}道，请只保留前${count}道
- 每道题目之间用"---"分隔`

    return prompt
  }

  // 解析AI返回的题目文本（带数量验证）
  private parseQuestions(text: string, questionType: QuestionType, expectedCount?: number): Question[] {
    const questions: Question[] = []

    // 首先清理文本，移除介绍性内容
    const cleanedText = this.cleanGeneratedText(text)

    // 首先尝试用---分隔
    let questionBlocks = cleanedText.split('---').filter(block => block.trim())

    // 如果没有---分隔符，使用更智能的题目分割算法
    if (questionBlocks.length <= 1) {
      questionBlocks = this.smartSplitQuestions(cleanedText)
    }

    questionBlocks.forEach((block, index) => {
      try {
        const question = this.parseQuestionBlock(block.trim(), questionType, index)
        if (question) {
          questions.push(question)
        }
      } catch (error) {
        console.warn(`解析第${index + 1}道题失败:`, error)
      }
    })

    // 数量验证和处理
    if (expectedCount && questions.length !== expectedCount) {
      console.warn(`题目数量不符：期望${expectedCount}道，实际解析${questions.length}道`)

      if (questions.length > expectedCount) {
        // 如果题目过多，截取前N道
        console.log(`截取前${expectedCount}道题目`)
        return questions.slice(0, expectedCount)
      } else if (questions.length < expectedCount) {
        // 如果题目不足，在控制台警告（后续可以实现重新生成逻辑）
        console.warn(`题目数量不足，建议重新生成`)
      }
    }

    return questions
  }

  // 清理生成的文本，移除介绍性内容
  private cleanGeneratedText(text: string): string {
    const lines = text.split('\n')
    const cleanedLines: string[] = []
    let foundFirstQuestion = false

    for (const line of lines) {
      const trimmedLine = line.trim()

      // 跳过介绍性文本
      if (!foundFirstQuestion) {
        if (this.isQuestionStart(trimmedLine) || trimmedLine.match(/^\*\*题目\s*\d+\*\*/)) {
          foundFirstQuestion = true
          cleanedLines.push(line)
        }
        // 跳过介绍性文本行
        continue
      }

      // 找到第一个题目后，保留所有内容
      cleanedLines.push(line)
    }

    return cleanedLines.join('\n')
  }

  // 智能分割题目
  private smartSplitQuestions(text: string): string[] {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line)
    const questionBlocks: string[] = []
    let currentBlock: string[] = []
    let inQuestion = false

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // 检查是否是题目开始标记
      const isQuestionStart = this.isQuestionStart(line)

      if (isQuestionStart && inQuestion && currentBlock.length > 0) {
        // 如果已经在处理题目中，且遇到新题目开始，保存当前题目
        questionBlocks.push(currentBlock.join('\n'))
        currentBlock = [line]
      } else if (isQuestionStart) {
        // 第一个题目开始
        inQuestion = true
        currentBlock = [line]
      } else if (inQuestion) {
        // 在题目中，继续添加行
        currentBlock.push(line)

        // 检查是否是题目结束（遇到解析行后的空行或下一个题目）
        if (line.includes('解析：') || line.includes('解析:')) {
          // 解析行后，检查接下来几行是否有新题目
          let j = i + 1
          while (j < lines.length && !lines[j]) {
            j++ // 跳过空行
          }
          if (j < lines.length && this.isQuestionStart(lines[j])) {
            // 下一个非空行是新题目，当前题目结束
            questionBlocks.push(currentBlock.join('\n'))
            currentBlock = []
            inQuestion = false
          }
        }
      }
    }

    // 添加最后一个题目
    if (currentBlock.length > 0) {
      questionBlocks.push(currentBlock.join('\n'))
    }

    // 如果没有找到任何题目分割，返回整个文本
    return questionBlocks.length > 0 ? questionBlocks : [text.trim()]
  }

  // 检查是否是题目开始行
  private isQuestionStart(line: string): boolean {
    // 匹配各种题目开始模式
    const patterns = [
      /^\d+[.．]\s+.+/,           // 1. 题目内容
      /^题目\s*\d+[：:]\s*.+/,    // 题目1：题目内容
      /^\*\*题目\s*\d+\*\*/,      // **题目1**
      /^Question\s*\d+[：:]/i,    // Question 1:
      // 新增：匹配实际的题目内容行（在**题目N**之后的行）
      /^在.+中，.+\？$/,          // 在JavaScript中，...？
      /^以下.+\？$/,              // 以下...？
      /^下列.+\？$/,              // 下列...？
      /^什么.+\？$/,              // 什么...？
      /^哪.+\？$/                 // 哪...？
    ]

    return patterns.some(pattern => pattern.test(line))
  }

  private parseQuestionBlock(block: string, questionType: QuestionType, index: number): Question | null {
    const lines = block.split('\n').map(line => line.trim()).filter(line => line)

    if (lines.length === 0) return null

    const question: Question = {
      id: `q_${Date.now()}_${index}`,
      type: questionType,
      title: `题目 ${index + 1}`,
      content: '',
      points: 10,
      createdAt: new Date()
    }

    // 解析题目的各个部分
    const parsedParts = this.parseQuestionParts(lines)

    question.content = parsedParts.content || '题目内容解析失败'

    switch (questionType) {
      case 'single_choice':
      case 'multiple_choice':
        question.options = parsedParts.options
        question.correctAnswer = parsedParts.correctAnswer
        break

      case 'true_false':
        question.correctAnswer = parsedParts.correctAnswer || this.parseTrueFalseAnswer(lines)
        break

      case 'fill_blank':
      case 'essay':
        question.correctAnswer = parsedParts.correctAnswer || this.parseTextAnswer(lines)
        break
    }

    question.explanation = parsedParts.explanation

    return question
  }

  // 解析题目的各个部分（内容、选项、答案、解析）
  private parseQuestionParts(lines: string[]): {
    content: string
    options: Option[]
    correctAnswer: string | string[]
    explanation: string
  } {
    let content = ''
    const options: Option[] = []
    let correctAnswer: string | string[] = ''
    let explanation = ''

    let currentSection: 'content' | 'options' | 'answer' | 'explanation' = 'content'

    for (const line of lines) {
      // 检查是否是选项行
      if (/^[A-F][.．]\s/.test(line)) {
        currentSection = 'options'
        const optionMatch = line.match(/^([A-F])[.．]\s*(.+)/)
        if (optionMatch) {
          options.push({
            id: optionMatch[1],
            text: optionMatch[2].trim()
          })
        }
        continue
      }

      // 检查是否是答案行
      if (line.includes('正确答案') || line.includes('答案')) {
        currentSection = 'answer'
        const answerMatch = line.match(/(?:正确答案|答案)[：:]\s*(.+)/)
        if (answerMatch) {
          const answerText = answerMatch[1].trim()
          // 处理多选答案（用逗号分隔）
          if (answerText.includes(',') || answerText.includes('，')) {
            correctAnswer = answerText.split(/[,，]/).map(a => a.trim()).filter(a => a)
          } else {
            correctAnswer = answerText
          }
        }
        continue
      }

      // 检查是否是解析行
      if (line.includes('解析：') || line.includes('解析:')) {
        currentSection = 'explanation'
        const explanationMatch = line.match(/解析[：:]\s*(.+)/)
        if (explanationMatch) {
          explanation = explanationMatch[1].trim()
        }
        continue
      }

      // 根据当前部分处理行内容
      if (currentSection === 'content') {
        // 移除题目编号前缀
        let cleanLine = line
          .replace(/^\*\*题目\s*\d+\*\*\s*/, '')  // **题目1**
          .replace(/^题目\s*\d+[：:]\s*/, '')      // 题目1：
          .replace(/^\d+[.．]\s*/, '')             // 1.
          .replace(/^Question\s*\d+[：:]\s*/i, '') // Question 1:
          .trim()

        if (cleanLine) {
          if (content) content += ' '
          content += cleanLine
        }
      } else if (currentSection === 'explanation') {
        // 继续添加解析内容
        if (explanation) explanation += ' '
        explanation += line
      }
    }

    // 确保选择题只有4个选项
    if (options.length > 4) {
      options.splice(4) // 只保留前4个选项
    }

    return {
      content: content.trim(),
      options,
      correctAnswer,
      explanation: explanation.trim()
    }
  }

  private parseOptions(lines: string[]): Option[] {
    const options: Option[] = []
    const optionRegex = /^[A-F][.．]\s*(.+)/

    lines.forEach(line => {
      const match = line.match(optionRegex)
      if (match) {
        const optionLetter = line[0]
        options.push({
          id: optionLetter,
          text: match[1].trim()
        })
      }
    })

    return options
  }

  private parseCorrectAnswer(lines: string[], questionType: QuestionType): string | string[] {
    const answerLine = lines.find(line => 
      line.includes('正确答案') || line.includes('答案') || line.includes('Correct Answer')
    )
    
    if (!answerLine) return questionType === 'multiple_choice' ? [] : ''

    const answerMatch = answerLine.match(/[：:]\s*([A-F,，\s]+)/)
    if (!answerMatch) return questionType === 'multiple_choice' ? [] : ''

    const answerText = answerMatch[1].trim()
    
    if (questionType === 'multiple_choice') {
      return answerText.split(/[,，]/).map(a => a.trim()).filter(a => a)
    }
    
    return answerText
  }

  private parseTrueFalseAnswer(lines: string[]): string {
    const answerLine = lines.find(line => 
      line.includes('正确答案') || line.includes('答案') || line.includes('Correct Answer')
    )
    
    if (!answerLine) return ''

    const answerMatch = answerLine.match(/[：:]\s*(.+)/)
    return answerMatch ? answerMatch[1].trim() : ''
  }

  private parseTextAnswer(lines: string[]): string {
    const answerLine = lines.find(line => 
      line.includes('正确答案') || line.includes('答案') || line.includes('参考答案') || 
      line.includes('Correct Answer') || line.includes('Reference Answer')
    )
    
    if (!answerLine) return ''

    const answerMatch = answerLine.match(/[：:]\s*(.+)/)
    return answerMatch ? answerMatch[1].trim() : ''
  }

  private parseExplanation(lines: string[]): string {
    const explanationLine = lines.find(line => 
      line.includes('解析') || line.includes('说明') || line.includes('Explanation')
    )
    
    if (!explanationLine) return ''

    const explanationMatch = explanationLine.match(/[：:]\s*(.+)/)
    return explanationMatch ? explanationMatch[1].trim() : ''
  }

  // 生成题目
  async generateQuestions(request: QuestionGenerationRequest): Promise<Question[]> {
    try {
      const prompt = this.getPromptTemplate(request)
      let response: string

      if (this.aiService === 'gemini') {
        response = await geminiService.chat(prompt)
      } else {
        response = await ollamaService.chat(prompt)
      }

      return this.parseQuestions(response, request.questionType, request.count)
    } catch (error) {
      console.error('生成题目失败:', error)
      const serviceName = this.aiService === 'gemini' ? 'Gemini' : 'Ollama'
      throw new Error(`题目生成失败，请检查${serviceName}服务是否正常运行`)
    }
  }

  // 流式生成题目
  async generateQuestionsStream(
    request: QuestionGenerationRequest,
    onProgress: (text: string) => void
  ): Promise<Question[]> {
    try {
      const prompt = this.getPromptTemplate(request)
      let fullResponse = ''

      if (this.aiService === 'gemini') {
        await geminiService.streamChat(prompt, (chunk) => {
          fullResponse = chunk // Gemini返回的是累积文本
          onProgress(fullResponse)
        })
      } else {
        await ollamaService.streamChat(prompt, (chunk) => {
          fullResponse += chunk
          onProgress(fullResponse)
        })
      }

      return this.parseQuestions(fullResponse, request.questionType, request.count)
    } catch (error) {
      console.error('流式生成题目失败:', error)
      const serviceName = this.aiService === 'gemini' ? 'Gemini' : 'Ollama'
      throw new Error(`题目生成失败，请检查${serviceName}服务是否正常运行`)
    }
  }
}

export const questionService = new QuestionService()
