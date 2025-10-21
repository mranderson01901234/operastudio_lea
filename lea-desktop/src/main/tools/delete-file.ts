/**
 * Delete File Tool
 * Deletes files or directories
 */

import * as fs from 'fs-extra'
import * as path from 'path'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

export class DeleteFileTool extends BaseTool {
  name = 'delete_file'
  description = 'Delete files or directories'
  parameters = {
    path: {
      type: 'string' as const,
      description: 'File or directory path to delete',
      required: true
    },
    recursive: {
      type: 'boolean' as const,
      description: 'Delete directories recursively (required for non-empty directories)',
      required: false,
      default: true
    },
    force: {
      type: 'boolean' as const,
      description: 'Force deletion without confirmation',
      required: false,
      default: false
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    const { path: targetPath, recursive = true, force = false } = params

    if (!targetPath) {
      throw new Error('Path is required')
    }

    // Resolve and validate path
    const resolvedPath = path.resolve(targetPath)

    const validation = this.pathValidator.validatePath(resolvedPath)
    if (!validation.valid) {
      throw new Error(validation.reason || `Path not allowed: ${resolvedPath}`)
    }

    // Check if path exists
    if (!await fs.pathExists(resolvedPath)) {
      throw new Error(`Path does not exist: ${resolvedPath}`)
    }

    // Get info before deletion
    const stats = await fs.stat(resolvedPath)
    const isDirectory = stats.isDirectory()

    // Additional safety checks for directories
    if (isDirectory && !recursive) {
      // Check if directory is empty
      const contents = await fs.readdir(resolvedPath)
      if (contents.length > 0) {
        throw new Error(`Directory is not empty: ${resolvedPath}. Use recursive=true to delete non-empty directories.`)
      }
    }

    // Perform the deletion
    if (isDirectory) {
      await fs.remove(resolvedPath)
    } else {
      await fs.unlink(resolvedPath)
    }

    return {
      path: resolvedPath,
      recursive,
      force,
      type: isDirectory ? 'directory' : 'file',
      size: stats.size,
      deletedAt: new Date().toISOString()
    }
  }
}
