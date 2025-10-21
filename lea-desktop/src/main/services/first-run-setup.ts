/**
 * First Run Setup
 * Handles automatic configuration on first launch
 */

import { app } from 'electron'
import * as fs from 'fs-extra'
import * as path from 'path'
import * as os from 'os'
import { exec } from 'child_process'
import { promisify } from 'util'
import { Logger } from '../utils/logger'
import { ConnectionInfo } from '../types'

const execAsync = promisify(exec)

export class FirstRunSetup {
  private logger: Logger
  private setupFilePath: string

  constructor() {
    this.logger = new Logger('FirstRunSetup')
    this.setupFilePath = path.join(app.getPath('userData'), '.setup-complete')
  }

  async isFirstRun(): Promise<boolean> {
    const exists = await fs.pathExists(this.setupFilePath)
    return !exists
  }

  async performSetup(): Promise<void> {
    this.logger.info('🎉 First run detected - performing automatic setup...')

    try {
      // 1. Copy model from app bundle to user data
      await this.copyModel()

      // 2. Create connection info file for browser discovery
      await this.createConnectionInfo()

      // 3. Configure auto-start (optional, user can disable)
      await this.configureAutoStart()

      // 4. Mark setup as complete
      await fs.writeFile(this.setupFilePath, JSON.stringify({
        completed: new Date().toISOString(),
        version: app.getVersion()
      }))

      this.logger.info('✅ First-run setup complete!')
    } catch (error) {
      this.logger.error('❌ First-run setup failed:', error)
      throw error
    }
  }

  private async copyModel(): Promise<void> {
    const userDataModel = path.join(
      app.getPath('userData'),
      'models',
      'tinyllama-lea-q4.gguf'
    )

    // Check if already exists
    if (await fs.pathExists(userDataModel)) {
      this.logger.info('✅ Model already exists, skipping copy')
      return
    }

    this.logger.info('📥 Copying TinyLlama model from bundle...')

    const bundledModel = path.join(
      process.resourcesPath,
      'models',
      'tinyllama-lea-q4.gguf'
    )

    // Check if bundled model exists
    if (!(await fs.pathExists(bundledModel))) {
      this.logger.warn(`⚠️ Bundled model not found at: ${bundledModel}`)
      this.logger.info('💡 For development, model should be in models/ directory')
      
      // In development, try to copy from project models/ directory
      const devModel = path.join(process.cwd(), 'models', 'tinyllama-lea-q4.gguf')
      if (await fs.pathExists(devModel)) {
        this.logger.info(`📥 Using development model from: ${devModel}`)
        await fs.ensureDir(path.dirname(userDataModel))
        await fs.copy(devModel, userDataModel)
        this.logger.info('✅ Model copied successfully from development directory')
        return
      }
      
      throw new Error('Model file not found. Please place tinyllama-lea-q4.gguf in models/ directory')
    }

    // Ensure directory exists
    await fs.ensureDir(path.dirname(userDataModel))

    // Copy model (this may take a few seconds for 2GB file)
    await fs.copy(bundledModel, userDataModel)

    this.logger.info('✅ Model copied successfully')
  }

  private async createConnectionInfo(): Promise<void> {
    const connectionInfo: ConnectionInfo = {
      wsPort: 3002,
      httpPort: 3003,
      tokenPath: path.join(app.getPath('userData'), '.lea-token'),
      created: new Date().toISOString()
    }

    const infoPath = path.join(app.getPath('userData'), 'connection-info.json')
    await fs.writeFile(infoPath, JSON.stringify(connectionInfo, null, 2))

    this.logger.info('📝 Connection info created for browser discovery')
    this.logger.info(`📍 Location: ${infoPath}`)
  }

  private async configureAutoStart(): Promise<void> {
    try {
      if (process.platform === 'win32') {
        await this.configureWindowsAutoStart()
      } else if (process.platform === 'darwin') {
        await this.configureMacAutoStart()
      } else if (process.platform === 'linux') {
        await this.configureLinuxAutoStart()
      }
    } catch (error) {
      this.logger.warn('⚠️ Could not configure auto-start (non-critical):', error)
    }
  }

  private async configureWindowsAutoStart(): Promise<void> {
    const appPath = app.getPath('exe')
    const regCommand = `reg add "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "LEA Desktop" /t REG_SZ /d "${appPath}" /f`

    try {
      await execAsync(regCommand)
      this.logger.info('✅ Windows auto-start configured')
    } catch (error) {
      throw new Error(`Failed to configure Windows auto-start: ${error}`)
    }
  }

  private async configureMacAutoStart(): Promise<void> {
    const plistPath = path.join(
      os.homedir(),
      'Library',
      'LaunchAgents',
      'com.opera.lea.desktop.plist'
    )

    const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.opera.lea.desktop</string>
  <key>ProgramArguments</key>
  <array>
    <string>${app.getPath('exe')}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <false/>
</dict>
</plist>`

    await fs.ensureDir(path.dirname(plistPath))
    await fs.writeFile(plistPath, plist)
    this.logger.info('✅ macOS auto-start configured')
  }

  private async configureLinuxAutoStart(): Promise<void> {
    const desktopPath = path.join(
      os.homedir(),
      '.config',
      'autostart',
      'lea-desktop.desktop'
    )

    const desktop = `[Desktop Entry]
Type=Application
Name=LEA Desktop
Exec=${app.getPath('exe')}
Hidden=false
NoDisplay=false
X-GNOME-Autostart-enabled=true
Comment=Local Environment Assistant`

    await fs.ensureDir(path.dirname(desktopPath))
    await fs.writeFile(desktopPath, desktop)
    this.logger.info('✅ Linux auto-start configured')
  }

  async checkModelExists(): Promise<boolean> {
    const userDataModel = path.join(
      app.getPath('userData'),
      'models',
      'tinyllama-lea-q4.gguf'
    )
    return fs.pathExists(userDataModel)
  }

  getModelPath(): string {
    return path.join(
      app.getPath('userData'),
      'models',
      'tinyllama-lea-q4.gguf'
    )
  }
}

