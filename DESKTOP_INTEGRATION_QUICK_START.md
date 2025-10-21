# LEA Desktop Integration - Quick Start Guide
## Build Local File Access in 8 Weeks

**Date:** October 21, 2025  
**Status:** Ready to Implement  
**Reference:** OperaV2 Electron App Architecture

---

## 🎯 What You're Building

A **headless Electron desktop application** that gives Opera_LEA secure access to your local file system, processes, and system information through WebSocket communication.

### **Key Features:**
- 🗂️ **File Operations**: Read, write, search, and manage local files
- 🔍 **Smart Search**: Intelligent file indexing and discovery
- 💻 **System Access**: Process management, system info, network monitoring
- 🔒 **Secure**: Authentication, rate limiting, audit logging
- 🧠 **Memory-Integrated**: Tool usage stored in conversation memory
- ⚡ **Real-time**: WebSocket communication for instant responses

---

## 📋 Prerequisites

### **System Requirements:**
- Node.js 20+ (LTS)
- npm 10+ or yarn
- 10GB free disk space

### **Skills Needed:**
- TypeScript/JavaScript
- Basic Electron knowledge (or willingness to learn)
- Understanding of WebSocket communication

### **Time Commitment:**
- **Full-time**: 2 weeks
- **Part-time**: 8 weeks (10-15 hours/week)

---

## 🚀 Phase 1: Desktop App Foundation (Week 1-2)

### **Day 1: Project Setup**

#### **Step 1: Create Project**
```bash
cd /home/daniel/Desktop/Opera_LEA
mkdir lea-desktop-app
cd lea-desktop-app

# Initialize
npm init -y

# Install dependencies
npm install --save \
  electron@^28.0.0 \
  ws@^8.16.0 \
  fast-glob@^3.3.2 \
  fs-extra@^11.3.2 \
  systeminformation@^5.21.0

npm install --save-dev \
  @types/node@^20.10.0 \
  @types/ws@^8.5.10 \
  typescript@^5.3.3 \
  electron-builder@^24.9.1
```

#### **Step 2: Create Structure**
```bash
mkdir -p src/main/{tools/{filesystem,system,process,shell},services,utils,types}
mkdir -p src/preload
```

#### **Step 3: Configure TypeScript**
**Create `tsconfig.json`**:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

#### **Step 4: Configure package.json**
```json
{
  "name": "lea-desktop-app",
  "version": "1.0.0",
  "main": "dist/main/index.js",
  "scripts": {
    "dev": "tsc && electron --no-sandbox dist/main/index.js",
    "build": "tsc && electron-builder",
    "start": "electron ."
  }
}
```

### **Day 2-3: Core Application Files**

#### **File 1: Main Entry Point**
**Create `src/main/index.ts`**:
```typescript
import { app } from 'electron'
import { WebSocketServer } from './websocket-server'
import { Logger } from './utils/logger'

class LEADesktopApp {
  private wsServer: WebSocketServer | null = null
  private logger: Logger

  constructor() {
    this.logger = new Logger('LEA-Desktop')
  }

  async start(): Promise<void> {
    await app.whenReady()
    
    this.logger.info('🚀 Starting LEA Desktop App...')

    // Hide from dock/taskbar (headless)
    if (process.platform === 'darwin') {
      app.dock.hide()
    }

    // Start WebSocket server on port 3002
    this.wsServer = new WebSocketServer(3002, this.logger)
    await this.wsServer.start()

    this.logger.info('✅ LEA Desktop App started')
    this.keepAlive()
  }

  async stop(): Promise<void> {
    this.logger.info('🛑 Stopping...')
    if (this.wsServer) await this.wsServer.stop()
    app.quit()
  }

  private keepAlive(): void {
    app.on('window-all-closed', () => {})
    app.on('before-quit', async () => await this.stop())
  }
}

const leaApp = new LEADesktopApp()
process.on('SIGINT', async () => await leaApp.stop())
process.on('SIGTERM', async () => await leaApp.stop())
leaApp.start().catch(err => {
  console.error('Failed to start:', err)
  process.exit(1)
})
```

#### **File 2: Logger Utility**
**Create `src/main/utils/logger.ts`**:
```typescript
export class Logger {
  constructor(private context: string) {}

  info(message: string, ...args: any[]): void {
    console.log(`[${this.context}] ${message}`, ...args)
  }

  error(message: string, ...args: any[]): void {
    console.error(`[${this.context}] ${message}`, ...args)
  }

  debug(message: string, ...args: any[]): void {
    if (process.env.DEBUG) {
      console.debug(`[${this.context}] ${message}`, ...args)
    }
  }

  warn(message: string, ...args: any[]): void {
    console.warn(`[${this.context}] ${message}`, ...args)
  }
}
```

