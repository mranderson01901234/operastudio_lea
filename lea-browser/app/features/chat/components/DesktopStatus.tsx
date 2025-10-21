'use client'

import { useEffect, useState } from 'react'

export function DesktopStatus() {
  const [status, setStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking')
  const [connectionInfo, setConnectionInfo] = useState<{ port: number; token: string } | null>(null)

  useEffect(() => {
    const checkConnection = async () => {
      try {
        // Check if desktop app is running
        const response = await fetch('http://localhost:3003/health', {
          method: 'GET',
          signal: AbortSignal.timeout(1000)
        })

        if (response.status === 426) {
          setStatus('connected')
          
          // Try to get connection info (only works on server side)
          try {
            const tokenResponse = await fetch('/api/desktop/connection-info')
            if (tokenResponse.ok) {
              const info = await tokenResponse.json()
              setConnectionInfo(info)
            }
          } catch (e) {
            // Ignore - not critical
          }
        } else {
          setStatus('disconnected')
        }
      } catch (error) {
        setStatus('disconnected')
      }
    }

    checkConnection()

    // Check every 10 seconds
    const interval = setInterval(checkConnection, 10000)
    return () => clearInterval(interval)
  }, [])

  if (status === 'checking') {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
        <div className="animate-pulse h-2 w-2 rounded-full bg-yellow-500" />
        <span>Checking desktop connection...</span>
      </div>
    )
  }

  if (status === 'connected') {
    return (
      <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
        <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
        <span>Desktop connected</span>
        {connectionInfo && (
          <span className="text-xs text-gray-500">
            (ws://localhost:{connectionInfo.port})
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-500">
      <div className="h-2 w-2 rounded-full bg-gray-400" />
      <span>Desktop not running</span>
      <a 
        href="https://github.com/daniel/Opera_LEA/releases" 
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-500 hover:underline ml-2 text-xs"
      >
        Download LEA Desktop
      </a>
    </div>
  )
}

