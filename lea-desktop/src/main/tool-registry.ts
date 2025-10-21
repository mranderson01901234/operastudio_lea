/**
 * Tool Registry
 * Manages all available tools
 */

import { BaseTool } from './tools/base-tool'
import { ReadFileTool } from './tools/read-file'
import { WriteFileTool } from './tools/write-file'
import { ListDirectoryTool } from './tools/list-directory'
import { ExecuteCommandTool } from './tools/execute-command'
import { GetSystemInfoTool } from './tools/get-system-info'
import { SearchFilesTool } from './tools/search-files'
import { GrepFilesTool } from './tools/grep-files'
import { CopyFileTool } from './tools/copy-file'
import { MoveFileTool } from './tools/move-file'
import { DeleteFileTool } from './tools/delete-file'
import { PathValidator } from './services/path-validator'
import { ToolExecutionResult, ToolParams } from './types'
import { Logger } from './utils/logger'

export class ToolRegistry {
  private tools: Map<string, BaseTool>
  private logger: Logger

  constructor(pathValidator: PathValidator) {
    this.logger = new Logger('ToolRegistry')
    this.tools = new Map()

    // Register MVP tools
    this.registerTool(new ReadFileTool(pathValidator))
    this.registerTool(new WriteFileTool(pathValidator))
    this.registerTool(new ListDirectoryTool(pathValidator))
    this.registerTool(new ExecuteCommandTool(pathValidator))
    this.registerTool(new GetSystemInfoTool())

    // Register Phase 1 tools (Essential File Operations)
    this.registerTool(new SearchFilesTool(pathValidator))
    this.registerTool(new GrepFilesTool(pathValidator))
    this.registerTool(new CopyFileTool(pathValidator))
    this.registerTool(new MoveFileTool(pathValidator))
    this.registerTool(new DeleteFileTool(pathValidator))

    this.logger.info(`✅ Registered ${this.tools.size} tools`)
  }

  private registerTool(tool: BaseTool): void {
    this.tools.set(tool.name, tool)
    this.logger.debug(`Registered tool: ${tool.name}`)
  }

  hasTool(toolName: string): boolean {
    return this.tools.has(toolName)
  }

  getTool(toolName: string): BaseTool | undefined {
    return this.tools.get(toolName)
  }

  getAllTools(): BaseTool[] {
    return Array.from(this.tools.values())
  }

  getToolDefinitions(): Array<{name: string; description: string; parameters: any}> {
    return this.getAllTools().map(tool => tool.getDefinition())
  }

  async executeTool(toolName: string, params: ToolParams): Promise<ToolExecutionResult> {
    const tool = this.getTool(toolName)

    if (!tool) {
      this.logger.error(`Tool not found: ${toolName}`)
      return {
        success: false,
        error: `Tool not found: ${toolName}`
      }
    }

    try {
      const result = await tool.execute(params)
      return result
    } catch (error: any) {
      this.logger.error(`Tool execution error:`, error)
      return {
        success: false,
        error: error.message || 'Tool execution failed'
      }
    }
  }
}