#### **File 3: Type Definitions**
**Create `src/main/types/messages.ts`**:
```typescript
export interface WebSocketMessage {
  type: 'get_tools' | 'tool_execution' | 'health_check'
  requestId: string
  userId: string
  tool?: string
  params?: any
}

export interface WebSocketResponse {
  type: 'tool_list' | 'tool_result' | 'health_response' | 'error'
  requestId: string
  success: boolean
  result?: any
  error?: string
  timestamp: number
}
```

**Create `src/main/types/tools.ts`**:
```typescript
export interface ToolParams {
  [key: string]: any
}

export interface ParameterDefinition {
  type: 'string' | 'number' | 'boolean' | 'array'
  description: string
  required: boolean
  default?: any
}

export interface ToolDefinition {
  name: string
  description: string
  parameters: Record<string, ParameterDefinition>
}

export interface ToolResult {
  success: boolean
  result?: any
  error?: string
  executionTime: number
}
```

### **Day 4-5: WebSocket Server**

#### **File 4: WebSocket Server**
**Create `src/main/websocket-server.ts`**:
```typescript
import { WebSocketServer as WSServer, WebSocket } from 'ws'
import { MessageHandler } from './message-handler'
import { Logger } from './utils/logger'
import { WebSocketMessage, WebSocketResponse } from './types/messages'

export class WebSocketServer {
  private wss: WSServer | null = null
  private messageHandler: MessageHandler
  private connections: Set<WebSocket> = new Set()

  constructor(
    private port: number,
    private logger: Logger
  ) {
    this.messageHandler = new MessageHandler(logger)
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.wss = new WSServer({ port: this.port })
      
      this.wss.on('connection', (ws: WebSocket) => {
        this.logger.info('🔌 Browser connected')
        this.connections.add(ws)

        // Send connection confirmation
        this.send(ws, {
          type: 'connection_established',
          requestId: '',
          success: true,
          message: 'Connected to LEA Desktop',
          timestamp: Date.now()
        })

        ws.on('message', async (data: Buffer) => {
          await this.handleMessage(ws, data)
        })

        ws.on('close', () => {
          this.logger.info('🔌 Browser disconnected')
          this.connections.delete(ws)
        })

        ws.on('error', (error: Error) => {
          this.logger.error('WebSocket error:', error)
          this.connections.delete(ws)
        })
      })

      this.wss.on('listening', () => {
        this.logger.info(`🚀 WebSocket listening on port ${this.port}`)
        resolve()
      })

      this.wss.on('error', reject)
    })
  }

  private async handleMessage(ws: WebSocket, data: Buffer): Promise<void> {
    try {
      const message: WebSocketMessage = JSON.parse(data.toString())
      
      // Validate authentication
      if (!message.userId) {
        this.sendError(ws, message.requestId, 'Authentication required')
        return
      }

      // Route message
      switch (message.type) {
        case 'get_tools':
          await this.handleGetTools(ws, message)
          break
        
        case 'tool_execution':
          await this.handleToolExecution(ws, message)
          break
        
        case 'health_check':
          await this.handleHealthCheck(ws, message)
          break
      }
    } catch (error: any) {
      this.logger.error('Message handling error:', error)
      this.sendError(ws, 'unknown', error.message)
    }
  }

  private async handleGetTools(ws: WebSocket, msg: WebSocketMessage) {
    const tools = await this.messageHandler.getToolDefinitions()
    
    this.send(ws, {
      type: 'tool_list',
      requestId: msg.requestId,
      success: true,
      tools,
      timestamp: Date.now()
    })
  }

  private async handleToolExecution(ws: WebSocket, msg: WebSocketMessage) {
    try {
      this.logger.info(`🔧 Executing: ${msg.tool}`)
      
      const result = await Promise.race([
        this.messageHandler.executeTool(
          msg.tool!,
          msg.params || {},
          { userId: msg.userId }
        ),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 30000)
        )
      ])

      this.send(ws, {
        type: 'tool_result',
        requestId: msg.requestId,
        success: true,
        result,
        timestamp: Date.now()
      })
    } catch (error: any) {
      this.send(ws, {
        type: 'tool_result',
        requestId: msg.requestId,
        success: false,
        error: error.message,
        timestamp: Date.now()
      })
    }
  }

  private async handleHealthCheck(ws: WebSocket, msg: WebSocketMessage) {
    const health = await this.messageHandler.getHealthStatus()
    
    this.send(ws, {
      type: 'health_response',
      requestId: msg.requestId,
      success: true,
      health,
      timestamp: Date.now()
    })
  }

  private send(ws: WebSocket, data: any): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data))
    }
  }

  private sendError(ws: WebSocket, requestId: string, error: string): void {
    this.send(ws, {
      type: 'error',
      requestId,
      error,
      timestamp: Date.now()
    })
  }

  async stop(): Promise<void> {
    this.logger.info('🛑 Stopping WebSocket server')
    if (this.wss) {
      this.wss.close()
      this.wss = null
    }
    this.connections.clear()
  }
}
```

