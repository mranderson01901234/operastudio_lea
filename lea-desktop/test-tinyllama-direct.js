#!/usr/bin/env node

/**
 * Direct TinyLlama Test
 * Test different prompt formats to see what works
 */

const path = require('path')
const os = require('os')

async function testTinyLlama() {
  console.log('🔧 Loading node-llama-cpp...')
  const llamaModule = await import('node-llama-cpp')
  
  console.log('✅ Loaded')
  console.log('📦 Getting Llama instance...')
  const llama = await llamaModule.getLlama()
  
  const modelPath = path.join(os.homedir(), '.config/Electron/models/tinyllama-lea-q4.gguf')
  console.log('📂 Loading model from:', modelPath)
  
  const model = await llama.loadModel({ modelPath })
  console.log('✅ Model loaded')
  
  const context = await model.createContext({ contextSize: 2048 })
  const sequence = context.getSequence()
  const session = new llamaModule.LlamaChatSession({ contextSequence: sequence })
  
  console.log('✅ Session ready\n')
  console.log('='  .repeat(60))
  
  // Test 1: Simple prompt
  console.log('\n📝 TEST 1: Simple instruction')
  console.log('Prompt: "Convert to tool call: list my downloads folder"')
  const result1 = await session.prompt('Convert to tool call: list my downloads folder', {
    temperature: 0.1,
    maxTokens: 100
  })
  console.log('Output:', result1)
  console.log('='  .repeat(60))
  
  // Test 2: With examples
  console.log('\n📝 TEST 2: With few-shot examples')
  const prompt2 = `Examples:
Input: list downloads
Output: list_directory ~/Downloads

Input: read file test.txt
Output: read_file ~/test.txt

Now convert:
Input: list my downloads folder
Output:`
  
  const result2 = await session.prompt(prompt2, {
    temperature: 0.1,
    maxTokens: 50
  })
  console.log('Output:', result2)
  console.log('='  .repeat(60))
  
  // Test 3: JSON format
  console.log('\n📝 TEST 3: Direct JSON request')
  const prompt3 = `User request: list my downloads folder
Tool call (JSON):`
  
  const result3 = await session.prompt(prompt3, {
    temperature: 0.1,
    maxTokens: 50
  })
  console.log('Output:', result3)
  console.log('='  .repeat(60))
  
  console.log('\n✅ Testing complete')
  process.exit(0)
}

testTinyLlama().catch(err => {
  console.error('❌ Error:', err)
  process.exit(1)
})

