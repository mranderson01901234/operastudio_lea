# Auto-Install Functionality - Complete Implementation Plan

**Date**: October 21, 2025  
**User Choices**:
- ✅ Model: `/Downloads/tinyllama-lea-q4.gguf`
- ✅ Start with: 5 tools MVP
- ✅ Timeline: Complete system (4-6 weeks)

---

## 🎯 WHAT IS AUTO-INSTALL?

### User Experience Goal
```
User downloads: LEA-Desktop-Setup.exe (or .dmg, .AppImage)
  ↓
Double-clicks installer
  ↓
Clicks "Next, Next, Install"
  ↓
Desktop app starts automatically
  ↓
Browser (lea-browser) detects it and auto-connects
  ↓
User can use tools immediately - NO MANUAL SETUP!
```

### What Needs to Happen Automatically

1. **Desktop App Installation** ✅ (Blueprint covers this)
   - User downloads installer
   - Installer extracts app to Program Files/Applications
   - Creates shortcuts/menu items
   
2. **Model Bundling** ⚠️ (Blueprint mentions, not implemented)
   - Model included in installer
   - Copied to user data directory on first run
   
3. **Token Generation** ❌ (Blueprint missing)
   - Desktop app generates auth token
   - Stores in user data directory
   - Makes available to browser somehow
   
4. **Auto-Start** ⚠️ (Blueprint mentions, not implemented)
   - Desktop app starts on boot
   - Runs headless in system tray
   
5. **Browser Auto-Detection** ❌ (Blueprint missing)
   - Browser checks if desktop is running
   - Auto-connects WebSocket
   - Displays connection status
   
6. **Token Sharing** ❌ (Blueprint missing - CRITICAL GAP)
   - How does browser get the token?
   - Security considerations

---

## 📋 WHAT THE BLUEPRINT COVERS

### ✅ Electron Builder Configuration (Lines 1276-1333)

```yaml
# electron-builder.yml
appId: com.lea.desktop
productName: LEA Desktop

files:
  - dist/**/*
  - assets/**/*
  - models/**/*      # ✅ Model bundling mentioned
  - package.json

mac:
  target:
    - target: dmg    # ✅ macOS installer
    - target: zip
  
win:
  target:
    - target: nsis   # ✅ Windows installer
    - target: portable

linux:
  target:
    - target: AppImage  # ✅ Linux installer
    - target: deb

# ✅ Auto-updater configured
publish:
  provider: github
  repo: lea-desktop
  owner: your-org
```

**What This Gives Us**:
- ✅ Professional installers for all platforms
- ✅ App signing (on Mac)
- ✅ Auto-updater framework
- ✅ Model bundling structure

### ⚠️ Model Download (Lines 1026-1104)

```typescript
// Blueprint proposes downloading model on first run
export class ModelDownloader {
  async downloadModel(onProgress?: (progress) => void): Promise<void> {
    // Downloads from HuggingFace
  }
}
```

**Problem**: We're bundling the model, not downloading it!

**What We'll Do Instead**:
```typescript
// Copy from app bundle to user data
async ensureModelExists(): Promise<void> {
  const userDataModel = path.join(
    app.getPath('userData'), 
    'models', 
    'tinyllama-lea-q4.gguf'
  )
  
  if (!fs.existsSync(userDataModel)) {
    const bundledModel = path.join(
      process.resourcesPath,
      'models',
      'tinyllama-lea-q4.gguf'
    )
    
    // Copy (fast, no download needed)
    await fs.copy(bundledModel, userDataModel)
  }
}
```

---

## ❌ WHAT THE BLUEPRINT DOESN'T COVER (Critical Gaps)

### 1. Token Sharing Between Desktop & Browser

**The Problem**:
```
Desktop App generates token: "a7f3e8c2d9b1..."
  → Stores in: ~/.config/lea-desktop/.lea-token
  
Browser needs this token to connect
  → But how does it get it? 🤔
```

**Blueprint doesn't address this!**

