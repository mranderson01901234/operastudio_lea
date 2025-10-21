/**
 * LLM Router - CPU-OPTIMIZED & PRODUCTION-READY
 * 
 * Key Features:
 * - CPU-optimized settings (smaller context, batch size, threads)
 * - Proper memory management and resource disposal
 * - Type-safe implementation
 * - Race condition protection
 * - Timeout protection for inference
 * - Input validation and sanitization
 * - Performance metrics tracking
 * - Comprehensive error handling
 * 
 * Optimizations for CPU-only systems:
 * - Context size: 256 (vs 512)
 * - Batch size: 64 (vs 512)
 * - Max tokens: 64 (vs 100)
 * - Temperature: 0.0 (deterministic = faster)
 * - Thread count: CPU cores - 1
 * - Early stop strings to minimize generation
 */

import * as path from 'path'
import * as os from 'os'
import * as fs from 'fs'
import { Logger } from '../utils/logger'
import { ToolCall } from '../types'

// Type definitions for node-llama-cpp
interface LlamaModule {
  getLlama: () => Promise<Llama>
  LlamaChatSession: any
}

interface Llama {
  loadModel: (options: ModelOptions) => Promise<LlamaModel>
}

interface ModelOptions {
  modelPath: string
  gpuLayers?: number | 'auto'
}

interface LlamaModel {
  createContext: (options: ContextOptions) => Promise<LlamaContext>
  dispose?: () => Promise<void>
}

interface ContextOptions {
  contextSize: number
  batchSize: number
  threads?: number
}

interface LlamaContext {
  getSequence: () => any
  dispose?: () => Promise<void>
}

interface InferenceMetrics {
  totalInferences: number
  totalTime: number
  averageTime: number
  fastestTime: number
  slowestTime: number
}

interface PromptOptions {
  temperature: number
  maxTokens: number
  stopStrings: string[]
}

const INFERENCE_TIMEOUT_MS = 10000 // 10 seconds
const MAX_MESSAGE_LENGTH = 500 // characters
const CACHE_SIZE = 100 // number of prompts to cache

export class LLMRouter {
  private logger: Logger
  private modelPath: string
  private llama: LlamaModule | null = null
  private model: LlamaModel | null = null
  private context: LlamaContext | null = null
  private session: any = null
  private isLoaded: boolean = false
  private loadingPromise: Promise<boolean> | null = null
  
  // Performance metrics
  private metrics: InferenceMetrics = {
    totalInferences: 0,
    totalTime: 0,
    averageTime: 0,
    fastestTime: Infinity,
    slowestTime: 0
  }
  
  // Prompt cache for performance
  private promptCache = new Map<string, string>()

  constructor(modelPath: string) {
    this.logger = new Logger('LLMRouter')
    this.modelPath = modelPath
  }

  /**
   * Load the model with CPU optimizations
   * Handles concurrent load attempts and prevents race conditions
   */
  async load(): Promise<boolean> {
    // Return existing promise if load is in progress
    if (this.loadingPromise) {
      this.logger.info('Model loading already in progress, waiting...')
      return this.loadingPromise
    }
    
    if (this.isLoaded) {
      this.logger.info('Model already loaded')
      return true
    }
    
    this.loadingPromise = this._doLoad()
    
    try {
      const result = await this.loadingPromise
      return result
    } finally {
      this.loadingPromise = null
    }
  }

