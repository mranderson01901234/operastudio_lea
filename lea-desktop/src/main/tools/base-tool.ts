/**
 * Base Tool Class
 * All tools inherit from this class
 */

import { ToolParams, ParameterDefinition, ToolDefinition, ToolExecutionResult } from '../types'
import { Logger } from '../utils/logger'

export abstract class BaseTool {
  abstract name: string
  abstract description: string
  abstract parameters: Record<string, ParameterDefinition>
  
  protected logger: Logger

  constructor() {
    this.logger = new Logger('BaseTool')
  }
  
  protected initLogger(): void {
    this.logger = new Logger(`Tool-${this.name}`)
  }

  getDefinition(): ToolDefinition {
    return {
      name: this.name,
      description: this.description,
      parameters: this.parameters
    }
  }

  validateParams(params: ToolParams): void {
    for (const [key, schema] of Object.entries(this.parameters)) {
      // Check required parameters
      if (schema.required && !(key in params)) {
        throw new Error(`Missing required parameter: ${key}`)
      }

      // Validate parameter types if present
      if (key in params) {
        const value = params[key]
        const actualType = Array.isArray(value) ? 'array' : typeof value
        
        if (schema.type !== actualType && value !== null && value !== undefined) {
          throw new Error(
            `Parameter "${key}" must be of type ${schema.type}, got ${actualType}`
          )
        }

        // Check enum values
        if (schema.enum && !schema.enum.includes(value)) {
          throw new Error(
            `Parameter "${key}" must be one of: ${schema.enum.join(', ')}`
          )
        }
      }
    }
  }

  async execute(params: ToolParams): Promise<ToolExecutionResult> {
    const startTime = Date.now()
    
    // Ensure logger is initialized with correct name
    if (!this.logger || this.logger.constructor.name === 'Logger') {
      this.initLogger()
    }
    
    try {
      this.logger.info(`⚙️  Executing ${this.name}...`)
      this.logger.debug('Parameters:', params)
      
      // Validate parameters
      this.validateParams(params)
      
      // Execute tool-specific logic
      const result = await this.executeTool(params)
      
      const executionTime = Date.now() - startTime
      
      this.logger.info(`✅ ${this.name} completed in ${executionTime}ms`)
      
      return {
        success: true,
        data: result,
        executionTime
      }
    } catch (error: any) {
      const executionTime = Date.now() - startTime
      
      this.logger.error(`❌ ${this.name} failed:`, error.message)
      
      return {
        success: false,
        error: error.message || 'Tool execution failed',
        executionTime
      }
    }
  }

  /**
   * Tool-specific implementation
   * Override this in subclasses
   */
  abstract executeTool(params: ToolParams): Promise<any>
}

