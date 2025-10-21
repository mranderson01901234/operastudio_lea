/**
 * List Directory Tool
 * Lists contents of a directory
 */

import * as fs from 'fs-extra'
import * as path from 'path'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

export class ListDirectoryTool extends BaseTool {
  name = 'list_directory'
  description = 'List contents of a directory'
  parameters = {
    path: {
      type: 'string' as const,
      description: 'Path to the directory to list',
      required: true
    },
    recursive: {
      type: 'boolean' as const,
      description: 'List recursively (subdirectories)',
      required: false,
      default: false
    },
    includeHidden: {
      type: 'boolean' as const,
      description: 'Include hidden files (starting with .)',
      required: false,
      default: false
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    let { 
      path: dirPath, 
      recursive = false,
      includeHidden = false
    } = params

    this.logger.info('📍 Original path:', dirPath)

    // Expand tilde to home directory
    if (dirPath.startsWith('~')) {
      const os = require('os')
      dirPath = dirPath.replace('~', os.homedir())
      this.logger.info('📍 Expanded path:', dirPath)
    }

    // Validate path
    const validation = this.pathValidator.validatePath(dirPath)
    if (!validation.valid) {
      throw new Error(`Access denied: ${validation.reason}`)
    }

    // Check if directory exists
    const exists = await fs.pathExists(dirPath)
    this.logger.info('📍 Path exists check:', exists, 'for', dirPath)
    
    if (!exists) {
      throw new Error(`Directory not found: ${dirPath}`)
    }

    // Check if it's a directory
    const stat = await fs.stat(dirPath)
    if (!stat.isDirectory()) {
      throw new Error(`Path is not a directory: ${dirPath}`)
    }

    // List directory contents
    const items = await this.listDirectory(dirPath, recursive, includeHidden)

    return {
      path: dirPath,
      items,
      totalItems: items.length
    }
  }

  private async listDirectory(
    dirPath: string, 
    recursive: boolean,
    includeHidden: boolean
  ): Promise<any[]> {
    const items: any[] = []
    const entries = await fs.readdir(dirPath)

    for (const entry of entries) {
      // Skip hidden files if not included
      if (!includeHidden && entry.startsWith('.')) {
        continue
      }

      const fullPath = path.join(dirPath, entry)
      const stat = await fs.stat(fullPath)

      const item = {
        name: entry,
        path: fullPath,
        type: stat.isDirectory() ? 'directory' : 'file',
        size: stat.size,
        modified: stat.mtime,
        created: stat.birthtime
      }

      items.push(item)

      // Recurse into subdirectories
      if (recursive && stat.isDirectory()) {
        const subItems = await this.listDirectory(fullPath, true, includeHidden)
        items.push(...subItems)
      }
    }

    return items
  }
}

