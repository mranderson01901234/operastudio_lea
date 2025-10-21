/**
 * Grep Files Tool
 * Searches for text content within files
 */

import * as fs from 'fs-extra'
import * as path from 'path'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import { PathValidator } from '../services/path-validator'

export class GrepFilesTool extends BaseTool {
  name = 'grep_files'
  description = 'Search for text content within files'
  parameters = {
    pattern: {
      type: 'string' as const,
      description: 'Text pattern to search for (supports regex)',
      required: true
    },
    directory: {
      type: 'string' as const,
      description: 'Directory to search in (defaults to current directory)',
      required: false,
      default: '.'
    },
    filePattern: {
      type: 'string' as const,
      description: 'File pattern to search in (e.g., *.js, *.txt)',
      required: false,
      default: '*'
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
    },
    maxResults: {
      type: 'number' as const,
      description: 'Maximum number of results to return',
      required: false,
      default: 100
    }
  }

  constructor(private pathValidator: PathValidator) {
    super()
  }

  async executeTool(params: ToolParams): Promise<any> {
    const { 
      pattern, 
      directory = '.', 
      filePattern = '*', 
      recursive = true, 
      caseSensitive = false,
      maxResults = 100
    } = params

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

    const results = await this.grepFiles(
      searchDir, 
      pattern, 
      filePattern, 
      recursive, 
      caseSensitive,
      maxResults
    )
    
    return {
      pattern,
      directory: searchDir,
      filePattern,
      recursive,
      caseSensitive,
      results: results,
      count: results.length,
      truncated: results.length >= maxResults
    }
  }

  private async grepFiles(
    dir: string,
    pattern: string,
    filePattern: string,
    recursive: boolean,
    caseSensitive: boolean,
    maxResults: number
  ): Promise<Array<{file: string, line: number, content: string, match: string}>> {
    const results: Array<{file: string, line: number, content: string, match: string}> = []
    
    try {
      const items = await fs.readdir(dir)
      
      for (const item of items) {
        if (results.length >= maxResults) break
        
        const itemPath = path.join(dir, item)
        
        try {
          const stats = await fs.stat(itemPath)
          
          if (stats.isDirectory() && recursive) {
            // Recursively search subdirectories
            const subResults = await this.grepFiles(
              itemPath, 
              pattern, 
              filePattern, 
              recursive, 
              caseSensitive,
              maxResults - results.length
            )
            results.push(...subResults)
          } else if (stats.isFile() && this.matchesFilePattern(item, filePattern)) {
            // Search within file
            const fileResults = await this.grepInFile(itemPath, pattern, caseSensitive, maxResults - results.length)
            results.push(...fileResults)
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

  private async grepInFile(
    filePath: string,
    pattern: string,
    caseSensitive: boolean,
    maxResults: number
  ): Promise<Array<{file: string, line: number, content: string, match: string}>> {
    const results: Array<{file: string, line: number, content: string, match: string}> = []
    
    try {
      // Check if file is readable and not too large
      const stats = await fs.stat(filePath)
      if (stats.size > 10 * 1024 * 1024) { // Skip files larger than 10MB
        return results
      }

      const content = await fs.readFile(filePath, 'utf8')
      const lines = content.split('\n')
      
      const flags = caseSensitive ? 'g' : 'gi'
      const regex = new RegExp(pattern, flags)
      
      for (let i = 0; i < lines.length && results.length < maxResults; i++) {
        const line = lines[i]
        const matches = line.match(regex)
        
        if (matches) {
          results.push({
            file: filePath,
            line: i + 1,
            content: line.trim(),
            match: matches[0]
          })
        }
      }
    } catch (error) {
      // Skip files we can't read
    }
    
    return results
  }

  private matchesFilePattern(fileName: string, pattern: string): boolean {
    // Convert glob pattern to regex
    const regexPattern = pattern
      .replace(/\./g, '\\.')  // Escape dots
      .replace(/\*/g, '.*')  // Convert * to .*
      .replace(/\?/g, '.')    // Convert ? to .
    
    const regex = new RegExp(`^${regexPattern}$`, 'i')
    return regex.test(fileName)
  }
}
