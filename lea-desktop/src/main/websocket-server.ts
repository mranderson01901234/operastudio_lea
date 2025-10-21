/**
 * WebSocket Server - WITH AUTHENTICATION
 * Handles secure WebSocket connections from the browser
 */

import WebSocket from 'ws'
import { createServer, IncomingMessage } from 'http'
import { URL } from 'url'
import { Logger } from './utils/logger'
import { AuthManager } from './services/auth-manager'
import { ToolRegistry } from './tool-registry'
import { LLMRouter } from './services/llm-router'
import { HybridRouter } from './services/hybrid-router'
import { WebSocketMessage, WebSocketResponse } from './types'

export class WebSocketServer {
  private wss: WebSocket.Server | null = null
  private httpServer: any = null
  private logger: Logger
  private authManager: AuthManager
  private toolRegistry: ToolRegistry
  private hybridRouter: HybridRouter
  private port: number
  private clients: Set<WebSocket> = new Set()

  constructor(
    port: number,
    authManager: AuthManager,
    toolRegistry: ToolRegistry,
    llmRouter: LLMRouter | null = null
  ) {
    this.port = port
    this.logger = new Logger('WebSocketServer')
    this.authManager = authManager
    this.toolRegistry = toolRegistry
    this.hybridRouter = new HybridRouter(llmRouter)
  }

  async start(): Promise<void> {
    // Create HTTP server for WebSocket upgrade
    this.httpServer = createServer((req, res) => {
      // Set CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*')
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

      // Handle preflight
      if (req.method === 'OPTIONS') {
        res.writeHead(200)
        res.end()
        return
      }

      // Health check endpoint (for browser detection)
      if (req.url === '/health' && req.method === 'GET') {
        res.writeHead(426, { // 426 Upgrade Required
          'Content-Type': 'text/plain'
        })
        res.end('Upgrade Required')
        return
      }

      // Default response
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('Not Found')
    })

    // Create WebSocket server
    this.wss = new WebSocket.Server({ 
      server: this.httpServer,
      clientTracking: true
    })

    // Handle connections
    this.wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      this.handleConnection(ws, req)
    })

    // Start HTTP server
    await new Promise<void>((resolve, reject) => {
      this.httpServer.listen(this.port, 'localhost', () => {
        this.logger.info(`✅ WebSocket server started on ws://localhost:${this.port}`)
        resolve()
      })

      this.httpServer.on('error', (error: Error) => {
        this.logger.error('Failed to start server:', error)
        reject(error)
      })
    })

    // Also start health check server on port 3003
    await this.startHealthCheckServer()
  }

  private async startHealthCheckServer(): Promise<void> {
    const healthServer = createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*')
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

      if (req.method === 'OPTIONS') {
        res.writeHead(200)
        res.end()
        return
      }

      if (req.url === '/health') {
        res.writeHead(426, { 'Content-Type': 'text/plain' })
        res.end('Upgrade Required')
        return
      }

      res.writeHead(404)
      res.end('Not Found')
    })

    healthServer.listen(3003, 'localhost', () => {
      this.logger.info('✅ Health check server started on http://localhost:3003')
    })

    healthServer.on('error', (error: any) => {
      if (error.code === 'EADDRINUSE') {
        this.logger.warn('⚠️ Port 3003 already in use (health check server)')
      } else {
        this.logger.error('Health check server error:', error)
      }
    })
  }

  private handleConnection(ws: WebSocket, req: IncomingMessage): void {
    // Extract token from URL query parameters
    const url = new URL(req.url!, `ws://localhost:${this.port}`)
    const token = url.searchParams.get('token')

    // Validate token
    if (!token || !this.authManager.validateToken(token)) {
      this.logger.warn('❌ Unauthorized connection attempt')
      ws.close(1008, 'Unauthorized')
      return
    }

    this.logger.info('✅ Authenticated connection established')
    this.clients.add(ws)

    // Handle messages
    ws.on('message', async (data: WebSocket.Data) => {
      await this.handleMessage(ws, data.toString())
    })

    // Handle close
    ws.on('close', () => {
      this.clients.delete(ws)
      this.logger.info('🔌 Client disconnected')
    })

    // Handle errors
    ws.on('error', (error) => {
      this.logger.error('WebSocket error:', error)
      this.clients.delete(ws)
    })

    // Send welcome message
    this.send(ws, {
      success: true,
      data: {
        type: 'welcome',
        message: 'Connected to LEA Desktop',
        tools: this.toolRegistry.getToolDefinitions()
      }
    })
  }

  private async handleMessage(ws: WebSocket, data: string): Promise<void> {
    try {
      const message: WebSocketMessage = JSON.parse(data)

      // Handle ping/pong
      if (message.type === 'ping') {
        this.send(ws, { success: true, data: { type: 'pong' } })
        return
      }

      // Handle tool execution
      if (message.type === 'tool_execution' || message.type === 'tool_request') {
        await this.handleToolExecution(ws, message)
        return
      }

      // Unknown message type
      this.send(ws, {
        success: false,
        error: `Unknown message type: ${message.type}`
      })

    } catch (error: any) {
      this.logger.error('Error handling message:', error)
      this.send(ws, {
        success: false,
        error: error.message || 'Failed to process message'
      })
    }
  }

  private async handleToolExecution(
    ws: WebSocket, 
    message: WebSocketMessage
  ): Promise<void> {
    const { requestId, tool, params, message: userMessage } = message

    // If userMessage provided, try to route it
    if (userMessage) {
      this.logger.info('🔀 Using hybrid router for intent parsing...')
      
      const toolCall = await this.hybridRouter.parseIntent(userMessage)
      
      if (toolCall) {
        // Execute the tool
        const result = await this.toolRegistry.executeTool(
          toolCall.tool,
          toolCall.params
        )

        this.send(ws, {
          requestId,
          ...result
        })
        return
      } else {
        // No tool needed
        this.send(ws, {
          requestId,
          success: true,
          data: {
            message: 'No tool execution needed',
            parsedIntent: null
          }
        })
        return
      }
    }

    // Direct tool execution (tool name provided)
    if (tool && params) {
      const result = await this.toolRegistry.executeTool(tool, params)
      
      this.send(ws, {
        requestId,
        ...result
      })
      return
    }

    // Neither userMessage nor tool provided
    this.send(ws, {
      requestId,
      success: false,
      error: 'Either "message" or "tool" + "params" must be provided'
    })
  }

  private send(ws: WebSocket, response: WebSocketResponse): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(response))
    }
  }

  broadcast(data: any): void {
    const message = JSON.stringify(data)
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message)
      }
    })
  }

  async stop(): Promise<void> {
    this.logger.info('🛑 Stopping WebSocket server...')

    // Close all client connections
    this.clients.forEach(client => {
      client.close(1001, 'Server shutting down')
    })
    this.clients.clear()

    // Close WebSocket server
    if (this.wss) {
      await new Promise<void>((resolve) => {
        this.wss!.close(() => {
          this.logger.info('✅ WebSocket server stopped')
          resolve()
        })
      })
    }

    // Close HTTP server
    if (this.httpServer) {
      await new Promise<void>((resolve) => {
        this.httpServer.close(() => {
          resolve()
        })
      })
    }
  }

  getStatus(): {
    running: boolean
    port: number
    clients: number
    routerStatus: any
  } {
    return {
      running: this.wss !== null,
      port: this.port,
      clients: this.clients.size,
      routerStatus: this.hybridRouter.getStatus()
    }
  }
}