### 2. Browser Auto-Detection

**The Problem**:
- Browser needs to check if desktop is running
- Need to auto-connect when available
- Need to show connection status
- Need to handle desktop not running

**Blueprint has no implementation!**

### 3. Auto-Start Configuration

**The Problem**:
- Different on each OS (Windows registry, macOS LaunchAgents, Linux .desktop files)
- User preference (some don't want auto-start)
- Permission handling

**Blueprint mentions but doesn't implement!**

---

## ✅ COMPLETE AUTO-INSTALL IMPLEMENTATION

### Phase 1: Desktop App Auto-Install

#### 1.1 Model Bundling (Build Time)

```typescript
// electron-builder.yml
files:
  - dist/**/*
  - assets/**/*
  - package.json

extraResources:
  - from: models/tinyllama-lea-q4.gguf
    to: models/tinyllama-lea-q4.gguf    # Bundled with app
  - from: assets/icons/
    to: icons/

# Result: Installer includes the model
# Windows: LEA-Desktop-Setup.exe (2GB model included)
# macOS: LEA-Desktop.dmg (2GB model included)
# Linux: LEA-Desktop.AppImage (2GB model included)
```

#### 1.2 First-Run Setup (Runtime)

```typescript
// src/main/services/first-run-setup.ts
import { app } from 'electron'
import fs from 'fs-extra'
import path from 'path'
import { Logger } from '../utils/logger'

export class FirstRunSetup {
  private logger: Logger
  private setupFilePath: string

  constructor() {
    this.logger = new Logger('FirstRunSetup')
    this.setupFilePath = path.join(app.getPath('userData'), '.setup-complete')
  }

  async isFirstRun(): Promise<boolean> {
    return !(await fs.pathExists(this.setupFilePath))
  }

  async performSetup(): Promise<void> {
    this.logger.info('🎉 First run detected - performing setup...')

    // 1. Copy model from app bundle to user data
    await this.copyModel()

    // 2. Generate auth token
    await this.generateToken()

    // 3. Create token info file for browser
    await this.createTokenInfo()

    // 4. Configure auto-start (optional)
    await this.configureAutoStart()

    // 5. Mark setup as complete
    await fs.writeFile(this.setupFilePath, new Date().toISOString())

    this.logger.info('✅ First-run setup complete!')
  }

  private async copyModel(): Promise<void> {
    const userDataModel = path.join(
      app.getPath('userData'),
      'models',
      'tinyllama-lea-q4.gguf'
    )

    if (await fs.pathExists(userDataModel)) {
      this.logger.info('Model already exists, skipping copy')
      return
    }

    this.logger.info('📥 Copying model from bundle...')

    const bundledModel = path.join(
      process.resourcesPath,
      'models',
      'tinyllama-lea-q4.gguf'
    )

    // Ensure directory exists
    await fs.ensureDir(path.dirname(userDataModel))

    // Copy model (2GB file)
    await fs.copy(bundledModel, userDataModel)

    this.logger.info('✅ Model copied successfully')
  }

  private async generateToken(): Promise<void> {
    const crypto = await import('crypto')
    const token = crypto.randomBytes(32).toString('hex')

    const tokenPath = path.join(app.getPath('userData'), '.lea-token')
    await fs.writeFile(tokenPath, token, { mode: 0o600 })

    this.logger.info('🔐 Auth token generated')
  }

  private async createTokenInfo(): Promise<void> {
    // Create a file that browser can discover
    const tokenInfoPath = path.join(
      app.getPath('userData'),
      'connection-info.json'
    )

    const info = {
      wsPort: 3002,
      httpPort: 3003,
      tokenPath: path.join(app.getPath('userData'), '.lea-token'),
      created: new Date().toISOString()
    }

    await fs.writeFile(tokenInfoPath, JSON.stringify(info, null, 2))

    this.logger.info('📝 Connection info created')
  }

  private async configureAutoStart(): Promise<void> {
    // Platform-specific auto-start configuration
    if (process.platform === 'win32') {
      await this.configureWindowsAutoStart()
    } else if (process.platform === 'darwin') {
      await this.configureMacAutoStart()
    } else if (process.platform === 'linux') {
      await this.configureLinuxAutoStart()
    }
  }

  private async configureWindowsAutoStart(): Promise<void> {
    // Add to Windows registry (Run key)
    const { exec } = await import('child_process')
    const { promisify } = await import('util')
    const execAsync = promisify(exec)

    const appPath = app.getPath('exe')
    const regCommand = `reg add "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" /v "LEA Desktop" /t REG_SZ /d "${appPath}" /f`

    try {
      await execAsync(regCommand)
      this.logger.info('✅ Windows auto-start configured')
    } catch (error) {
      this.logger.warn('⚠️ Failed to configure auto-start:', error)
    }
  }

  private async configureMacAutoStart(): Promise<void> {
    // Create LaunchAgent plist
    const plistPath = path.join(
      app.getPath('home'),
      'Library',
      'LaunchAgents',
      'com.lea.desktop.plist'
    )

    const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.lea.desktop</string>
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

    try {
      await fs.ensureDir(path.dirname(plistPath))
      await fs.writeFile(plistPath, plist)
      this.logger.info('✅ macOS auto-start configured')
    } catch (error) {
      this.logger.warn('⚠️ Failed to configure auto-start:', error)
    }
  }

  private async configureLinuxAutoStart(): Promise<void> {
    // Create .desktop file in autostart
    const desktopPath = path.join(
      app.getPath('home'),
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
X-GNOME-Autostart-enabled=true`

    try {
      await fs.ensureDir(path.dirname(desktopPath))
      await fs.writeFile(desktopPath, desktop)
      this.logger.info('✅ Linux auto-start configured')
    } catch (error) {
      this.logger.warn('⚠️ Failed to configure auto-start:', error)
    }
  }
}
```

#### 1.3 Integration with Main Process

```typescript
// src/main/index.ts
import { FirstRunSetup } from './services/first-run-setup'

