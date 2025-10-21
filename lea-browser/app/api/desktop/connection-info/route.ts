/**
 * Server-side API to get desktop connection info
 * This reads from the file system (can't be done client-side)
 */

import { NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'

interface ConnectionInfo {
  wsPort: number
  httpPort: number
  tokenPath: string
  created: string
}

function getConfigPath(): string {
  const home = os.homedir()
  
  if (process.platform === 'win32') {
    return path.join(process.env.APPDATA || home, 'Electron')
  } else if (process.platform === 'darwin') {
    return path.join(home, 'Library', 'Application Support', 'Electron')
  } else {
    // Linux
    return path.join(home, '.config', 'Electron')
  }
}

export async function GET() {
  try {
    const configPath = getConfigPath()
    const infoPath = path.join(configPath, 'connection-info.json')
    
    // Read connection info
    const infoContent = await fs.readFile(infoPath, 'utf-8')
    const info: ConnectionInfo = JSON.parse(infoContent)
    
    // Read token from specified path
    const token = await fs.readFile(info.tokenPath, 'utf-8')
    
    return NextResponse.json({
      port: info.wsPort,
      token: token.trim(),
      configPath
    })
  } catch (error) {
    console.error('[Desktop API] Failed to get connection info:', error)
    return NextResponse.json(
      { error: 'Desktop not found or not configured' },
      { status: 404 }
    )
  }
}

