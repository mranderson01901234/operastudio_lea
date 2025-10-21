#!/usr/bin/env node

const path = require('path')
const os = require('os')

async function testLlamaLoad() {
  try {
    console.log('Step 1: Importing node-llama-cpp...')
    const llama = await import('node-llama-cpp')
    console.log('✅ Import successful')
    console.log('Available:', Object.keys(llama).slice(0, 10).join(', '))

    console.log('\nStep 2: Getting Llama instance...')
    const llamaInstance = await llama.getLlama()
    console.log('✅ Llama instance created')

    const modelPath = path.join(os.homedir(), '.config/Electron/models/tinyllama-lea-q4.gguf')
    console.log('\nStep 3: Loading model from:', modelPath)
    console.log('Model exists:', require('fs').existsSync(modelPath))
    
    const model = await llamaInstance.loadModel({
      modelPath: modelPath
    })
    console.log('✅ Model loaded!')

    console.log('\nStep 4: Creating context...')
    const context = await model.createContext()
    console.log('✅ Context created!')

    console.log('\nStep 5: Creating session...')
    const sequence = context.getSequence()
    const session = new llama.LlamaChatSession({
      contextSequence: sequence
    })
    console.log('✅ Session created!')

    console.log('\nStep 6: Testing inference...')
    const result = await session.prompt('Hello, respond with just "Hi"')
    console.log('✅ Inference result:', result.substring(0, 100))

    console.log('\n🎉 SUCCESS! TinyLlama is working!')
    process.exit(0)

  } catch (error) {
    console.error('\n❌ Error:', error)
    console.error('Message:', error.message)
    console.error('Stack:', error.stack)
    process.exit(1)
  }
}

testLlamaLoad()