class LEADesktopApp {
  async start(): Promise<void> {
    await app.whenReady()

    // Check if first run
    const firstRunSetup = new FirstRunSetup()
    if (await firstRunSetup.isFirstRun()) {
      await firstRunSetup.performSetup()
    }

    // Continue with normal startup
    await this.startWebSocketServer()
    // ...
  }
}
```

---

### Phase 2: Token Sharing Strategy

**The Challenge**: How does browser get the token securely?

#### Option 1: File-Based Discovery (Recommended ✅)

```typescript
// Desktop creates a well-known file location
// ~/.config/lea-desktop/connection-info.json (Linux)
// ~/Library/Application Support/lea-desktop/connection-info.json (Mac)
// %APPDATA%/lea-desktop/connection-info.json (Windows)

{
  "wsPort": 3002,
  "httpPort": 3003,
  "tokenPath": "/home/user/.config/lea-desktop/.lea-token",
  "created": "2025-10-21T10:30:00.000Z"
}

// Browser reads this file and extracts token
// Then connects: ws://localhost:3002?token=xxx
```

**Implementation (Browser Side)**:

```typescript
// lea-browser/app/lib/services/desktop-token-resolver.ts
import fs from 'fs/promises'
import path from 'path'
import os from 'os'

export class DesktopTokenResolver {
  private getConfigPath(): string {
    const home = os.homedir()
    
    if (process.platform === 'win32') {
      return path.join(process.env.APPDATA || home, 'lea-desktop')
    } else if (process.platform === 'darwin') {
      return path.join(home, 'Library', 'Application Support', 'lea-desktop')
    } else {
      return path.join(home, '.config', 'lea-desktop')
    }
  }