  /**
   * Internal load implementation
   */
  private async _doLoad(): Promise<boolean> {
    try {
      this.logger.info('📥 Loading TinyLlama model (CPU-optimized)...')
      this.logger.info(`📍 Model path: ${this.modelPath}`)

      // Validate model file exists
      if (!fs.existsSync(this.modelPath)) {
        throw new Error(`Model file not found: ${this.modelPath}`)
      }

      const modelSize = fs.statSync(this.modelPath).size
      const modelSizeMB = (modelSize / 1024 / 1024).toFixed(2)
      this.logger.info(`📊 Model size: ${modelSizeMB} MB`)
      
      // Detect quantization from filename
      const quantization = this.detectQuantization(this.modelPath)
      this.logger.info(`📊 Model quantization: ${quantization}`)

      // Get CPU info for optimization
      const cpuCores = os.cpus().length || 1
      const cpuModel = os.cpus()[0]?.model || 'Unknown'
      this.logger.info(`🖥️  CPU: ${cpuModel}`)
      this.logger.info(`🖥️  CPU cores available: ${cpuCores}`)

      // Dynamic import for ESM module
      this.logger.info('📦 Importing node-llama-cpp...')
      this.llama = await import('node-llama-cpp')
      this.logger.info('✅ node-llama-cpp imported successfully')

      // Load model with CPU optimizations
      this.logger.info('🔄 Creating Llama instance...')
      const llama = await this.llama.getLlama()
      this.logger.info('✅ Llama instance created')
      
      this.logger.info('🔄 Loading model (CPU-only mode)...')
      this.model = await llama.loadModel({
        modelPath: this.modelPath,
        gpuLayers: 0  // ✅ CPU-only, no GPU offload
      })
      this.logger.info('✅ Model loaded (CPU mode)')

      // Calculate optimal thread count
      const threads = Math.max(1, Math.min(cpuCores - 1, cpuCores))
      
      this.logger.info('🔄 Creating optimized context...')
      this.context = await this.model.createContext({
        // ✅ CPU OPTIMIZATIONS: Smaller sizes = faster inference
        contextSize: 256,  // Reduced from 512
        batchSize: 64,     // Reduced from 512
        threads: threads   // Use all but one CPU core
      })
      this.logger.info(`✅ Context created (size: 256, batch: 64, threads: ${threads})`)

      this.logger.info('🔄 Creating context sequence...')
      const sequence = this.context.getSequence()
      this.logger.info('✅ Sequence created')

      this.logger.info('🔄 Creating chat session...')
      this.session = new this.llama.LlamaChatSession({
        contextSequence: sequence
      })
      this.logger.info('✅ Chat session created')

      this.isLoaded = true
      this.logger.info('✅ TinyLlama loaded and ready (CPU-optimized)')
      this.logger.info('⚡ Expected inference time: 200-500ms (CPU-only)')
      this.logger.info('💡 Optimizations: Small context, zero temp, early stops')

      return true
    } catch (error) {
      this.logger.error('❌ Failed to load model:', error)
      if (error instanceof Error) {
        this.logger.error('Stack trace:', error.stack)
        this.logger.error('Error message:', error.message)
      }
      this.isLoaded = false
      return false
    }
  }

