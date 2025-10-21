# Desktop Integration Reference Card
## Quick Reference for Opera_LEA Development

**Date:** October 21, 2025  
**Status:** Ready Reference

---

## 📚 Document Guide

### **Which Document Should I Read?**

| I Want To... | Read This | Time |
|--------------|-----------|------|
| Understand the big picture | `ARCHITECTURE_COMPARISON_SUMMARY.md` | 15 min |
| Start coding immediately | `DESKTOP_INTEGRATION_QUICK_START.md` | 30 min |
| Learn technical details | `ELECTRON_DESKTOP_AUDIT_REPORT.md` | 2 hours |
| Quick reference (you are here) | `DESKTOP_INTEGRATION_REFERENCE_CARD.md` | 5 min |

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│  Browser (Opera_LEA)                                │
│  http://localhost:3000                              │
│  • Chat Interface                                    │
│  • Memory System                                     │
│  • WebSocket Client ← TO BUILD                      │
└────────────────┬────────────────────────────────────┘
                 │
                 │ ws://localhost:3002
                 │ WebSocket Messages
                 │
┌────────────────▼────────────────────────────────────┐
│  Desktop App (Electron)                             │
│  Headless, runs in background                        │
│  • WebSocket Server ← TO BUILD                      │
│  • Tool Registry                                     │
│  • 28+ Tools (filesystem, system, etc.)             │
└─────────────────────────────────────────────────────┘
```

---

## 🔧 Core Components to Build

### **Desktop App Side (`lea-desktop-app/`)**

1. **Main Process** (`src/main/index.ts`)
   - Electron app initialization
   - Headless operation (no window)
   - System tray icon (optional)

2. **WebSocket Server** (`src/main/websocket-server.ts`)
   - Listens on port 3002
   - Handles browser connections
   - Routes messages to tools

3. **Tool Registry** (`src/main/tool-registry.ts`)
   - Manages all available tools
   - Executes tools with parameters
   - Returns results

4. **Tools** (`src/main/tools/`)
   - `filesystem/` - File operations
   - `system/` - System information
   - `process/` - Process management
   - `shell/` - Command execution

### **Browser App Side (`lea-browser/app/features/lea-tools/`)**

1. **WebSocket Client** (`services/websocket-client.ts`)
   - Connects to `ws://localhost:3002`
   - Sends tool execution requests
   - Receives results

2. **React Hook** (`hooks/useLEAConnection.ts`)
   - Connection state management
   - Tool execution wrapper
   - Auto-reconnect logic

3. **UI Components** (`components/`)
   - `LEAStatusIndicator.tsx` - Connection status
   - `ToolExecutionCard.tsx` - Display tool results
   - `TerminalOutput.tsx` - Show command output

---

## 📝 Message Protocol

### **Browser → Desktop**

```typescript
// Get available tools
{
  type: 'get_tools',
  requestId: 'req_123',
  userId: 'user_abc'
}

// Execute a tool
{
  type: 'tool_execution',
  requestId: 'req_124',
  userId: 'user_abc',
  tool: 'read_file',
  params: {
    path: '~/documents/file.txt'
  }
}

// Health check
{
  type: 'health_check',
  requestId: 'req_125',
  userId: 'user_abc'
}
```

### **Desktop → Browser**

```typescript
// Tool result (success)
{
  type: 'tool_result',
  requestId: 'req_124',
  success: true,
  result: {
    path: '/home/user/documents/file.txt',
    content: 'File contents here...',
    size: 1024,
    lines: 42
  },
  timestamp: 1729512000000
}

// Tool result (error)
{
  type: 'tool_result',
  requestId: 'req_124',
  success: false,
  error: 'File not found: /path/to/file.txt',
  timestamp: 1729512000000
}
```

---

## 🔧 Essential Tools to Implement

### **Priority 1: Core File Operations**

| Tool | Purpose | Params | Example |
|------|---------|--------|---------|
| `read_file` | Read file contents | `path: string` | Read config file |
| `write_file` | Write to file | `path: string, content: string` | Save code file |
| `list_directory` | List files in dir | `path: string` | Show project files |
| `search_files` | Find files by name | `query: string, path: string` | Find Python files |