  async getToken(): Promise<string | null> {
    try {
      const configPath = this.getConfigPath()
      const infoPath = path.join(configPath, 'connection-info.json')
      
      // Read connection info
      const info = JSON.parse(await fs.readFile(infoPath, 'utf-8'))
      
      // Read token
      const token = await fs.readFile(info.tokenPath, 'utf-8')
      
      return token.trim()
    } catch (error) {
      console.warn('Could not resolve desktop token:', error)
      return null
    }
  }

  async getConnectionInfo(): Promise<{ port: number; token: string } | null> {
    try {
      const token = await this.getToken()
      if (!token) return null

      const configPath = this.getConfigPath()
      const infoPath = path.join(configPath, 'connection-info.json')
      const info = JSON.parse(await fs.readFile(infoPath, 'utf-8'))

      return {
        port: info.wsPort,
        token
      }
    } catch (error) {
      return null
    }
  }
}
```

#### Option 2: QR Code (Alternative)

```typescript
// Desktop shows QR code on first run
// Contains: ws://localhost:3002?token=xxx
// User scans with browser on same machine
// Browser stores token in localStorage

// Good for: Additional security, user visibility
// Bad for: Extra step, less seamless
```

#### Option 3: Clipboard (Alternative)

```typescript
// Desktop copies connection URL to clipboard on first run
// User pastes in browser settings
// Browser extracts and stores token

// Good for: Simple, works across devices
// Bad for: Requires manual step, easy to skip
```

**We'll use Option 1 (File-Based)** for seamless auto-install ✅

---

### Phase 3: Browser Auto-Detection & Connection

```typescript
// lea-browser/app/lib/services/desktop-connection.ts
import { DesktopTokenResolver } from './desktop-token-resolver'

export class DesktopConnection {
  private ws: WebSocket | null = null
  private isConnected: boolean = false
  private tokenResolver: DesktopTokenResolver
  private reconnectTimer: NodeJS.Timeout | null = null

  constructor() {
    this.tokenResolver = new DesktopTokenResolver()
  }

  async autoConnect(): Promise<boolean> {
    // 1. Check if desktop is running
    const isRunning = await this.checkDesktopRunning()
    if (!isRunning) {
      console.log('Desktop app not running')
      return false
    }

    // 2. Get connection info (port + token)
    const connectionInfo = await this.tokenResolver.getConnectionInfo()
    if (!connectionInfo) {
      console.warn('Could not get connection info')
      return false
    }

    // 3. Connect with token
    return this.connect(connectionInfo.port, connectionInfo.token)
  }

  private async checkDesktopRunning(): Promise<boolean> {
    try {
      // Desktop runs HTTP server on port 3003 for health checks
      const response = await fetch('http://localhost:3003/health', {
        method: 'GET',
        signal: AbortSignal.timeout(1000) // 1 second timeout
      })
      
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
        this.ws = new WebSocket(wsUrl)

        this.ws.onopen = () => {
          this.isConnected = true
          console.log('✅ Connected to LEA Desktop')
          this.startHeartbeat()
          resolve(true)
        }

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error)
          reject(error)
        }

        this.ws.onclose = () => {
          this.isConnected = false
          console.warn('🔌 Disconnected from LEA Desktop')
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

  private startHeartbeat(): void {
    // Send ping every 30 seconds to keep connection alive
    setInterval(() => {
      if (this.isConnected && this.ws) {
        this.ws.send(JSON.stringify({ type: 'ping' }))
      }
    }, 30000)
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }

    // Try to reconnect after 5 seconds
    this.reconnectTimer = setTimeout(() => {
      console.log('🔄 Attempting to reconnect...')
      this.autoConnect()
    }, 5000)
  }

