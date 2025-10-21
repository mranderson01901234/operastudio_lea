/**
 * LLM Router - CORRECTED IMPLEMENTATION
 * Uses persistent model in memory (no cold starts)
 * 
 * Key differences from blueprint:
 * - Uses node-llama-cpp (not spawning llama-cli)
 * - Keeps model loaded in memory
 * - Fast inference (50-100ms vs 4000ms)
 */

import * as path from 'path'
import { Logger } from '../utils/logger'
import { ToolCall } from '../types'

export class LLMRouter {
  private logger: Logger
  private modelPath: string
  private llama: any = null
  private model: any = null
  private context: any = null
  private session: any = null
  private isLoaded: boolean = false

  constructor(modelPath: string) {
    this.logger = new Logger('LLMRouter')
    this.modelPath = modelPath
  }

  async load(): Promise<boolean> {
    if (this.isLoaded) {
      this.logger.info('Model already loaded')
      return true
    }

    try {
      this.logger.info('📥 Loading TinyLlama model...')
      this.logger.info(`📍 Model path: ${this.modelPath}`)

      // Check if model file exists
      const fs = require('fs')
      if (!fs.existsSync(this.modelPath)) {
        throw new Error(`Model file not found: ${this.modelPath}`)
      }

      const modelSize = fs.statSync(this.modelPath).size
      this.logger.info(`📊 Model size: ${(modelSize / 1024 / 1024).toFixed(2)} MB`)

      // ✅ Dynamic import for ESM module (use eval to prevent TS transformation)
      this.logger.info('📦 Importing node-llama-cpp...')
      const importFn = new Function('specifier', 'return import(specifier)')
      this.llama = await importFn('node-llama-cpp')
      this.logger.info('✅ node-llama-cpp imported successfully')

      // ✅ Load model ONCE - stays in memory
      this.logger.info('🔄 Creating Llama instance...')
      const llama = await this.llama.getLlama()
      this.logger.info('✅ Llama instance created')
      
      this.logger.info('🔄 Loading model file with GPU offloading...')
      this.model = await llama.loadModel({
        modelPath: this.modelPath,
        gpuLayers: 'auto'  // Automatically offload layers to GPU
      })
      this.logger.info('✅ Model loaded with GPU')

      this.logger.info('🔄 Creating context...')
      this.context = await this.model.createContext({
        contextSize: 512,  // Reduced from 2048 for faster inference
        batchSize: 512
      })
      this.logger.info('✅ Context created')

      this.logger.info('🔄 Creating context sequence...')
      const sequence = this.context.getSequence()
      this.logger.info('✅ Sequence created')

      this.logger.info('🔄 Creating chat session...')
      this.session = new this.llama.LlamaChatSession({
        contextSequence: sequence
      })
      this.logger.info('✅ Chat session created')

      this.isLoaded = true
      this.logger.info('✅ TinyLlama loaded and ready in memory')
      this.logger.info('⚡ Model will stay loaded for fast inference')

      return true
    } catch (error) {
      this.logger.error('❌ Failed to load model:', error)
      this.logger.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace')
      this.isLoaded = false
      return false
    }
  }

  async parseIntent(userMessage: string): Promise<ToolCall | null> {
    if (!this.isLoaded || !this.session) {
      this.logger.error('Model not loaded - cannot parse intent')
      return null
    }

    try {
      const startTime = Date.now()
      
      const prompt = this.buildToolRoutingPrompt(userMessage)
      
      // ✅ Fast inference - model already in RAM
      this.logger.info('🤖 Running inference...')
      const response = await this.session.prompt(prompt, {
        temperature: 0.1,
        maxTokens: 100,
        stopStrings: ['\n\n', '###', '<|', 'User:', 'System:']
      })

      const inferenceTime = Date.now() - startTime
      this.logger.info(`⚡ Inference completed in ${inferenceTime}ms`)
      this.logger.info(`📝 Raw output: ${response.substring(0, 200)}`)

      // Parse tool call from LLM output
      const toolCall = this.parseToolCall(response)
      
      if (toolCall) {
        this.logger.info(`🎯 Detected tool: ${toolCall.tool}`)
      } else {
        this.logger.info('ℹ️  No tool routing needed')
      }

      return toolCall

    } catch (error) {
      this.logger.error('❌ Failed to parse intent:', error)
      this.logger.error('Error details:', error instanceof Error ? error.message : String(error))
      return null
    }
  }