### **Priority 2: System Information**

| Tool | Purpose | Params | Example |
|------|---------|--------|---------|
| `get_system_info` | OS, CPU, RAM info | None | Check system specs |
| `get_disk_usage` | Disk space | `path?: string` | Check free space |

### **Priority 3: Process Management**

| Tool | Purpose | Params | Example |
|------|---------|--------|---------|
| `list_processes` | Running processes | None | Find running apps |
| `execute_command` | Run shell command | `command: string` | Run npm install |

---

## 💻 Code Templates

### **Desktop: Create a New Tool**

```typescript
// src/main/tools/filesystem/my-tool.ts
import { BaseTool } from '../base-tool'
import { ToolParams } from '../../types/tools'

export class MyTool extends BaseTool {
  name = 'my_tool'
  description = 'What this tool does'
  parameters = {
    myParam: {
      type: 'string' as const,
      description: 'Parameter description',
      required: true
    }
  }

  async executeTool(params: ToolParams): Promise<any> {
    // Implement tool logic here
    const result = doSomething(params.myParam)
    
    return {
      success: true,
      result
    }
  }
}

// Register in tool-registry.ts
import { MyTool } from './tools/filesystem/my-tool'
this.register(new MyTool())
```

### **Browser: Execute a Tool**

```typescript
// In a React component
import { useLEAConnection } from '@/app/features/lea-tools/hooks/useLEAConnection'

export function MyComponent() {
  const { isConnected, executeTool } = useLEAConnection()

  const handleReadFile = async () => {
    try {
      const result = await executeTool('read_file', {
        path: '~/documents/file.txt'
      })
      
      console.log('File contents:', result.content)
    } catch (error) {
      console.error('Failed to read file:', error)
    }
  }

  return (
    <div>
      <button onClick={handleReadFile} disabled={!isConnected}>
        Read File
      </button>
    </div>
  )
}
```

---

## 🧪 Testing Commands

### **Desktop App**

```bash
# Start desktop app in dev mode
cd lea-desktop-app
npm run dev

# Test WebSocket connection
node -e "
const WebSocket = require('ws');
const ws = new WebSocket('ws://localhost:3002');
ws.on('open', () => {
  console.log('✅ Connected');
  ws.send(JSON.stringify({
    type: 'get_tools',
    requestId: 'test1',
    userId: 'test-user'
  }));
});
ws.on('message', (data) => {
  console.log('Response:', JSON.parse(data.toString()));
  ws.close();
});
"

# Build for production
npm run build
```

### **Browser App**

```bash
# Start browser in dev mode
cd lea-browser
npm run dev

# Open browser
# Visit: http://localhost:3000
# Check console for WebSocket connection
```

### **Integration Test**

```bash
# Terminal 1: Start desktop app
cd lea-desktop-app && npm run dev

# Terminal 2: Start browser
cd lea-browser && npm run dev

# Terminal 3: Test from command line
node test-integration.js
```

---

## 🔍 Debugging

### **Desktop App Not Starting**

```bash
# Check if port is already in use
lsof -i :3002

# View logs
tail -f ~/.lea-desktop/logs/app.log

# Run with debug mode
DEBUG=true npm run dev
```

### **Browser Can't Connect**

1. Check desktop app is running: `ps aux | grep electron`
2. Check WebSocket connection: Browser DevTools → Network → WS
3. Check for errors: Browser Console
4. Verify port 3002 is open: `nc -zv localhost 3002`

### **Tool Execution Fails**

1. Check desktop app logs
2. Verify parameters are correct
3. Test tool directly: `node test-tool.js`
4. Check file permissions

---

## 📊 Implementation Checklist

### **Week 1-2: Desktop Foundation**
- [ ] Create `lea-desktop-app` project
- [ ] Set up TypeScript and dependencies
- [ ] Implement main process
- [ ] Create WebSocket server
- [ ] Build message handler
- [ ] Create tool registry
- [ ] Test WebSocket connection