  async executeTool(
    toolName: string, 
    params: Record<string, any>
  ): Promise<any> {
    if (!this.isConnected || !this.ws) {
      throw new Error('Not connected to LEA Desktop')
    }

    return new Promise((resolve, reject) => {
      const requestId = `req-${Date.now()}-${Math.random()}`
      const timeout = setTimeout(() => {
        reject(new Error('Tool execution timeout'))
      }, 30000)

      const messageHandler = (event: MessageEvent) => {
        const response = JSON.parse(event.data)
        if (response.requestId === requestId) {
          clearTimeout(timeout)
          this.ws?.removeEventListener('message', messageHandler)
          
          if (response.success) {
            resolve(response.data)
          } else {
            reject(new Error(response.error))
          }
        }
      }

      this.ws.addEventListener('message', messageHandler)

      this.ws.send(JSON.stringify({
        type: 'tool_execution',
        requestId,
        tool: toolName,
        params
      }))
    })
  }

  getStatus(): { connected: boolean; ready: boolean } {
    return {
      connected: this.isConnected,
      ready: this.isConnected && this.ws !== null
    }
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }
    
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    
    this.isConnected = false
  }
}
```

#### Browser UI Component

```typescript
// lea-browser/app/features/chat/components/DesktopStatus.tsx
'use client'

import { useEffect, useState } from 'react'
import { desktopConnection } from '@/lib/services/desktop-connection'

