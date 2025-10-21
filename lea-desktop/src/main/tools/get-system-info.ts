/**
 * Get System Info Tool
 * Retrieves system information
 */

import * as os from 'os'
import { BaseTool } from './base-tool'
import { ToolParams } from '../types'
import * as si from 'systeminformation'

export class GetSystemInfoTool extends BaseTool {
  name = 'get_system_info'
  description = 'Get system information (OS, CPU, memory, disk)'
  parameters = {
    detailed: {
      type: 'boolean' as const,
      description: 'Include detailed information',
      required: false,
      default: false
    }
  }

  async executeTool(params: ToolParams): Promise<any> {
    const { detailed = false } = params

    // Basic information (always included)
    const basic = {
      platform: os.platform(),
      type: os.type(),
      release: os.release(),
      arch: os.arch(),
      hostname: os.hostname(),
      uptime: os.uptime(),
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      cpus: os.cpus().length,
      homeDirectory: os.homedir(),
      tmpDirectory: os.tmpdir()
    }

    if (!detailed) {
      return basic
    }

    // Detailed information (using systeminformation)
    try {
      const [cpu, mem, disk, network] = await Promise.all([
        si.cpu(),
        si.mem(),
        si.fsSize(),
        si.networkInterfaces()
      ])

      return {
        ...basic,
        cpu: {
          manufacturer: cpu.manufacturer,
          brand: cpu.brand,
          speed: cpu.speed,
          cores: cpu.cores,
          physicalCores: cpu.physicalCores
        },
        memory: {
          total: mem.total,
          free: mem.free,
          used: mem.used,
          active: mem.active,
          available: mem.available
        },
        disks: disk.map(d => ({
          fs: d.fs,
          type: d.type,
          size: d.size,
          used: d.used,
          available: d.available,
          use: d.use,
          mount: d.mount
        })),
        network: network.map(n => ({
          iface: n.iface,
          ip4: n.ip4,
          ip6: n.ip6,
          mac: n.mac,
          internal: n.internal
        }))
      }
    } catch (error) {
      // If detailed info fails, return basic info
      this.logger.warn('Could not get detailed system info:', error)
      return basic
    }
  }
}