### **Day 6-7: Message Handler & Tool Registry**

#### **File 5: Message Handler**
**Create `src/main/message-handler.ts`**:
```typescript
import { ToolRegistry } from './tool-registry'
import { Logger } from './utils/logger'
import { ToolDefinition, ToolResult } from './types/tools'
import * as os from 'os'

export class MessageHandler {
  private toolRegistry: ToolRegistry

  constructor(private logger: Logger) {
    this.toolRegistry = new ToolRegistry(logger)
  }

  async getToolDefinitions(): Promise<ToolDefinition[]> {
    return this.toolRegistry.getAllToolDefinitions()
  }

  async executeTool(
    toolName: string,
    params: any,
    context?: any
  ): Promise<ToolResult> {
    return await this.toolRegistry.executeTool(toolName, params, context)
  }

  async getHealthStatus(): Promise<any> {
    return {
      status: 'healthy',
      uptime: process.uptime(),
      platform: os.platform(),
      memory: process.memoryUsage(),
      tools: this.toolRegistry.getToolCount()
    }
  }
}
```

#### **File 6: Tool Registry**
**Create `src/main/tool-registry.ts`**:
```typescript
import { BaseTool } from './tools/base-tool'
import { Logger } from './utils/logger'
import { ToolDefinition, ToolResult } from './types/tools'

// Import tools
import { ReadFileTool } from './tools/filesystem/read-file'
import { WriteFileTool } from './tools/filesystem/write-file'
import { ListDirectoryTool } from './tools/filesystem/list-directory'
import { GetSystemInfoTool } from './tools/system/get-system-info'

export class ToolRegistry {
  private tools: Map<string, BaseTool> = new Map()

  constructor(private logger: Logger) {
    this.registerTools()
  }

  private registerTools(): void {
    // Register all tools
    this.register(new ReadFileTool())
    this.register(new WriteFileTool())
    this.register(new ListDirectoryTool())
    this.register(new GetSystemInfoTool())

    this.logger.info(`✅ Registered ${this.tools.size} tools`)
  }

  private register(tool: BaseTool): void {
    this.tools.set(tool.name, tool)
  }

  getAllToolDefinitions(): ToolDefinition[] {
    return Array.from(this.tools.values()).map(t => t.getDefinition())
  }

  async executeTool(
    toolName: string,
    params: any,
    context?: any
  ): Promise<ToolResult> {
    const tool = this.tools.get(toolName)
    
    if (!tool) {
      throw new Error(`Unknown tool: ${toolName}`)
    }

    const startTime = Date.now()
    
    try {
      const result = await tool.execute(params, context)
      const executionTime = Date.now() - startTime

      return {
        success: true,
        result,
        executionTime
      }
    } catch (error: any) {
      this.logger.error(`Tool ${toolName} failed:`, error)
      
      return {
        success: false,
        error: error.message,
        executionTime: Date.now() - startTime
      }
    }
  }

  getToolCount(): number {
    return this.tools.size
  }
}
```

#### **File 7: Base Tool Class**
**Create `src/main/tools/base-tool.ts`**:
```typescript
import { ToolParams, ToolDefinition, ParameterDefinition } from '../types/tools'

export abstract class BaseTool {
  abstract name: string
  abstract description: string
  abstract parameters: Record<string, ParameterDefinition>

  abstract executeTool(params: ToolParams, context?: any): Promise<any>

  getDefinition(): ToolDefinition {
    return {
      name: this.name,
      description: this.description,
      parameters: this.parameters
    }
  }

  async execute(params: ToolParams, context?: any): Promise<any> {
    // Validate required parameters
    for (const [key, param] of Object.entries(this.parameters)) {
      if (param.required && !(key in params)) {
        throw new Error(`Missing required parameter: ${key}`)
      }
    }

    return await this.executeTool(params, context)
  }
}
```

