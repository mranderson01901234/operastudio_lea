/**
 * Search Files Tool
 * Searches for files by name/pattern
 */

import * as fs from 'fs-extra'
import * as path from 'path'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

export class SearchFilesTool extends BaseTool {
  name = 'search_files'
  description = 'Search for files by name or pattern'
  parameters = {
    pattern: {
      type: 'string' as const,
      description: 'File name pattern to search for (supports wildcards like *.js, config.*)',
      required: true
    },
    directory: {
      type: 'string' as const,
      description: 'Directory to search in (defaults to current directory)',
      required: false,
      default: '.'
    },
    recursive: {
      type: 'boolean' as const,
      description: 'Search recursively in subdirectories',
      required: false,
      default: true
    },
    caseSensitive: {
      type: 'boolean' as const,
      description: 'Case-sensitive search',
      required: false,
      default: false
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    const { pattern, directory = '.', recursive = true, caseSensitive = false } = params

    if (!pattern) {
      throw new Error('Pattern is required')
    }

    // Validate directory path
    const searchDir = path.resolve(directory)
    const validation = this.pathValidator.validatePath(searchDir)
    if (!validation.valid) {
      throw new Error(validation.reason || `Directory not allowed: ${searchDir}`)
    }

    // Check if directory exists
    if (!await fs.pathExists(searchDir)) {
      throw new Error(`Directory does not exist: ${searchDir}`)
    }

    const results = await this.searchFiles(searchDir, pattern, recursive, caseSensitive)
    
    return {
      pattern,
      directory: searchDir,
      recursive,
      caseSensitive,
      results: results,
      count: results.length
    }
  }

  private async searchFiles(
    dir: string, 
    pattern: string, 
    recursive: boolean, 
    caseSensitive: boolean
  ): Promise<Array<{path: string, name: string, size: number, modified: Date, type: string}>> {
    const results: Array<{path: string, name: string, size: number, modified: Date, type: string}> = []
    
    try {
      const items = await fs.readdir(dir)
      
      for (const item of items) {
        const itemPath = path.join(dir, item)
        
        try {
          const stats = await fs.stat(itemPath)
          
          // Check if item matches pattern
          const searchPattern = caseSensitive ? pattern : pattern.toLowerCase()
          const itemName = caseSensitive ? item : item.toLowerCase()
          
          if (this.matchesPattern(itemName, searchPattern)) {
            results.push({
              path: itemPath,
              name: item,
              size: stats.size,
              modified: stats.mtime,
              type: stats.isDirectory() ? 'directory' : 'file'
            })
          }
          
          // If recursive and it's a directory, search inside
          if (recursive && stats.isDirectory()) {
            const subResults = await this.searchFiles(itemPath, pattern, recursive, caseSensitive)
            results.push(...subResults)
          }
        } catch (error) {
          // Skip items we can't access
          continue
        }
      }
    } catch (error) {
      // Skip directories we can't read
    }
    
    return results
  }

  private matchesPattern(name: string, pattern: string): boolean {
    // Convert glob pattern to regex
    const regexPattern = pattern
      .replace(/\./g, '\\.')  // Escape dots
      .replace(/\*/g, '.*')  // Convert * to .*
      .replace(/\?/g, '.')    // Convert ? to .
    
    const regex = new RegExp(`^${regexPattern}$`, 'i')
    return regex.test(name)
  }
}
