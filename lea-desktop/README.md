# LEA Desktop - Local Environment Assistant

Headless Electron desktop application with TinyLlama for privacy-preserving local tool routing.

## 🎯 Features

- **🤖 Local AI**: TinyLlama model runs entirely on your machine
- **🔒 Privacy-First**: File paths and system info never sent to cloud
- **⚡ Fast**: 50-100ms inference (persistent model in memory)
- **🔐 Secure**: Token authentication + path validation
- **🛠️ 5 MVP Tools**: File operations, directory listing, command execution, system info
- **🔌 WebSocket API**: Seamless browser integration
- **📦 Auto-Install**: One-click setup with automatic configuration

## 📋 Prerequisites

- **Node.js** 18+ 
- **npm** 9+
- **TinyLlama Model**: `tinyllama-lea-q4.gguf` (place in `models/` directory)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd /home/daniel/Desktop/Opera_LEA/lea-desktop
npm install
```

### 2. Place Your Model

```bash
# Copy your trained model to the models directory
cp ~/Downloads/tinyllama-lea-q4.gguf ./models/
```

### 3. Run in Development

```bash
npm run dev
```

The app will:
- ✅ Copy model to user data directory (first run only)
- ✅ Generate authentication token
- ✅ Start WebSocket server on `ws://localhost:3002`
- ✅ Start health check server on `http://localhost:3003`
- ✅ Load TinyLlama model into memory
- ✅ Ready to accept connections!

### 4. Connect from Browser

Your web app (`lea-browser`) can now connect:

```typescript
// Auto-discovery and connection
import { desktopConnection } from '@/lib/services/desktop-connection'

const connected = await desktopConnection.autoConnect()
// Uses token from ~/.config/lea-desktop/.lea-token
```

## 🔧 Available Tools

1. **read_file** - Read file contents
2. **write_file** - Write content to file
3. **list_directory** - List directory contents
4. **execute_command** - Run shell commands (with safety validation)
5. **get_system_info** - Get system information

## 📦 Building Installers

```bash
# Build for current platform
npm run package

# Build for specific platform
npm run package:win   # Windows
npm run package:mac   # macOS
npm run package:linux # Linux

# Build for all platforms
npm run package:all
```

Installers will be in `release/` directory:
- Windows: `LEA-Desktop-Setup-1.0.0.exe` (~2.1GB)
- macOS: `LEA-Desktop-1.0.0.dmg` (~2.1GB)
- Linux: `LEA-Desktop-1.0.0.AppImage` (~2.1GB)

## 🔒 Security Features

### Path Validation
- ✅ Only user directories accessible (Home, Documents, Downloads, etc.)
- ❌ System directories blocked (/System, /etc, C:\Windows, etc.)
- ❌ Sensitive files blocked (.ssh, .aws, passwords, keys, etc.)

### Command Validation
- ❌ Dangerous commands blocked (rm -rf /, dd, format, etc.)
- ❌ Privilege escalation blocked (sudo, su)
- ❌ System modification blocked (shutdown, reboot)

### Authentication
- 🔐 Token-based WebSocket authentication
- 🔐 Tokens stored securely with file permissions (0600)
- 🔐 Constant-time comparison (prevents timing attacks)

## 📡 API

### WebSocket Connection

```typescript
const ws = new WebSocket('ws://localhost:3002?token=YOUR_TOKEN')

// Tool execution via LLM routing
ws.send(JSON.stringify({
  type: 'tool_request',
  requestId: 'req-123',
  message: 'list my Downloads folder'
}))

// Direct tool execution
ws.send(JSON.stringify({
  type: 'tool_execution',
  requestId: 'req-124',
  tool: 'list_directory',
  params: { path: '~/Downloads' }
}))
```

### Response Format

```json
{
  "requestId": "req-123",
  "success": true,
  "data": {
    "path": "/Users/daniel/Downloads",
    "items": [
      {
        "name": "file.txt",
        "type": "file",
        "size": 1024,
        "modified": "2025-10-21T10:30:00.000Z"
      }
    ],
    "totalItems": 1
  },
  "executionTime": 45
}
```

## 🤖 How LLM Routing Works

1. **User sends message**: "organize my Downloads folder"
2. **TinyLlama parses intent** (50-100ms):
   ```json
   {
     "tool": "organize_directory",
     "params": { "path": "~/Downloads" }
   }
   ```
3. **Path validator checks safety**: ✅ ~/Downloads is allowed
4. **Tool executes**: Organizes files by type
5. **Result returned to browser**: "✅ Organized 147 files..."

## 🎨 Architecture

```
Browser (localhost:3000)
    ↓ WebSocket
LEA Desktop (localhost:3002)
    ↓
┌─────────────────────────┐
│ TinyLlama (in memory)   │ ← Persistent! No cold starts
│ • Parses user intent    │
│ • Routes to tools       │
│ • 50-100ms inference    │
└─────────────────────────┘
    ↓
┌─────────────────────────┐
│ Path Validator          │ ← Security layer
│ • Checks paths          │
│ • Blocks dangerous cmds │
└─────────────────────────┘
    ↓
┌─────────────────────────┐
│ Tool Registry           │
│ • 5 MVP tools           │
│ • Validated execution   │
└─────────────────────────┘
    ↓
Local File System
```

## 🐛 Troubleshooting

### Model not found
```bash
# Ensure model is in correct location
ls -lh models/tinyllama-lea-q4.gguf

# Or check user data directory
ls -lh ~/.config/lea-desktop/models/  # Linux
ls -lh ~/Library/Application\ Support/lea-desktop/models/  # macOS
ls -lh %APPDATA%/lea-desktop/models/  # Windows
```

### Connection refused
```bash
# Check if desktop app is running
curl http://localhost:3003/health
# Should return: "Upgrade Required" (426)

# Check logs
tail -f ~/.config/lea-desktop/logs/lea-desktop.log
```

### Token issues
```bash
# Check token file exists
cat ~/.config/lea-desktop/.lea-token  # Linux/macOS
type %APPDATA%\lea-desktop\.lea-token  # Windows
```

## 📝 Development

### Project Structure
```
lea-desktop/
├── src/main/
│   ├── index.ts                    # Main entry point
│   ├── websocket-server.ts         # WebSocket server
│   ├── tool-registry.ts            # Tool management
│   ├── services/
│   │   ├── llm-router.ts           # TinyLlama router (CORRECTED)
│   │   ├── auth-manager.ts         # Authentication
│   │   ├── path-validator.ts       # Security
│   │   └── first-run-setup.ts      # Auto-install
│   ├── tools/
│   │   ├── base-tool.ts
│   │   ├── read-file.ts
│   │   ├── write-file.ts
│   │   ├── list-directory.ts
│   │   ├── execute-command.ts
│   │   └── get-system-info.ts
│   └── utils/
│       ├── logger.ts
│       └── system-tray.ts
├── models/
│   └── tinyllama-lea-q4.gguf       # Your model
└── package.json
```

## 🔄 Auto-Update

The app checks for updates on startup (if configured with GitHub releases).

## 📄 License

MIT

## 🙏 Acknowledgments

- **TinyLlama**: For the compact language model
- **node-llama-cpp**: For native LLaMA bindings
- **Electron**: For cross-platform desktop framework

---

**Built with ❤️ for privacy-preserving local AI**

