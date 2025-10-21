/**
 * Execute Command Tool
 * Executes a shell command
 */

import { exec } from 'child_process'
import { promisify } from 'util'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

const execAsync = promisify(exec)

export class ExecuteCommandTool extends BaseTool {
  name = 'execute_command'
  description = 'Execute a shell command'
  parameters = {
    command: {
      type: 'string' as const,
      description: 'The command to execute',
      required: true
    },
    workingDirectory: {
      type: 'string' as const,
      description: 'Working directory for the command',
      required: false
    },
    timeout: {
      type: 'number' as const,
      description: 'Command timeout in milliseconds (default: 30000)',
      required: false,
      default: 30000
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    let { 
      command, 
      workingDirectory,
      timeout = 30000
    } = params

    // Expand tilde in working directory
    if (workingDirectory && workingDirectory.startsWith('~')) {
      const os = require('os')
      workingDirectory = workingDirectory.replace('~', os.homedir())
    }

    // Validate command
    const validation = this.pathValidator.validateCommand(command)
    if (!validation.valid) {
      throw new Error(`Command blocked: ${validation.reason}`)
    }

    // Validate working directory if provided
    if (workingDirectory) {
      const pathValidation = this.pathValidator.validatePath(workingDirectory)
      if (!pathValidation.valid) {
        throw new Error(`Invalid working directory: ${pathValidation.reason}`)
      }
    }

    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: workingDirectory,
        timeout,
        maxBuffer: 1024 * 1024 // 1MB buffer
      })

      return {
        command,
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: 0,
        workingDirectory
      }
    } catch (error: any) {
      // Command failed or timed out
      return {
        command,
        stdout: error.stdout?.trim() || '',
        stderr: error.stderr?.trim() || error.message,
        exitCode: error.code || 1,
        workingDirectory,
        timedOut: error.killed
      }
    }
  }
}

