#!/usr/bin/env node

/**
 * Test what your TinyLlama model was actually trained for
 */

const path = require('path')
const os = require('os')

async function testModelTraining() {
  const llamaModule = await import('node-llama-cpp')
  const llama = await llamaModule.getLlama()
  const modelPath = path.join(os.homedir(), '.config/Electron/models/tinyllama-lea-q4.gguf')
  const model = await llama.loadModel({ modelPath })
  const context = await model.createContext({ contextSize: 2048 })
  const sequence = context.getSequence()
  const session = new llamaModule.LlamaChatSession({ contextSequence: sequence })
  
  console.log('Testing different prompt formats...\n')
  
  // Test 1: Maybe it expects a specific format from training
  console.log('TEST 1: Question format')
  const t1 = await session.prompt('What tool should I use to list my downloads folder?', {
    temperature: 0.1,
    maxTokens: 50,
    stopStrings: ['\n\n']
  })
  console.log('Output:', t1.substring(0, 200))
  console.log('')
  
  // Test 2: Direct command
  console.log('TEST 2: Direct command')
  const t2 = await session.prompt('list downloads folder', {
    temperature: 0.1,
    maxTokens: 50,
    stopStrings: ['\n\n']
  })
  console.log('Output:', t2.substring(0, 200))
  console.log('')
  
  // Test 3: Chat format
  console.log('TEST 3: Chat format')
  const t3 = await session.prompt('User: list my downloads folder\nAssistant:', {
    temperature: 0.1,
    maxTokens: 50,
    stopStrings: ['\n']
  })
  console.log('Output:', t3.substring(0, 200))
  console.log('')
  
  // Test 4: Instruct format
  console.log('TEST 4: Instruct format')
  const t4 = await session.prompt('<|im_start|>user\nlist my downloads folder<|im_end|>\n<|im_start|>assistant\n', {
    temperature: 0.1,
    maxTokens: 50,
    stopStrings: ['<|im_end|>']
  })
  console.log('Output:', t4.substring(0, 200))
  console.log('')
  
  // Test 5: Simple completion
  console.log('TEST 5: Simple completion')
  const t5 = await session.prompt('Task: list downloads\nTool:', {
    temperature: 0.1,
    maxTokens: 30,
    stopStrings: ['\n']
  })
  console.log('Output:', t5.substring(0, 200))
  
  process.exit(0)
}

testModelTraining().catch(err => {
  console.error('Error:', err)
  process.exit(1)
})