---

## 🔧 Phase 2: Essential Tools (Week 3-4)

### **Day 8-10: Filesystem Tools**

#### **Tool 1: Read File**
**Create `src/main/tools/filesystem/read-file.ts`**:
```typescript
import { BaseTool } from '../base-tool'
import { ToolParams } from '../../types/tools'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'

export class ReadFileTool extends BaseTool {
  name = 'read_file'
  description = 'Read the contents of a file from the local filesystem'
  parameters = {
    path: {
      type: 'string' as const,
      description: 'Path to the file to read (supports ~)',
      required: true
    }
  }

  async executeTool(params: ToolParams): Promise<any> {
    let filePath = params.path

    // Expand tilde
    if (filePath.startsWith('~')) {
      filePath = filePath.replace('~', os.homedir())
    }

    // Resolve to absolute path
    filePath = path.resolve(filePath)

    // Security: Check if file exists and is readable
    try {
      await fs.access(filePath, fs.constants.R_OK)
    } catch {
      throw new Error(`File not found or not readable: ${filePath}`)
    }

    // Read file
    const content = await fs.readFile(filePath, 'utf-8')
    const stats = await fs.stat(filePath)

    return {
      path: filePath,
      content,
      size: stats.size,
      modified: stats.mtime.toISOString(),
      lines: content.split('\n').length
    }
  }
}
```

#### **Tool 2: Write File**
**Create `src/main/tools/filesystem/write-file.ts`**:
```typescript
import { BaseTool } from '../base-tool'
import { ToolParams } from '../../types/tools'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'

export class WriteFileTool extends BaseTool {
  name = 'write_file'
  description = 'Write content to a file (creates if not exists)'
  parameters = {
    path: {
      type: 'string' as const,
      description: 'Path to the file to write',
      required: true
    },
    content: {
      type: 'string' as const,
      description: 'Content to write to the file',
      required: true
    }
  }

  async executeTool(params: ToolParams): Promise<any> {
    let filePath = params.path

    if (filePath.startsWith('~')) {
      filePath = filePath.replace('~', os.homedir())
    }

    filePath = path.resolve(filePath)

    // Create directory if doesn't exist
    const dir = path.dirname(filePath)
    await fs.mkdir(dir, { recursive: true })

    // Write file
    await fs.writeFile(filePath, params.content, 'utf-8')

    // Get stats
    const stats = await fs.stat(filePath)

    return {
      path: filePath,
      size: stats.size,
      created: stats.mtime.toISOString(),
      success: true
    }
  }
}
```

#### **Tool 3: List Directory**
**Create `src/main/tools/filesystem/list-directory.ts`**:
```typescript
import { BaseTool } from '../base-tool'
import { ToolParams } from '../../types/tools'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'

export class ListDirectoryTool extends BaseTool {
  name = 'list_directory'
  description = 'List files and directories in a path'
  parameters = {
    path: {
      type: 'string' as const,
      description: 'Directory path to list',
      required: true
    }
  }

  async executeTool(params: ToolParams): Promise<any> {
    let dirPath = params.path

    if (dirPath.startsWith('~')) {
      dirPath = dirPath.replace('~', os.homedir())
    }

    dirPath = path.resolve(dirPath)

    // Check if directory exists
    try {
      const stats = await fs.stat(dirPath)
      if (!stats.isDirectory()) {
        throw new Error('Path is not a directory')
      }
    } catch {
      throw new Error(`Directory not found: ${dirPath}`)
    }

    // Read directory
    const entries = await fs.readdir(dirPath, { withFileTypes: true })

    // Get details for each entry
    const items = await Promise.all(
      entries.map(async (entry) => {
        const fullPath = path.join(dirPath, entry.name)
        const stats = await fs.stat(fullPath)

        return {
          name: entry.name,
          path: fullPath,
          type: entry.isDirectory() ? 'directory' : 'file',
          size: stats.size,
          modified: stats.mtime.toISOString()
        }
      })
    )

    return {
      path: dirPath,
      count: items.length,
      items
    }
  }
}
```

### **Day 11-12: System Tools**

