/**
 * Read File Tool
 * Reads contents of a file
 */

import * as fs from 'fs-extra'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

export class ReadFileTool extends BaseTool {
  name = 'read_file'
  description = 'Read the contents of a file'
  parameters = {
    path: {
      type: 'string' as const,
      description: 'Path to the file to read',
      required: true
    },
    encoding: {
      type: 'string' as const,
      description: 'File encoding (default: utf-8)',
      required: false,
      default: 'utf-8',
      enum: ['utf-8', 'ascii', 'base64']
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    let { path: filePath, encoding = 'utf-8' } = params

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

    // Check if file exists
    if (!(await fs.pathExists(filePath))) {
      throw new Error(`File not found: ${filePath}`)
    }

    // Check if it's a file (not directory)
    const stat = await fs.stat(filePath)
    if (!stat.isFile()) {
      throw new Error(`Path is not a file: ${filePath}`)
    }

    // Read file
    const content = await fs.readFile(filePath, encoding)

    return {
      path: filePath,
      content,
      size: stat.size,
      encoding
    }
  }
}

