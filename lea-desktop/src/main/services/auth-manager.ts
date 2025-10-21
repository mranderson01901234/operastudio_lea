/**
 * Authentication Manager
 * Generates and validates tokens for WebSocket connections
 */

import { app } from 'electron'
import * as fs from 'fs-extra'
import * as path from 'path'
import * as crypto from 'crypto'
import { Logger } from '../utils/logger'

export class AuthManager {
  private logger: Logger
  private tokenPath: string
  private token: string | null = null

  constructor() {
    this.logger = new Logger('AuthManager')
    this.tokenPath = path.join(app.getPath('userData'), '.lea-token')
  }

  async getOrCreateToken(): Promise<string> {
    if (this.token) {
      return this.token
    }

    // Check if token exists
    if (await fs.pathExists(this.tokenPath)) {
      this.token = await fs.readFile(this.tokenPath, 'utf-8')
      this.logger.info(`🔐 Loaded existing token: ${this.token.substring(0, 8)}...`)
      return this.token
    }

    // Generate new secure token
    this.token = crypto.randomBytes(32).toString('hex')
    
    // Save with restricted permissions
    await fs.writeFile(this.tokenPath, this.token, { mode: 0o600 })
    
    this.logger.info(`🔐 Generated new token: ${this.token.substring(0, 8)}...`)
    this.logger.info(`📝 Token saved to: ${this.tokenPath}`)
    
    return this.token
  }

  validateToken(providedToken: string | null | undefined): boolean {
    if (!providedToken || !this.token) {
      return false
    }
    
    // Constant-time comparison to prevent timing attacks
    return crypto.timingSafeEqual(
      Buffer.from(this.token),
      Buffer.from(providedToken)
    )
  }

  getTokenForDisplay(): string {
    if (!this.token) {
      return 'Not generated yet'
    }
    return `${this.token.substring(0, 8)}...${this.token.substring(this.token.length - 4)}`
  }
}

