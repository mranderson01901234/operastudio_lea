/**
 * Hybrid Router
 * Uses rule-based for simple tasks, TinyLlama for complex tasks
 */

import { Logger } from '../utils/logger'
import { ToolCall } from '../types'
import { RuleBasedRouter } from './rule-based-router'
import { LLMRouter } from './llm-router'

export class HybridRouter {
  private logger: Logger
  private ruleBasedRouter: RuleBasedRouter
  private llmRouter: LLMRouter | null

  constructor(llmRouter: LLMRouter | null) {
    this.logger = new Logger('HybridRouter')
    this.ruleBasedRouter = new RuleBasedRouter()
    this.llmRouter = llmRouter
  }

  async parseIntent(userMessage: string): Promise<ToolCall | null> {
    // Try rule-based first (for parameter extraction backup)
    const ruleBasedResult = this.ruleBasedRouter.parseIntent(userMessage)
    
    // PRODUCTION MODE: Enable rule-based fast path for instant responses
    const USE_RULE_BASED_FAST_PATH = true // 3ms vs 6000ms!
    
    if (USE_RULE_BASED_FAST_PATH && ruleBasedResult && ruleBasedResult.confidence > 0.85) {
      // High confidence rule match - use it (3ms response)
      this.logger.info(`✅ High confidence rule match (${ruleBasedResult.confidence}) - using rule-based router`)
      return ruleBasedResult
    }
    
    this.logger.info('🧪 TEST MODE: Rule-based fast path disabled - forcing TinyLlama for all queries')

    // If LLM is available and either:
    // - Rule-based had low confidence
    // - Rule-based found no match
    // Then use TinyLlama for better accuracy
    if (this.llmRouter && this.llmRouter.isReady()) {
      this.logger.info('🤖 Using TinyLlama for tool classification...')
      
      const llmResult = await this.llmRouter.parseIntent(userMessage)
      
      if (llmResult) {
        this.logger.info(`🎯 TinyLlama classified: ${llmResult.tool}`)
        
        // If TinyLlama returned empty params, try to fill them with rule-based extraction
        if (!llmResult.params || Object.keys(llmResult.params).length === 0) {
          this.logger.info('📋 TinyLlama params empty, extracting with rule-based...')
          
          // Use rule-based router's extraction methods
          if (ruleBasedResult && ruleBasedResult.tool === llmResult.tool) {
            // Rule-based found same tool - use its params!
            this.logger.info(`✅ Using rule-based params: ${JSON.stringify(ruleBasedResult.params)}`)
            return {
              tool: llmResult.tool,
              params: ruleBasedResult.params,
              confidence: 0.95 // High confidence: LLM + rule-based agree!
            }
          } else {
            // Different tools or rule-based didn't match
            // Use TinyLlama's tool but warn about missing params
            this.logger.warn(`⚠️  TinyLlama returned empty params for ${llmResult.tool}`)
            return llmResult
          }
        }
        
        return llmResult
      }
    }

    // Fallback to rule-based even with low confidence
    if (ruleBasedResult) {
      this.logger.info(`⚠️  Using rule-based with low confidence (${ruleBasedResult.confidence})`)
      return ruleBasedResult
    }

    // No tool routing found
    return null
  }

  getStatus(): {
    ruleBasedAvailable: boolean
    llmAvailable: boolean
    mode: 'rule-based' | 'hybrid' | 'llm-only'
  } {
    const llmReady = this.llmRouter?.isReady() || false

    return {
      ruleBasedAvailable: true,
      llmAvailable: llmReady,
      mode: llmReady ? 'hybrid' : 'rule-based'
    }
  }
}

