/**
 * Rule-Based Router (Fallback)
 * Simple pattern matching for tool routing when LLM is not available
 */

import { Logger } from '../utils/logger'
import { ToolCall } from '../types'

export class RuleBasedRouter {
  private logger: Logger

  constructor() {
    this.logger = new Logger('RuleBasedRouter')
  }

  parseIntent(userMessage: string): ToolCall | null {
    const lower = userMessage.toLowerCase()
    
    this.logger.info('🔍 Parsing intent with rule-based router...')

    // Write file patterns (CHECK FIRST - before read!)
    if (this.matchesWriteFile(lower)) {
      const path = this.extractPath(userMessage)
      const content = this.extractContent(userMessage)
      if (!path || !content) {
        this.logger.warn('Could not extract file path or content from write message')
        return null
      }
      this.logger.info(`✅ Matched: write_file with path: ${path}`)
      return {
        tool: 'write_file',
        params: { path, content },
        confidence: 0.9
      }
    }

    // List directory patterns
    if (this.matchesListDirectory(lower)) {
      const path = this.extractPath(userMessage) || '~/Downloads'
      this.logger.info(`✅ Matched: list_directory with path: ${path}`)
      return {
        tool: 'list_directory',
        params: { path },
        confidence: 0.9
      }
    }

    // Read file patterns (AFTER write check!)
    if (this.matchesReadFile(lower)) {
      const path = this.extractPath(userMessage)
      if (!path) {
        this.logger.warn('Could not extract file path from message')
        return null
      }
      this.logger.info(`✅ Matched: read_file with path: ${path}`)
      return {
        tool: 'read_file',
        params: { path },
        confidence: 0.85
      }
    }

    // System info patterns
    if (this.matchesSystemInfo(lower)) {
      this.logger.info('✅ Matched: get_system_info')
      return {
        tool: 'get_system_info',
        params: { detailed: true },
        confidence: 0.9
      }
    }

    // Execute command patterns
    if (this.matchesExecuteCommand(lower)) {
      const command = this.extractCommand(userMessage)
      if (!command) {
        this.logger.warn('Could not extract command from message')
        return null
      }
      this.logger.info(`✅ Matched: execute_command with: ${command}`)
      return {
        tool: 'execute_command',
        params: { command },
        confidence: 0.8
      }
    }

    // Search files patterns
    if (this.matchesSearchFiles(lower)) {
      const pattern = this.extractSearchPattern(userMessage)
      const directory = this.extractPath(userMessage) || '.'
      if (!pattern) {
        this.logger.warn('Could not extract search pattern from message')
        return null
      }
      this.logger.info(`✅ Matched: search_files with pattern: ${pattern}`)
      return {
        tool: 'search_files',
        params: { pattern, directory },
        confidence: 0.85
      }
    }

    // Grep files patterns
    if (this.matchesGrepFiles(lower)) {
      const pattern = this.extractGrepPattern(userMessage)
      const directory = this.extractPath(userMessage) || '.'
      if (!pattern) {
        this.logger.warn('Could not extract grep pattern from message')
        return null
      }
      this.logger.info(`✅ Matched: grep_files with pattern: ${pattern}`)
      return {
        tool: 'grep_files',
        params: { pattern, directory },
        confidence: 0.85
      }
    }

    // Copy file patterns
    if (this.matchesCopyFile(lower)) {
      const source = this.extractSourcePath(userMessage)
      const destination = this.extractDestinationPath(userMessage)
      if (!source || !destination) {
        this.logger.warn('Could not extract source or destination from message')
        return null
      }
      this.logger.info(`✅ Matched: copy_file from ${source} to ${destination}`)
      return {
        tool: 'copy_file',
        params: { source, destination },
        confidence: 0.9
      }
    }

    // Move file patterns
    if (this.matchesMoveFile(lower)) {
      const source = this.extractSourcePath(userMessage)
      const destination = this.extractDestinationPath(userMessage)
      if (!source || !destination) {
        this.logger.warn('Could not extract source or destination from message')
        return null
      }
      this.logger.info(`✅ Matched: move_file from ${source} to ${destination}`)
      return {
        tool: 'move_file',
        params: { source, destination },
        confidence: 0.9
      }
    }

    // Delete file patterns
    if (this.matchesDeleteFile(lower)) {
      const targetPath = this.extractPath(userMessage)
      if (!targetPath) {
        this.logger.warn('Could not extract path from delete message')
        return null
      }
      this.logger.info(`✅ Matched: delete_file with path: ${targetPath}`)
      return {
        tool: 'delete_file',
        params: { path: targetPath },
        confidence: 0.85
      }
    }

    this.logger.info('ℹ️  No tool match found')
    return null
  }