  /**
   * Parse user intent with timeout protection and metrics tracking
   */
  async parseIntent(userMessage: string): Promise<ToolCall | null> {
    // Validate input
    if (!userMessage || typeof userMessage !== 'string') {
      this.logger.error('Invalid user message: must be a non-empty string')
      return null
    }
    
    // Truncate overly long messages
    if (userMessage.length > MAX_MESSAGE_LENGTH) {
      this.logger.warn(`Message too long (${userMessage.length} > ${MAX_MESSAGE_LENGTH}), truncating...`)
      userMessage = userMessage.substring(0, MAX_MESSAGE_LENGTH)
    }

    if (!this.isLoaded || !this.session) {
      this.logger.error('Model not loaded - cannot parse intent')
      return null
    }

    try {
      const startTime = Date.now()
      
      const prompt = this.buildToolRoutingPrompt(userMessage)
      
      // ✅ CPU-OPTIMIZED inference with timeout protection
      this.logger.info('🤖 Running inference (CPU mode)...')
      
      const response = await Promise.race([
        this.session.prompt(prompt, {
          temperature: 0.0,      // ✅ Deterministic = faster
          maxTokens: 64,         // ✅ Short responses = faster
          stopStrings: ['}', '\n\n', '###', '<|']  // ✅ Early stop
        } as PromptOptions),
        this.createTimeout(INFERENCE_TIMEOUT_MS)
      ]) as string

      const inferenceTime = Date.now() - startTime
      
      // Update metrics
      this.updateMetrics(inferenceTime)
      
      this.logger.info(`⚡ Inference completed in ${inferenceTime}ms`)
      this.logger.info(`📊 Average: ${this.metrics.averageTime.toFixed(0)}ms | Fastest: ${this.metrics.fastestTime}ms | Slowest: ${this.metrics.slowestTime}ms`)
      
      // Performance feedback
      if (inferenceTime > 500) {
        this.logger.warn(`⚠️  Inference slower than expected (${inferenceTime}ms > 500ms)`)
        this.logger.warn('💡 Consider: 1) Smaller quantized model (Q4), 2) More RAM, 3) Close other apps')
      } else if (inferenceTime < 200) {
        this.logger.info(`🚀 Excellent CPU performance (${inferenceTime}ms)`)
      } else {
        this.logger.info(`✅ Good CPU performance (${inferenceTime}ms)`)
      }
      
      this.logger.info(`📝 Raw output: ${response.substring(0, 200)}`)

      // Parse tool call from LLM output
      const toolCall = this.parseToolCall(response)
      
      if (toolCall) {
        this.logger.info(`🎯 Detected tool: ${toolCall.tool}`)
        this.logger.info(`📋 Params: ${JSON.stringify(toolCall.params)}`)
      } else {
        this.logger.info('ℹ️  No tool routing needed')
      }

      return toolCall

    } catch (error) {
      if (error instanceof Error && error.message === 'Inference timeout') {
        this.logger.error(`❌ Inference timeout after ${INFERENCE_TIMEOUT_MS}ms`)
        this.logger.error('💡 The model may be too slow for this CPU. Consider using rule-based routing.')
      } else {
        this.logger.error('❌ Failed to parse intent:', error)
        if (error instanceof Error) {
          this.logger.error('Error details:', error.message)
        }
      }
      return null
    }
  }

  /**
   * Build optimized prompt for tool routing
   * Uses caching for repeated patterns
   */
  private buildToolRoutingPrompt(userMessage: string): string {
    const cacheKey = userMessage.toLowerCase().trim()
    
    if (this.promptCache.has(cacheKey)) {
      return this.promptCache.get(cacheKey)!
    }
    
    // ✅ CPU OPTIMIZATION: Ultra-concise prompt for faster inference
    const prompt = `You are a tool classifier. Output ONLY valid JSON.

Format: {"tool":"<name>","params":{<key>:<value>}}

Available Tools:
- list_directory: {path:string}
- read_file: {path:string}
- write_file: {path:string,content:string}
- get_system_info: {}
- search_files: {pattern:string,directory:string}
- grep_files: {pattern:string,path:string}
- execute_command: {command:string}
- copy_file: {source:string,destination:string}
- move_file: {source:string,destination:string}
- delete_file: {path:string}
- none: {}

Examples:
"list downloads"→{"tool":"list_directory","params":{"path":"~/Downloads"}}
"read test.txt"→{"tool":"read_file","params":{"path":"test.txt"}}
"system info"→{"tool":"get_system_info","params":{}}
"find config"→{"tool":"search_files","params":{"pattern":"config","directory":"."}}

Classify: "${userMessage}"
JSON:`
    
    // Cache management
    if (this.promptCache.size >= CACHE_SIZE) {
      const firstKey = this.promptCache.keys().next().value
      if (firstKey !== undefined) {
        this.promptCache.delete(firstKey)
      }
    }
    
    this.promptCache.set(cacheKey, prompt)
    return prompt
  }