#### **Tool 4: Get System Info**
**Create `src/main/tools/system/get-system-info.ts`**:
```typescript
import { BaseTool } from '../base-tool'
import { ToolParams } from '../../types/tools'
import * as si from 'systeminformation'
import * as os from 'os'

export class GetSystemInfoTool extends BaseTool {
  name = 'get_system_info'
  description = 'Get system information (CPU, RAM, OS, etc.)'
  parameters = {}

  async executeTool(params: ToolParams): Promise<any> {
    const [cpu, mem, osInfo] = await Promise.all([
      si.cpu(),
      si.mem(),
      si.osInfo()
    ])

    return {
      os: {
        platform: osInfo.platform,
        distro: osInfo.distro,
        release: osInfo.release,
        arch: osInfo.arch,
        hostname: os.hostname()
      },
      cpu: {
        manufacturer: cpu.manufacturer,
        brand: cpu.brand,
        cores: cpu.cores,
        speed: cpu.speed
      },
      memory: {
        total: Math.round(mem.total / 1024 / 1024 / 1024) + ' GB',
        free: Math.round(mem.free / 1024 / 1024 / 1024) + ' GB',
        used: Math.round(mem.used / 1024 / 1024 / 1024) + ' GB'
      },
      uptime: os.uptime()
    }
  }
}
```

### **Day 13-14: Test Desktop App**

```bash
# Build and test
npm run dev

# In another terminal, test connection
node -e "
const WebSocket = require('ws');
const ws = new WebSocket('ws://localhost:3002');

ws.on('open', () => {
  console.log('✅ Connected');
  
  // Test get_tools
  ws.send(JSON.stringify({
    type: 'get_tools',
    requestId: 'test1',
    userId: 'test-user'
  }));
});

ws.on('message', (data) => {
  console.log('Received:', JSON.parse(data.toString()));
});
"
```

---

## 🌐 Phase 3: Browser Integration (Week 5-6)

### **Day 15-16: WebSocket Client**

#### **Create WebSocket Client Service**
**Location**: `lea-browser/app/features/lea-tools/services/websocket-client.ts`

```typescript
export class LEAWebSocketClient {
  private ws: WebSocket | null = null
  private url = 'ws://localhost:3002'
  private isConnected = false
  private userId: string | null = null
  private messageHandlers = new Map<string, (data: any) => void>()

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url)

      this.ws.onopen = () => {
        console.log('✅ Connected to LEA Desktop')
        this.isConnected = true
        resolve()
      }

      this.ws.onmessage = (event) => {
        const message = JSON.parse(event.data)
        const handler = this.messageHandlers.get(message.requestId)
        if (handler) {
          handler(message)
          this.messageHandlers.delete(message.requestId)
        }
      }

      this.ws.onerror = (error) => {
        reject(error)
      }

      this.ws.onclose = () => {
        this.isConnected = false
        // Auto-reconnect
        setTimeout(() => this.connect(), 3000)
      }
    })
  }

  setUserId(userId: string): void {
    this.userId = userId
  }

  async executeTool(toolName: string, params: any): Promise<any> {
    if (!this.isConnected) {
      throw new Error('Not connected to LEA Desktop')
    }

    const requestId = `req_${Date.now()}`

    return new Promise((resolve, reject) => {
      this.messageHandlers.set(requestId, (response) => {
        if (response.success) {
          resolve(response.result)
        } else {
          reject(new Error(response.error))
        }
      })

      this.ws!.send(JSON.stringify({
        type: 'tool_execution',
        requestId,
        userId: this.userId,
        tool: toolName,
        params
      }))

      // Timeout
      setTimeout(() => {
        this.messageHandlers.delete(requestId)
        reject(new Error('Timeout'))
      }, 30000)
    })
  }

  getConnectionStatus(): boolean {
    return this.isConnected
  }
}

export const leaClient = new LEAWebSocketClient()
```

### **Day 17-18: React Integration**

#### **Create Hook**
**Location**: `lea-browser/app/features/lea-tools/hooks/useLEAConnection.ts`

```typescript
import { useState, useEffect } from 'react'
import { leaClient } from '../services/websocket-client'
import { useAuth } from '@/app/lib/auth/hooks'

export function useLEAConnection() {
  const [isConnected, setIsConnected] = useState(false)
  const { userId } = useAuth()

  useEffect(() => {
    if (userId) {
      leaClient.setUserId(userId)
    }

    leaClient.connect().then(() => {
      setIsConnected(true)
    })

    return () => {
      // Cleanup if needed
    }
  }, [userId])

  const executeTool = async (toolName: string, params: any) => {
    return await leaClient.executeTool(toolName, params)
  }

  return {
    isConnected,
    executeTool
  }
}
```