  private matchesListDirectory(message: string): boolean {
    return /\b(list|show|display|ls|dir)\b.*\b(directory|folder|files|downloads|documents|desktop)\b/.test(message) ||
           /\b(downloads|documents|desktop|pictures)\b.*\b(folder|directory)\b/.test(message) ||
           /\bmy\s+(downloads|documents|desktop|pictures)\b/.test(message)
  }

  private matchesWriteFile(message: string): boolean {
    return /\b(write|save|create)\b.*\b(file|to file|\.txt)\b/.test(message) ||
           /\bfile\b.*\b(write|save|create|with content)\b/.test(message) ||
           /\b(content|text|data)\b.*\bto\b.*\bfile\b/.test(message)
  }

  private matchesReadFile(message: string): boolean {
    return /\b(read|show|display|open|cat|view)\b.*\b(file|\.txt|\.md|\.json)\b/.test(message) ||
           /\bfile\b.*\b(read|show|display|content)\b/.test(message)
  }

  private matchesSystemInfo(message: string): boolean {
    return /\b(system|computer|machine|hardware)\b.*\b(info|information|specs|details)\b/.test(message) ||
           /what\s+(system|os|operating system|computer)\b/.test(message) ||
           /\b(cpu|ram|memory|disk)\b.*\b(info|usage)\b/.test(message)
  }

  private matchesExecuteCommand(message: string): boolean {
    // Match ANY message with run, execute, exec, or command
    return /\b(run|execute|exec|command)\b/.test(message)
  }

  private extractPath(message: string): string | null {
    // Try to extract path from message
    // Common patterns: ~/Downloads/my-file.txt, /home/user/Documents, etc.
    
    // Match ~/path (include hyphens, underscores, dots - hyphen must be escaped or at end)
    const tildeMatch = message.match(/~\/[\w\/._-]+/)
    if (tildeMatch) return tildeMatch[0]

    // Match absolute path (include hyphens, underscores, dots)
    const absMatch = message.match(/\/[\w\/._-]+/)
    if (absMatch) return absMatch[0]

    // Match Windows path (include hyphens, underscores, dots)
    const winMatch = message.match(/[A-Z]:\\[\w\\._-]+/)
    if (winMatch) return winMatch[0]

    // Common folder names (fallback)
    if (/\bdownloads?\b/i.test(message)) return '~/Downloads'
    if (/\bdocuments?\b/i.test(message)) return '~/Documents'
    if (/\bdesktop\b/i.test(message)) return '~/Desktop'
    if (/\bpictures?\b/i.test(message)) return '~/Pictures'
    if (/\bhome\b/i.test(message)) return '~/'

    return null
  }

  private extractCommand(message: string): string | null {
    // Try to extract command from quotes
    const quotedMatch = message.match(/["']([^"']+)["']/)
    if (quotedMatch) return quotedMatch[1]

    // Try to extract after "run", "execute", etc.
    const commandMatch = message.match(/\b(?:run|execute|exec)\s+(.+)$/i)
    if (commandMatch) return commandMatch[1]

    return null
  }

  private extractContent(message: string): string | null {
    // Try to extract content after "with", "containing", etc.
    const withMatch = message.match(/\b(?:with|containing)\s+(?:content\s+)?["']?([^"'\n]+)["']?/i)
    if (withMatch) return withMatch[1]

    // Try to extract content from quotes
    const quotedMatch = message.match(/["']([^"']+)["']/)
    if (quotedMatch) return quotedMatch[1]

    // Try to extract after "content" keyword
    const contentMatch = message.match(/content[:\s]+(.+)$/i)
    if (contentMatch) return contentMatch[1]

    return null
  }