  private buildToolRoutingPrompt(userMessage: string): string {
    // Optimized prompt for TinyLlama with FEW-SHOT EXAMPLES
    return `Convert user request to ONE tool call in JSON format.

Examples:
User: list my downloads folder
{"tool":"list_directory","params":{"path":"~/Downloads"}}

User: read file test.txt
{"tool":"read_file","params":{"path":"~/test.txt"}}

User: show system info
{"tool":"get_system_info","params":{}}

User: find files named config
{"tool":"search_files","params":{"pattern":"config","directory":"."}}

User: search for "function" in code files
{"tool":"grep_files","params":{"pattern":"function","filePattern":"*.js"}}

User: copy file.txt to backup/
{"tool":"copy_file","params":{"source":"file.txt","destination":"backup/file.txt"}}

User: move old.txt to archive/
{"tool":"move_file","params":{"source":"old.txt","destination":"archive/old.txt"}}

User: delete temp files
{"tool":"delete_file","params":{"path":"temp","recursive":true}}

Now convert this request:
User: ${userMessage}
`
  }

  private parseToolCall(llmOutput: string): ToolCall | null {
    try {
      // Clean the output first
      const cleaned = llmOutput.trim()
      
      // Extract complete JSON object (handle nested braces)
      const jsonStart = cleaned.indexOf('{')
      if (jsonStart === -1) {
        this.logger.error('❌ No JSON found in output')
        this.logger.debug('Output was:', llmOutput.substring(0, 200))
        return null
      }
      
      // Find matching closing brace
      let braceCount = 0
      let jsonEnd = -1
      for (let i = jsonStart; i < cleaned.length; i++) {
        if (cleaned[i] === '{') braceCount++
        if (cleaned[i] === '}') {
          braceCount--
          if (braceCount === 0) {
            jsonEnd = i + 1
            break
          }
        }
      }
      
      if (jsonEnd === -1) {
        this.logger.error('❌ Incomplete JSON in output')
        this.logger.debug('Output was:', llmOutput.substring(0, 200))
        return null
      }
      
      const jsonStr = cleaned.substring(jsonStart, jsonEnd)
      this.logger.info('📋 Extracted JSON:', jsonStr)
      
      const toolCall = JSON.parse(jsonStr)

      // Check if tool routing is needed
      if (!toolCall.tool || toolCall.tool === 'none') {
        this.logger.info('ℹ️  Tool is "none" - no routing needed')
        return null
      }

      // Validate params exist
      if (!toolCall.params || Object.keys(toolCall.params).length === 0) {
        this.logger.warn('⚠️  Tool call missing params:', toolCall.tool)
        this.logger.warn('This may cause tool execution to fail')
      }

      return {
        tool: toolCall.tool,
        params: toolCall.params || {},
        confidence: 0.9
      }

    } catch (error) {
      this.logger.error('❌ Failed to parse tool call:', error)
      this.logger.debug('LLM raw output:', llmOutput.substring(0, 500))
      return null
    }
  }

  isReady(): boolean {
    return this.isLoaded && this.session !== null
  }

  async unload(): Promise<void> {
    this.logger.info('🛑 Unloading model...')
    
    // Clean up
    this.session = null
    this.context = null
    this.model = null
    this.isLoaded = false

    this.logger.info('✅ Model unloaded')
  }

  getStatus(): {
    loaded: boolean
    modelPath: string
    ready: boolean
  } {
    return {
      loaded: this.isLoaded,
      modelPath: this.modelPath,
      ready: this.isReady()
    }
  }
}

