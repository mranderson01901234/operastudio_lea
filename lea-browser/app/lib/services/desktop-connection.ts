/**
 * Desktop Connection Service
 * Manages WebSocket connection to LEA Desktop
 */

'use client'

export interface ToolExecutionResult {
  success: boolean
  data?: any
  error?: string
  executionTime?: number
}

export class DesktopConnection {
  private ws: WebSocket | null = null
  private isConnected: boolean = false
  private reconnectTimer: NodeJS.Timeout | null = null
  private heartbeatInterval: NodeJS.Timeout | null = null
  private messageHandlers: Map<string, (data: any) => void> = new Map()

  constructor() {
    // Client-side only
  }

  async autoConnect(): Promise<boolean> {
    // Check if running on server
    if (typeof window === 'undefined') {
      console.warn('[DesktopConnection] Cannot connect on server side')
      return false
    }

    // 1. Check if desktop is running
    const isRunning = await this.checkDesktopRunning()
    if (!isRunning) {
      console.log('[DesktopConnection] Desktop app not running')
      return false
    }

    // 2. Get connection info (port + token) from server-side API
    try {
      const response = await fetch('/api/desktop/connection-info')
      if (!response.ok) {
        console.warn('[DesktopConnection] Could not get connection info from API')
        return false
      }

      const connectionInfo = await response.json()
      if (!connectionInfo.port || !connectionInfo.token) {
        console.warn('[DesktopConnection] Invalid connection info')
        return false
      }

      // 3. Connect with token
      return this.connect(connectionInfo.port, connectionInfo.token)
    } catch (error) {
      console.warn('[DesktopConnection] Failed to get connection info:', error)
      return false
    }
  }

  private async checkDesktopRunning(): Promise<boolean> {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 1000)

      const response = await fetch('http://localhost:3003/health', {
        method: 'GET',
        signal: controller.signal
      })

      clearTimeout(timeoutId)

      // Health endpoint returns 426 Upgrade Required (for WebSocket)
      return response.status === 426
    } catch (error) {
      return false
    }
  }

  async connect(port: number, token: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        const wsUrl = `ws://localhost:${port}?token=${token}`
        console.log('[DesktopConnection] Connecting to:', wsUrl.replace(token, 'TOKEN_REDACTED'))
        
        this.ws = new WebSocket(wsUrl)

        this.ws.onopen = () => {
          this.isConnected = true
          console.log('[DesktopConnection] ✅ Connected to LEA Desktop')
          this.startHeartbeat()
          resolve(true)
        }

        this.ws.onerror = (error) => {
          console.error('[DesktopConnection] WebSocket error:', error)
          reject(error)
        }

        this.ws.onclose = () => {
          this.isConnected = false
          console.warn('[DesktopConnection] 🔌 Disconnected from LEA Desktop')
          this.stopHeartbeat()
          this.scheduleReconnect()
        }

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data)
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  private handleMessage(data: string): void {
    try {
      const message = JSON.parse(data)
      
      // Handle by requestId if present
      if (message.requestId && this.messageHandlers.has(message.requestId)) {
        const handler = this.messageHandlers.get(message.requestId)!
        handler(message)
        this.messageHandlers.delete(message.requestId)
        return
      }

      // Handle broadcast messages
      if (message.type === 'welcome') {
        console.log('[DesktopConnection] Received welcome:', message.data)
      }
    } catch (error) {
      console.error('[DesktopConnection] Failed to parse message:', error)
    }
  }

  private startHeartbeat(): void {
    // Send ping every 30 seconds to keep connection alive
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }))
      }
    }, 30000)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }

    // Try to reconnect after 5 seconds
    this.reconnectTimer = setTimeout(() => {
      console.log('[DesktopConnection] 🔄 Attempting to reconnect...')
      this.autoConnect().catch(err => {
        console.error('[DesktopConnection] Reconnect failed:', err)
      })
    }, 5000)
  }

  async executeTool(
    toolName: string,
    params: Record<string, any>
  ): Promise<ToolExecutionResult> {
    if (!this.isConnected || !this.ws) {
      throw new Error('Not connected to LEA Desktop')
    }

    return new Promise((resolve, reject) => {
      const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      
      const timeout = setTimeout(() => {
        this.messageHandlers.delete(requestId)
        reject(new Error('Tool execution timeout'))
      }, 30000)

      // Register message handler
      this.messageHandlers.set(requestId, (response) => {
        clearTimeout(timeout)
        
        if (response.success) {
          resolve({
            success: true,
            data: response.data,
            executionTime: response.executionTime
          })
        } else {
          reject(new Error(response.error || 'Tool execution failed'))
        }
      })

      // Send request
      this.ws!.send(JSON.stringify({
        type: 'tool_execution',
        requestId,
        tool: toolName,
        params
      }))
    })
  }

  async executeWithIntent(message: string): Promise<ToolExecutionResult> {
    if (!this.isConnected || !this.ws) {
      throw new Error('Not connected to LEA Desktop')
    }

    return new Promise((resolve, reject) => {
      const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      
      const timeout = setTimeout(() => {
        this.messageHandlers.delete(requestId)
        reject(new Error('Intent parsing timeout'))
      }, 30000)

      // Register message handler
      this.messageHandlers.set(requestId, (response) => {
        clearTimeout(timeout)
        
        if (response.success) {
          resolve({
            success: true,
            data: response.data,
            executionTime: response.executionTime
          })
        } else {
          reject(new Error(response.error || 'Intent parsing failed'))
        }
      })

      // Send request with message for LLM routing
      this.ws!.send(JSON.stringify({
        type: 'tool_request',
        requestId,
        message
      }))
    })
  }

  getStatus(): { connected: boolean; ready: boolean } {
    return {
      connected: this.isConnected,
      ready: this.isConnected && this.ws !== null && this.ws.readyState === WebSocket.OPEN
    }
  }

  disconnect(): void {
    this.stopHeartbeat()
    
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    
    this.isConnected = false
    this.messageHandlers.clear()
  }
}

// Singleton instance
export const desktopConnection = new DesktopConnection()