  // Phase 1 tool matching methods
  private matchesSearchFiles(message: string): boolean {
    return /\b(find|search|locate)\b.*\b(file|files)\b.*\b(named|called|with)\b/.test(message) ||
           /\bfind\b.*\b(all\s+)?(files?)\b.*\b(like|matching|containing)\b/.test(message) ||
           /\bsearch\b.*\bfor\b.*\b(files?)\b/.test(message) ||
           /\b(files?)\b.*\b(named|called)\b.*\b(find|search)\b/.test(message)
  }

  private matchesGrepFiles(message: string): boolean {
    return /\b(grep|search)\b.*\b(for|in)\b.*\b(text|content|string)\b/.test(message) ||
           /\b(find|search)\b.*\b(text|content|string)\b.*\b(in|within)\b.*\b(files?)\b/.test(message) ||
           /\bsearch\b.*\b(inside|within)\b.*\b(files?)\b/.test(message) ||
           /\b(grep|search)\b.*\b(pattern|regex)\b/.test(message)
  }

  private matchesCopyFile(message: string): boolean {
    return /\b(copy|duplicate)\b.*\b(file|folder|directory)\b/.test(message) ||
           /\b(copy|duplicate)\b.*\b(to|into)\b/.test(message) ||
           /\b(make\s+a\s+copy|backup)\b.*\b(of)\b/.test(message)
  }

  private matchesMoveFile(message: string): boolean {
    return /\b(move|rename|relocate)\b.*\b(file|folder|directory)\b/.test(message) ||
           /\b(move|rename)\b.*\b(to|into)\b/.test(message) ||
           /\b(rename)\b.*\b(file|folder)\b/.test(message)
  }

  private matchesDeleteFile(message: string): boolean {
    return /\b(delete|remove|trash)\b.*\b(file|folder|directory)\b/.test(message) ||
           /\b(delete|remove)\b.*\b(this|that|the)\b.*\b(file|folder)\b/.test(message) ||
           /\b(clean\s+up|cleanup)\b.*\b(files?|folders?)\b/.test(message)
  }

  // Phase 1 tool extraction methods
  private extractSearchPattern(message: string): string | null {
    // Try to extract pattern after "named", "called", "like", etc.
    const namedMatch = message.match(/\b(named|called|like|matching)\s+["']?([^"'\s]+)["']?/i)
    if (namedMatch) return namedMatch[2]

    // Try to extract pattern from quotes
    const quotedMatch = message.match(/["']([^"']+)["']/)
    if (quotedMatch) return quotedMatch[1]

    // Try to extract after "find files"
    const findMatch = message.match(/\bfind\s+(?:all\s+)?files?\s+(?:named|called|like|matching)\s+["']?([^"'\s]+)["']?/i)
    if (findMatch) return findMatch[1]

    return null
  }

  private extractGrepPattern(message: string): string | null {
    // Try to extract pattern after "for", "containing", etc.
    const forMatch = message.match(/\b(for|containing)\s+["']?([^"'\s]+)["']?/i)
    if (forMatch) return forMatch[2]

    // Try to extract pattern from quotes
    const quotedMatch = message.match(/["']([^"']+)["']/)
    if (quotedMatch) return quotedMatch[1]

    // Try to extract after "search for"
    const searchMatch = message.match(/\bsearch\s+for\s+["']?([^"'\s]+)["']?/i)
    if (searchMatch) return searchMatch[1]

    return null
  }

  private extractSourcePath(message: string): string | null {
    // Try to extract source path after "copy", "move", etc.
    const copyMatch = message.match(/\b(copy|move|duplicate)\s+["']?([^"'\s]+)["']?/i)
    if (copyMatch) return copyMatch[2]

    // Try to extract from quotes
    const quotedMatch = message.match(/["']([^"']+)["']/)
    if (quotedMatch) return quotedMatch[1]

    return null
  }

  private extractDestinationPath(message: string): string | null {
    // Try to extract destination after "to", "into"
    const toMatch = message.match(/\bto\s+["']?([^"'\s]+)["']?/i)
    if (toMatch) return toMatch[1]

    const intoMatch = message.match(/\binto\s+["']?([^"'\s]+)["']?/i)
    if (intoMatch) return intoMatch[1]

    return null
  }
}

