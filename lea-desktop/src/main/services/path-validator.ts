/**
 * Path Validator
 * Ensures file/directory operations are restricted to safe locations
 */

import * as path from 'path'
import * as os from 'os'
import { PathValidationResult, CommandValidationResult } from '../types'
import { Logger } from '../utils/logger'

export class PathValidator {
  private logger: Logger
  private allowedBasePaths: string[]

  constructor() {
    this.logger = new Logger('PathValidator')
    
    // Only allow user directories by default
    const home = os.homedir()
    this.allowedBasePaths = [
      home,
      path.join(home, 'Desktop'),
      path.join(home, 'Documents'),
      path.join(home, 'Downloads'),
      path.join(home, 'Pictures'),
      path.join(home, 'Videos'),
      path.join(home, 'Music'),
      // Add workspace directory if specified
      ...(process.env.WORKSPACE_DIR ? [process.env.WORKSPACE_DIR] : [])
    ]

    this.logger.info(`🔒 Path validation enabled for ${this.allowedBasePaths.length} base paths`)
  }

  validatePath(requestedPath: string): PathValidationResult {
    try {
      // Expand tilde (~) to home directory
      let expandedPath = requestedPath
      if (requestedPath.startsWith('~')) {
        expandedPath = requestedPath.replace('~', os.homedir())
      }
      
      // Resolve to absolute path
      const resolved = path.resolve(expandedPath)

      // Check for path traversal attempts
      if (resolved.includes('..')) {
        this.logger.warn(`❌ Path traversal detected: ${requestedPath}`)
        return { 
          valid: false, 
          reason: 'Path traversal detected' 
        }
      }

      // Check if within allowed directories
      const isAllowed = this.allowedBasePaths.some(basePath => {
        const normalizedBase = path.resolve(basePath)
        const normalizedRequest = path.resolve(resolved)
        return normalizedRequest.startsWith(normalizedBase)
      })

      if (!isAllowed) {
        this.logger.warn(`❌ Path outside allowed directories: ${resolved}`)
        return { 
          valid: false, 
          reason: 'Path outside allowed directories. Only user directories are accessible.' 
        }
      }

      // Check for sensitive files/directories
      const sensitivePatterns = [
        /\/\.ssh\//i,
        /\/\.aws\//i,
        /\/\.env$/i,
        /\/\.git\/config$/i,
        /password/i,
        /secret/i,
        /private.*key/i,
        /\.pem$/i,
        /\.key$/i,
        /wallet/i,
        /credential/i
      ]

      const isSensitive = sensitivePatterns.some(pattern => 
        pattern.test(resolved)
      )

      if (isSensitive) {
        this.logger.warn(`❌ Sensitive file access denied: ${resolved}`)
        return { 
          valid: false, 
          reason: 'Access to sensitive files is not allowed' 
        }
      }

      // Block system directories completely
      const systemPaths = [
        '/System',
        '/etc',
        '/var',
        '/usr',
        '/bin',
        '/sbin',
        '/boot',
        'C:\\Windows',
        'C:\\Program Files',
        'C:\\Program Files (x86)'
      ]

      const isSystemPath = systemPaths.some(sysPath =>
        resolved.toLowerCase().startsWith(sysPath.toLowerCase())
      )

      if (isSystemPath) {
        this.logger.warn(`❌ System directory access denied: ${resolved}`)
        return {
          valid: false,
          reason: 'Access to system directories is not allowed'
        }
      }

      // Path is valid
      return { valid: true }

    } catch (error) {
      this.logger.error('❌ Path validation error:', error)
      return { 
        valid: false, 
        reason: 'Invalid path format' 
      }
    }
  }

  validateCommand(command: string): CommandValidationResult {
    // Block obviously dangerous commands
    const dangerousPatterns = [
      /rm\s+-rf\s+\//,              // rm -rf /
      /rm\s+-rf\s+~\//,             // rm -rf ~/
      /dd\s+if=/,                   // disk destroyer
      /mkfs\./,                     // format commands
      /:(){ :|:&};:/,               // fork bomb
      /wget.*\|\s*sh/,              // download and execute
      /curl.*\|\s*bash/,            // download and execute
      />\s*\/dev\/sda/,             // write to disk
      /chmod\s+777/,                // dangerous permissions
      /sudo\s+/,                    // sudo commands
      /su\s+/,                      // switch user
      /shutdown/,                   // shutdown system
      /reboot/,                     // reboot system
      /init\s+0/,                   // init 0
      /\/etc\/passwd/,              // system files
      /\/etc\/shadow/,              // password file
      /format\s+c:/i,               // Windows format
      /del\s+\/f\s+\/s\s+\/q\s+c:\\/i // Windows delete
    ]

    const isDangerous = dangerousPatterns.some(pattern =>
      pattern.test(command)
    )

    if (isDangerous) {
      this.logger.warn(`❌ Dangerous command blocked: ${command}`)
      return { 
        valid: false, 
        reason: 'This command is potentially dangerous and has been blocked' 
      }
    }

    return { valid: true }
  }

  addAllowedPath(newPath: string): void {
    const resolved = path.resolve(newPath)
    if (!this.allowedBasePaths.includes(resolved)) {
      this.allowedBasePaths.push(resolved)
      this.logger.info(`✅ Added allowed path: ${resolved}`)
    }
  }

  getAllowedPaths(): string[] {
    return [...this.allowedBasePaths]
  }
}