### **Week 3-4: Core Tools**
- [ ] Implement `read_file` tool
- [ ] Implement `write_file` tool
- [ ] Implement `list_directory` tool
- [ ] Implement `search_files` tool
- [ ] Implement `get_system_info` tool
- [ ] Test all tools individually
- [ ] Test tool registry

### **Week 5-6: Browser Integration**
- [ ] Create `lea-tools` feature in browser
- [ ] Implement WebSocket client
- [ ] Create `useLEAConnection` hook
- [ ] Add status indicator component
- [ ] Test browser-to-desktop communication
- [ ] Display tool results in chat

### **Week 7-8: Advanced Features**
- [ ] Implement file indexing service
- [ ] Add smart file search
- [ ] Implement streaming commands
- [ ] Integrate with memory system
- [ ] Add error handling and UX polish
- [ ] Create production build

---

## 🚀 Quick Commands

### **Desktop App**

```bash
# Install
npm install electron ws fast-glob fs-extra systeminformation

# Dev
npm run dev

# Build
npm run build

# Package
npm run package
```

### **Browser App**

```bash
# Create feature
mkdir -p app/features/lea-tools/{components,hooks,services}

# Install (if needed)
npm install

# Dev
npm run dev
```

---

## 📈 Success Criteria

### **Desktop App Working When:**
- ✅ App starts without errors
- ✅ WebSocket server accepts connections
- ✅ At least 4 tools registered and working
- ✅ Health check returns valid data
- ✅ Error messages are helpful

### **Browser Integration Working When:**
- ✅ WebSocket client connects automatically
- ✅ Status indicator shows connection state
- ✅ Tools can be executed from chat
- ✅ Results display in chat interface
- ✅ Auto-reconnect works after disconnect

### **Production Ready When:**
- ✅ All tools working reliably
- ✅ Error handling comprehensive
- ✅ Logging and debugging in place
- ✅ Desktop app installer created
- ✅ User documentation written

---

## 🆘 Common Issues

| Problem | Solution |
|---------|----------|
| Port 3002 already in use | Kill existing process: `lsof -ti:3002 \| xargs kill -9` |
| WebSocket connection refused | Start desktop app first |
| Tool returns "Not authenticated" | Set userId in message |
| File not found errors | Use absolute paths or expand `~` |
| Timeout errors | Increase timeout or check if tool hangs |

---

## 📚 Key Files Reference

### **Desktop App**
- `src/main/index.ts` - Main entry point
- `src/main/websocket-server.ts` - WebSocket server
- `src/main/tool-registry.ts` - Tool management
- `src/main/tools/base-tool.ts` - Base tool class
- `src/main/types/messages.ts` - Message types
- `src/main/types/tools.ts` - Tool types

### **Browser App**
- `app/features/lea-tools/services/websocket-client.ts` - Client
- `app/features/lea-tools/hooks/useLEAConnection.ts` - React hook
- `app/features/lea-tools/components/LEAStatusIndicator.tsx` - UI

---

## 🎯 Next Steps

1. **Read**: `DESKTOP_INTEGRATION_QUICK_START.md`
2. **Create**: `lea-desktop-app` project
3. **Implement**: Phase 1 (Weeks 1-2)
4. **Test**: End-to-end connection
5. **Build**: Core tools (Weeks 3-4)
6. **Integrate**: Browser (Weeks 5-6)
7. **Polish**: Production ready (Weeks 7-8)

---

## ✨ Key Principles

1. **Keep components small** (< 300 lines)
2. **Type everything** (no `any`)
3. **Separate concerns** (UI / Logic / Services)
4. **Test incrementally** (don't wait until the end)
5. **Document as you go** (future you will thank you)

---

**Good luck building! 🚀**

For detailed information, refer to the comprehensive documents:
- `ELECTRON_DESKTOP_AUDIT_REPORT.md`
- `DESKTOP_INTEGRATION_QUICK_START.md`
- `ARCHITECTURE_COMPARISON_SUMMARY.md`

