/**
 * Copy File Tool
 * Copies files or directories
 */

import * as fs from 'fs-extra'
import * as path from 'path'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

export class CopyFileTool extends BaseTool {
  name = 'copy_file'
  description = 'Copy files or directories'
  parameters = {
    source: {
      type: 'string' as const,
      description: 'Source file or directory path',
      required: true
    },
    destination: {
      type: 'string' as const,
      description: 'Destination file or directory path',
      required: true
    },
    overwrite: {
      type: 'boolean' as const,
      description: 'Overwrite existing files',
      required: false,
      default: false
    },
    preserveTimestamps: {
      type: 'boolean' as const,
      description: 'Preserve original timestamps',
      required: false,
      default: true
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    const { source, destination, overwrite = false, preserveTimestamps = true } = params

    if (!source || !destination) {
      throw new Error('Source and destination are required')
    }

    // Resolve and validate paths
    const sourcePath = path.resolve(source)
    const destPath = path.resolve(destination)

    const sourceValidation = this.pathValidator.validatePath(sourcePath)
    if (!sourceValidation.valid) {
      throw new Error(sourceValidation.reason || `Source path not allowed: ${sourcePath}`)
    }

    const destValidation = this.pathValidator.validatePath(destPath)
    if (!destValidation.valid) {
      throw new Error(destValidation.reason || `Destination path not allowed: ${destPath}`)
    }

    // Check if source exists
    if (!await fs.pathExists(sourcePath)) {
      throw new Error(`Source does not exist: ${sourcePath}`)
    }

    // Check if destination exists and overwrite is not allowed
    if (await fs.pathExists(destPath) && !overwrite) {
      throw new Error(`Destination already exists: ${destPath}. Use overwrite=true to replace.`)
    }

    // Get source info
    const sourceStats = await fs.stat(sourcePath)
    const isDirectory = sourceStats.isDirectory()

    // Ensure destination directory exists
    const destDir = isDirectory ? destPath : path.dirname(destPath)
    await fs.ensureDir(destDir)

    // Perform the copy
    await fs.copy(sourcePath, destPath, {
      overwrite,
      preserveTimestamps
    })

    // Get destination info
    const destStats = await fs.stat(destPath)

    return {
      source: sourcePath,
      destination: destPath,
      overwrite,
      preserveTimestamps,
      sourceSize: sourceStats.size,
      destinationSize: destStats.size,
      type: isDirectory ? 'directory' : 'file',
      copiedAt: new Date().toISOString()
    }
  }
}