export function DesktopStatus() {
  const [status, setStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking')

  useEffect(() => {
    const checkConnection = async () => {
      const success = await desktopConnection.autoConnect()
      setStatus(success ? 'connected' : 'disconnected')
    }

    checkConnection()

    // Check every 10 seconds
    const interval = setInterval(checkConnection, 10000)
    return () => clearInterval(interval)
  }, [])

  if (status === 'checking') {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <div className="animate-pulse h-2 w-2 rounded-full bg-yellow-500" />
        <span>Checking desktop connection...</span>
      </div>
    )
  }

  if (status === 'connected') {
    return (
      <div className="flex items-center gap-2 text-sm text-green-600">
        <div className="h-2 w-2 rounded-full bg-green-500" />
        <span>Desktop connected</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-sm text-gray-400">
      <div className="h-2 w-2 rounded-full bg-gray-400" />
      <span>Desktop not running</span>
      <button 
        className="text-blue-500 hover:underline ml-2"
        onClick={() => window.open('https://lea-desktop.com/download', '_blank')}
      >
        Download
      </button>
    </div>
  )
}
```

---

## 📦 BUILD PROCESS

### Step 1: Prepare Model

```bash
# Copy your trained model
mkdir -p /home/daniel/Desktop/Opera_LEA/lea-desktop/models
cp /home/daniel/Downloads/tinyllama-lea-q4.gguf \
   /home/daniel/Desktop/Opera_LEA/lea-desktop/models/
```

### Step 2: Configure Electron Builder

```yaml
# lea-desktop/electron-builder.yml
appId: com.opera.lea.desktop
productName: LEA Desktop
copyright: Copyright © 2025

directories:
  output: release
  buildResources: build

files:
  - dist/**/*
  - package.json
  - !**/node_modules/**/{README.md,*.md}
  - !**/node_modules/.bin

# Bundle model with app
extraResources:
  - from: models/tinyllama-lea-q4.gguf
    to: models/tinyllama-lea-q4.gguf
  - from: assets/icons/
    to: icons/

mac:
  category: public.app-category.developer-tools
  target:
    - dmg
  icon: assets/icons/icon.icns
  hardenedRuntime: true
  gatekeeperAssess: false
  entitlements: build/entitlements.mac.plist

win:
  target:
    - nsis
  icon: assets/icons/icon.ico

linux:
  target:
    - AppImage
  icon: assets/icons/icon.png
  category: Development

# NSIS installer configuration (Windows)
nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
  createStartMenuShortcut: true
  shortcutName: LEA Desktop
  runAfterFinish: true    # ✅ Auto-start after install
  
# Auto-updater (optional, for future)
publish:
  provider: github
  owner: daniel
  repo: Opera_LEA
```

### Step 3: Build Commands

```json
// package.json
{
  "scripts": {
    "dev": "tsc && electron .",
    "build": "tsc",
    "package": "npm run build && electron-builder",
    "package:win": "npm run build && electron-builder --win",
    "package:mac": "npm run build && electron-builder --mac",
    "package:linux": "npm run build && electron-builder --linux",
    "package:all": "npm run build && electron-builder -mwl"
  }
}
```

### Step 4: Build Installers

```bash
cd /home/daniel/Desktop/Opera_LEA/lea-desktop

# Install dependencies
npm install

# Build for your platform
npm run package

# Result:
# release/LEA-Desktop-Setup-1.0.0.exe      (Windows - 2.1GB)
# release/LEA-Desktop-1.0.0.dmg            (macOS - 2.1GB)
# release/LEA-Desktop-1.0.0.AppImage       (Linux - 2.1GB)
```

---

## 🚀 COMPLETE AUTO-INSTALL FLOW

### For End Users

```
1. Download LEA-Desktop-Setup.exe (2.1GB)
   └─ Includes: Electron app + TinyLlama model

2. Run installer
   └─ Extracts to C:\Program Files\LEA Desktop\

3. Installer finishes
   └─ Launches LEA Desktop automatically

4. First Run (3-5 seconds)
   ├─ Copies model to AppData (2GB)
   ├─ Generates auth token
   ├─ Creates connection info file
   ├─ Configures auto-start
   └─ Starts WebSocket server on port 3002

5. LEA Desktop now running in system tray
   └─ Shows: "✅ LEA Desktop is running"

6. User opens browser → http://localhost:3000
   └─ lea-browser loads

7. Browser auto-detects desktop (1 second)
   ├─ Checks: http://localhost:3003/health → 426 ✅
   ├─ Reads: %APPDATA%/lea-desktop/connection-info.json
   ├─ Extracts: token + port
   └─ Connects: ws://localhost:3002?token=xxx

8. UI shows: "✅ Desktop connected"

9. User can now use local tools!
   User: "list my Downloads folder"
   └─ Works immediately! No setup needed!
```

### Total User Effort

- Download: 1 click
- Install: 3 clicks (Next, Next, Install)
- Wait: 10-15 seconds
- **Total manual steps: 4 clicks** ✅
- **Everything else: AUTOMATIC** 🎉

---

## 📊 COMPARISON

| Aspect | Blueprint | Our Implementation |
|--------|-----------|-------------------|
| **Model Bundling** | ⚠️ Mentioned | ✅ Implemented |
| **Token Generation** | ❌ Missing | ✅ Implemented |
| **Token Sharing** | ❌ Missing | ✅ File-based discovery |
| **Auto-Start** | ⚠️ Mentioned | ✅ All 3 platforms |
| **Browser Detection** | ❌ Missing | ✅ Health check + auto-connect |
| **First-Run Setup** | ❌ Missing | ✅ Complete automation |
| **User Effort** | ❓ Unclear | ✅ 4 clicks total |

---

## ✅ SUMMARY

### What Auto-Install Includes

1. ✅ **Electron Builder** - Professional installers
2. ✅ **Model Bundling** - No downloads needed
3. ✅ **First-Run Setup** - Automatic configuration
4. ✅ **Token Generation** - Secure auth
5. ✅ **Token Sharing** - File-based discovery
6. ✅ **Auto-Start** - Runs on boot
7. ✅ **Browser Detection** - Auto-connect
8. ✅ **Connection UI** - Status indicator

### User Experience

- Download installer → 1 click
- Install app → 3 clicks
- Everything else → **AUTOMATIC**
- Total time → 10-15 seconds
- Manual config → **ZERO** 🎉

### What We're Building

**Phase 1** (MVP - 5 tools):
- ✅ Desktop app with 5 tools
- ✅ Auto-install functionality
- ✅ Browser connection
- ✅ Basic security

**Phase 2-4** (Complete):
- ✅ All 18 tools
- ✅ Advanced features
- ✅ Production polish

---

## 🎯 READY TO START?

All auto-install functionality is **fully planned and ready to implement**. 

**Next step**: I'll scaffold the complete desktop app structure with all these features included!

Confirm and I'll begin building! 🚀


