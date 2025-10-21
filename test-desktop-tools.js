#!/usr/bin/env node

const WebSocket = require('ws')
const fs = require('fs')
const os = require('os')

const token = fs.readFileSync(os.homedir() + '/.config/Electron/.lea-token', 'utf-8').trim()

console.log('🔐 Token:', token.substring(0, 16) + '...')
console.log('🔌 Connecting to ws://localhost:3002...')

const ws = new WebSocket(`ws://localhost:3002?token=${token}`)

ws.on('open', () => {
  console.log('✅ Connected to LEA Desktop!\n')
  
  // Test 1: List Downloads
  console.log('📋 Test 1: List Downloads folder')
  ws.send(JSON.stringify({
    type: 'tool_request',
    requestId: 'test-1',
    message: 'list my downloads folder'
  }))
})

ws.on('message', (data) => {
  const response = JSON.parse(data.toString())
  
  if (response.type === 'welcome') {
    console.log('👋 Welcome message:', response.data.message)
    console.log('🔧 Available tools:', response.data.tools.map(t => t.name).join(', '))
    return
  }
  
  console.log('\n📨 Response:', JSON.stringify(response, null, 2))
  
  if (response.success) {
    console.log('✅ SUCCESS!')
    if (response.data && response.data.items) {
      console.log(`📁 Found ${response.data.totalItems} items in ${response.data.path}`)
      console.log('\nFirst 5 items:')
      response.data.items.slice(0, 5).forEach(item => {
        const icon = item.type === 'directory' ? '📁' : '📄'
        console.log(`  ${icon} ${item.name} (${(item.size / 1024).toFixed(1)}KB)`)
      })
    }
  } else {
    console.log('❌ FAILED:', response.error)
  }
  
  ws.close()
})

ws.on('error', (error) => {
  console.error('❌ WebSocket error:', error.message)
  process.exit(1)
})

ws.on('close', () => {
  console.log('\n🔌 Disconnected')
  process.exit(0)
})

// Timeout after 10 seconds
setTimeout(() => {
  console.error('\n❌ Test timed out')
  ws.close()
  process.exit(1)
}, 10000)

