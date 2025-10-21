/**
 * Core type definitions for LEA Desktop
 */

export interface ToolParams {
  [key: string]: any
}

export interface ParameterDefinition {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object'
  description: string
  required?: boolean
  enum?: string[]
  default?: any
}

export interface ToolDefinition {
  name: string
  description: string
  parameters: Record<string, ParameterDefinition>
}

export interface ToolExecutionResult {
  success: boolean
  data?: any
  error?: string
  executionTime?: number
}

export interface ToolCall {
  tool: string
  params: Record<string, any>
  confidence: number
}

export interface WebSocketMessage {
  type: 'tool_execution' | 'tool_request' | 'ping' | 'pong'
  requestId?: string
  tool?: string
  params?: Record<string, any>
  message?: string
  conversationId?: string
}

export interface WebSocketResponse {
  requestId?: string
  success: boolean
  data?: any
  error?: string
  executionTime?: number
}

export interface ConnectionInfo {
  wsPort: number
  httpPort: number
  tokenPath: string
  created: string
}

export interface PathValidationResult {
  valid: boolean
  reason?: string
}

export interface CommandValidationResult {
  valid: boolean
  reason?: string
}