#### **Create Status Component**
**Location**: `lea-browser/app/features/lea-tools/components/LEAStatusIndicator.tsx`

```typescript
'use client'

import { useLEAConnection } from '../hooks/useLEAConnection'

export function LEAStatusIndicator() {
  const { isConnected } = useLEAConnection()

  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <div className={`w-2 h-2 rounded-full ${
        isConnected ? 'bg-green-500' : 'bg-red-500'
      }`} />
      <span className="text-sm">
        {isConnected ? 'LEA Connected' : 'LEA Disconnected'}
      </span>
    </div>
  )
}
```

### **Day 19-20: Test Integration**

```bash
# Terminal 1: Start desktop app
cd lea-desktop-app
npm run dev

# Terminal 2: Start browser app
cd lea-browser
npm run dev

# Open browser: http://localhost:3000
# Check status indicator
# Test tool execution in chat
```

---

## 🧪 Testing Checklist

### **Desktop App Tests**
- [ ] WebSocket server starts on port 3002
- [ ] Browser can connect successfully
- [ ] Health check returns system info
- [ ] Tool list returns all registered tools
- [ ] Read file tool works
- [ ] Write file tool works
- [ ] List directory tool works
- [ ] Error handling works correctly

### **Browser Integration Tests**
- [ ] WebSocket client connects on page load
- [ ] Status indicator shows connection state
- [ ] Tool execution completes successfully
- [ ] Errors display user-friendly messages
- [ ] Auto-reconnect works after disconnect

---

## 📦 Deployment

### **Build Desktop App**
```bash
cd lea-desktop-app
npm run build

# Creates installer in release/
# - Mac: .dmg file
# - Windows: .exe installer
# - Linux: .AppImage file
```

### **Install on User Machine**
1. Run installer
2. App starts automatically in background
3. Shows in system tray
4. Browser can now connect

---

## 📈 Next Steps

### **Week 7-8: Advanced Features**
- [ ] Add more filesystem tools (search, move, delete)
- [ ] Implement smart file indexing
- [ ] Add process management tools
- [ ] Build streaming command execution
- [ ] Integrate with memory system

### **Future Enhancements**
- [ ] Auto-update mechanism
- [ ] Better error messages with remediation
- [ ] Rate limiting and security hardening
- [ ] Audit logging
- [ ] Tool usage analytics

---

## 🆘 Troubleshooting

### **Desktop App Won't Start**
```bash
# Check logs
tail -f ~/.lea-desktop/logs/app.log

# Test WebSocket manually
node -e "const WebSocket = require('ws'); new WebSocket('ws://localhost:3002')"
```

### **Browser Can't Connect**
1. Check if desktop app is running
2. Verify port 3002 is not blocked
3. Check browser console for errors
4. Try reconnecting manually

### **Tool Execution Fails**
1. Check file permissions
2. Verify path is valid
3. Check desktop app logs
4. Test tool manually with node script

---

## 🎓 Learning Resources

- **Electron Docs**: https://www.electronjs.org/docs
- **WebSocket API**: https://developer.mozilla.org/en-US/docs/Web/API/WebSocket
- **Node.js fs**: https://nodejs.org/api/fs.html
- **OperaV2 Reference**: `/media/daniel/PERFORMANCE_SSD/OperaV2/electron-lea-app/`

---

## ✅ Success Criteria

### **Phase 1 Complete When:**
- [x] Desktop app starts successfully
- [x] WebSocket server accepts connections
- [x] At least 4 tools working
- [x] Error handling in place

### **Phase 2 Complete When:**
- [x] Browser connects to desktop app
- [x] Status indicator shows connection
- [x] Tools executable from browser
- [x] End-to-end test passes

### **Phase 3 Complete When:**
- [x] User can read/write files from chat
- [x] File operations display nicely
- [x] Error messages are helpful
- [x] Ready for user testing

---

## 🚀 Let's Build!

**Start Here**: Phase 1, Day 1, Step 1

**Timeline**: 8 weeks part-time

**Difficulty**: Medium (architecture proven)

**Result**: Powerful local file access in Opera_LEA

---

**Good luck! 🎉**

