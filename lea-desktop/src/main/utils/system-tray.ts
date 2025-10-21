/**
 * System Tray Management
 */

import { Tray, Menu, nativeImage, app } from 'electron'
import path from 'path'
import { Logger } from './logger'

export class SystemTray {
  private tray: Tray | null = null
  private logger: Logger

  constructor(logger: Logger) {
    this.logger = logger
  }

  async create(): Promise<void> {
    try {
      // Create tray icon (use a simple built-in icon for now)
      // In production, use proper icon files from assets
      const icon = nativeImage.createEmpty()
      this.tray = new Tray(icon)

      this.tray.setToolTip('LEA Desktop - Local Environment Assistant')

      const contextMenu = Menu.buildFromTemplate([
        {
          label: 'LEA Desktop',
          enabled: false
        },
        {
          type: 'separator'
        },
        {
          label: '✅ Running',
          enabled: false
        },
        {
          type: 'separator'
        },
        {
          label: 'Open Settings',
          click: () => this.openSettings()
        },
        {
          type: 'separator'
        },
        {
          label: 'Quit LEA',
          click: () => this.quit()
        }
      ])

      this.tray.setContextMenu(contextMenu)
      this.logger.info('✅ System tray created')
    } catch (error) {
      this.logger.warn('⚠️ Could not create system tray:', error)
    }
  }

  private openSettings(): void {
    // Open browser to web app settings
    const { shell } = require('electron')
    shell.openExternal('http://localhost:3000/settings')
  }

  private quit(): void {
    app.quit()
  }

  destroy(): void {
    if (this.tray) {
      this.tray.destroy()
      this.tray = null
    }
  }
}

