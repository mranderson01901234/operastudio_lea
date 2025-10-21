/**
 * Write File Tool
 * Writes content to a file
 */

import * as fs from 'fs-extra'
import * as path from 'path'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

export class WriteFileTool extends BaseTool {
  name = 'write_file'
  description = 'Write content to a file'
  parameters = {
    path: {
      type: 'string' as const,
      description: 'Path to the file to write',
      required: true
    },
    content: {
      type: 'string' as const,
      description: 'Content to write to the file',
      required: true
    },
    encoding: {
      type: 'string' as const,
      description: 'File encoding (default: utf-8)',
      required: false,
      default: 'utf-8',
      enum: ['utf-8', 'ascii']
    },
    createDirectories: {
      type: 'boolean' as const,
      description: 'Create parent directories if they don\'t exist',
      required: false,
      default: true
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    let { 
      path: filePath, 
      content, 
      encoding = 'utf-8',
      createDirectories = true
    } = params

    // Expand tilde to home directory
    if (filePath.startsWith('~')) {
      const os = require('os')
      filePath = filePath.replace('~', os.homedir())
    }

    // Validate path
    const validation = this.pathValidator.validatePath(filePath)
    if (!validation.valid) {
      throw new Error(`Access denied: ${validation.reason}`)
    }

    // Create parent directories if needed
    if (createDirectories) {
      await fs.ensureDir(path.dirname(filePath))
    }

    // Write file
    await fs.writeFile(filePath, content, encoding)

    // Get file stats
    const stat = await fs.stat(filePath)

    return {
      path: filePath,
      bytesWritten: stat.size,
      created: !await fs.pathExists(filePath)
    }
  }
}

