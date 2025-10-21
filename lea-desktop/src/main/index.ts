/**
 * LEA Desktop - Main Entry Point
 * Headless Electron app with TinyLlama for local tool routing
 */

import { app } from 'electron'
import { Logger } from './utils/logger'
import { SystemTray } from './utils/system-tray'
import { FirstRunSetup } from './services/first-run-setup'
import { AuthManager } from './services/auth-manager'
import { PathValidator } from './services/path-validator'
import { LLMRouter } from './services/llm-router'
import { ToolRegistry } from './tool-registry'
import { WebSocketServer } from './websocket-server'

class LEADesktopApp {
  private logger: Logger
  private systemTray: SystemTray | null = null
  private firstRunSetup: FirstRunSetup
  private authManager: AuthManager
  private pathValidator: PathValidator
  private llmRouter: LLMRouter | null = null
  private toolRegistry: ToolRegistry | null = null
  private wsServer: WebSocketServer | null = null
  private isRunning: boolean = false

  constructor() {
    this.logger = new Logger('LEA-Desktop')
    this.firstRunSetup = new FirstRunSetup()
    this.authManager = new AuthManager()
    this.pathValidator = new PathValidator()
  }

  async start(): Promise<void> {
    try {
      // Wait for Electron to be ready
      await app.whenReady()

      this.logger.info('🚀 Starting LEA Desktop...')
      this.logger.info(`📍 Version: ${app.getVersion()}`)
      this.logger.info(`📍 User Data: ${app.getPath('userData')}`)

      // Hide from dock/taskbar (headless mode)
      if (process.platform === 'darwin' && app.dock) {
        app.dock.hide()
      }

      // Check if first run and perform setup
      if (await this.firstRunSetup.isFirstRun()) {
        this.logger.info('🎉 First run detected!')
        await this.firstRunSetup.performSetup()
      } else {
        this.logger.info('✅ Setup already completed')
      }

      // Check if model exists
      if (!(await this.firstRunSetup.checkModelExists())) {
        this.logger.error('❌ Model file not found!')
        this.logger.error('💡 Please place tinyllama-lea-q4.gguf in models/ directory')
        throw new Error('Model file not found')
      }

      // Generate/load authentication token
      const token = await this.authManager.getOrCreateToken()
      this.logger.info(`🔐 Authentication token: ${this.authManager.getTokenForDisplay()}`)

      // Initialize tool registry
      this.toolRegistry = new ToolRegistry(this.pathValidator)
      this.logger.info(`🔧 Loaded ${this.toolRegistry.getAllTools().length} tools`)

      // Initialize LLM Router
      const modelPath = this.firstRunSetup.getModelPath()
      this.logger.info(`🤖 Loading LLM from: ${modelPath}`)
      
      this.llmRouter = new LLMRouter(modelPath)
      const modelLoaded = await this.llmRouter.load()

      if (!modelLoaded) {
        this.logger.warn('⚠️ LLM failed to load - continuing without AI routing')
        this.logger.warn('💡 Tools can still be executed directly by name')
        this.llmRouter = null
      }

      // Start WebSocket server
      this.wsServer = new WebSocketServer(
        3002,
        this.authManager,
        this.toolRegistry,
        this.llmRouter
      )
      await this.wsServer.start()

      // Create system tray (optional, may fail in headless environments)
      try {
        this.systemTray = new SystemTray(this.logger)
        await this.systemTray.create()
      } catch (error) {
        this.logger.warn('⚠️ Could not create system tray (continuing without it)')
      }

      this.isRunning = true
      this.logger.info('✅ LEA Desktop started successfully!')
      this.logger.info('━'.repeat(50))
      this.logger.info('🌐 WebSocket: ws://localhost:3002')
      this.logger.info('❤️  Health Check: http://localhost:3003/health')
      this.logger.info('🔐 Token: ' + token.substring(0, 16) + '...')
      this.logger.info('━'.repeat(50))

      // Keep app running
      this.keepAlive()

    } catch (error) {
      this.logger.error('❌ Failed to start LEA Desktop:', error)
      await this.cleanup()
      process.exit(1)
    }
  }

  private keepAlive(): void {
    // Prevent app from quitting when all windows are closed (headless mode)
    app.on('window-all-closed', () => {
      // Don't quit - we're headless
    })

    // Handle quit signals
    app.on('before-quit', async (event) => {
      if (this.isRunning) {
        event.preventDefault()
        await this.stop()
      }
    })

    // Keep process alive
    setInterval(() => {
      if (!this.isRunning) {
        process.exit(0)
      }
    }, 1000)
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return

    this.logger.info('🛑 Stopping LEA Desktop...')
    this.isRunning = false

    await this.cleanup()

    this.logger.info('✅ LEA Desktop stopped')
    app.quit()
  }

  private async cleanup(): Promise<void> {
    // Stop WebSocket server
    if (this.wsServer) {
      await this.wsServer.stop()
    }

    // Unload LLM
    if (this.llmRouter) {
      await this.llmRouter.unload()
    }

    // Destroy system tray
    if (this.systemTray) {
      this.systemTray.destroy()
    }
  }

  getStatus(): any {
    return {
      running: this.isRunning,
      version: app.getVersion(),
      websocket: this.wsServer?.getStatus(),
      llm: this.llmRouter?.getStatus(),
      tools: this.toolRegistry?.getAllTools().map(t => t.name) || []
    }
  }
}

// Create and start app
const leaApp = new LEADesktopApp()

// Handle process signals
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT, shutting down gracefully...')
  await leaApp.stop()
})

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, shutting down gracefully...')
  await leaApp.stop()
})

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason)
  process.exit(1)
})

// Start the app
leaApp.start().catch((error) => {
  console.error('❌ Failed to start LEA Desktop:', error)
  process.exit(1)
})