  /**
   * Parse tool call from LLM output with robust JSON extraction
   */
  private parseToolCall(llmOutput: string): ToolCall | null {
    try {
      const cleaned = llmOutput.trim()
      
      // Extract complete JSON object (handle nested braces)
      const jsonStart = cleaned.indexOf('{')
      if (jsonStart === -1) {
        this.logger.debug('No JSON found in output:', llmOutput.substring(0, 200))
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
        this.logger.debug('Incomplete JSON in output:', llmOutput.substring(0, 200))
        return null
      }
      
      const jsonStr = cleaned.substring(jsonStart, jsonEnd)
      this.logger.info('📋 Extracted JSON:', jsonStr)
      
      const toolCall = JSON.parse(jsonStr)

      // Validate tool call structure
      if (!toolCall.tool || typeof toolCall.tool !== 'string') {
        this.logger.debug('Invalid or missing tool field')
        return null
      }

      // Check if tool routing is needed
      if (toolCall.tool === 'none') {
        this.logger.info('ℹ️  Tool is "none" - no routing needed')
        return null
      }

      // Ensure params exist
      if (!toolCall.params || typeof toolCall.params !== 'object') {
        this.logger.warn('⚠️  Tool call missing params, using empty object')
        toolCall.params = {}
      }

      return {
        tool: toolCall.tool,
        params: toolCall.params,
        confidence: 0.9
      }

    } catch (error) {
      this.logger.error('❌ Failed to parse tool call:', error)
      this.logger.debug('LLM raw output:', llmOutput.substring(0, 500))
      return null
    }
  }

  /**
   * Update performance metrics
   */
  private updateMetrics(inferenceTime: number): void {
    this.metrics.totalInferences++
    this.metrics.totalTime += inferenceTime
    this.metrics.averageTime = this.metrics.totalTime / this.metrics.totalInferences
    this.metrics.fastestTime = Math.min(this.metrics.fastestTime, inferenceTime)
    this.metrics.slowestTime = Math.max(this.metrics.slowestTime, inferenceTime)
  }

  /**
   * Create timeout promise
   */
  private createTimeout(ms: number): Promise<never> {
    return new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Inference timeout')), ms)
    )
  }

  /**
   * Detect model quantization from filename
   */
  private detectQuantization(modelPath: string): string {
    const filename = path.basename(modelPath).toUpperCase()
    if (filename.includes('Q2')) return 'Q2 (2-bit)'
    if (filename.includes('Q3')) return 'Q3 (3-bit)'
    if (filename.includes('Q4')) return 'Q4 (4-bit)'
    if (filename.includes('Q5')) return 'Q5 (5-bit)'
    if (filename.includes('Q6')) return 'Q6 (6-bit)'
    if (filename.includes('Q8')) return 'Q8 (8-bit)'
    return 'Unknown (possibly F16/F32)'
  }

  /**
   * Check if model is ready for inference
   */
  isReady(): boolean {
    return this.isLoaded && this.session !== null
  }

  /**
   * Properly unload model and free resources
   */
  async unload(): Promise<void> {
    this.logger.info('🛑 Unloading model...')
    
    try {
      // Properly dispose of resources
      if (this.context && typeof this.context.dispose === 'function') {
        this.logger.info('Disposing context...')
        await this.context.dispose()
      }
      
      if (this.model && typeof this.model.dispose === 'function') {
        this.logger.info('Disposing model...')
        await this.model.dispose()
      }
      
      // Clear references
      this.session = null
      this.context = null
      this.model = null
      this.llama = null
      this.isLoaded = false
      
      // Clear cache
      this.promptCache.clear()

      this.logger.info('✅ Model unloaded and resources freed')
    } catch (error) {
      this.logger.error('⚠️  Error during unload:', error)
      throw error
    }
  }

  /**
   * Get router status and metrics
   */
  getStatus(): {
    loaded: boolean
    modelPath: string
    ready: boolean
    metrics: InferenceMetrics
  } {
    return {
      loaded: this.isLoaded,
      modelPath: this.modelPath,
      ready: this.isReady(),
      metrics: { ...this.metrics }
    }
  }

  /**
   * Get performance metrics
   */
  getMetrics(): InferenceMetrics {
    return { ...this.metrics }
  }

  /**
   * Reset performance metrics
   */
  resetMetrics(): void {
    this.metrics = {
      totalInferences: 0,
      totalTime: 0,
      averageTime: 0,
      fastestTime: Infinity,
      slowestTime: 0
    }
    this.logger.info('📊 Metrics reset')
  }
}

