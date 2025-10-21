# LEA Desktop Test Commands

**Test at**: http://localhost:3001  
**Watch logs**: `tail -f /tmp/lea-llama-only.log`

---

## 🧪 **Test Suite**

### **1. Directory Listing (Primary Use Case)**

```
list my downloads folder
```
**Expected**: 📁 List of files, "✨ Executed via LEA Desktop..."  
**Router**: TinyLlama (TEST MODE)  
**Time**: ~80ms first time, ~50ms after

```
show my desktop files
```
**Expected**: 📁 List of Desktop contents  
**Router**: TinyLlama

```
list my documents folder
```
**Expected**: 📁 List of Documents  
**Router**: TinyLlama

---

### **2. File Reading**

```
read file ~/Downloads/tinyllama-lea-q4.gguf
```
**Expected**: 📄 File info (will show first 1000 chars)  
**Note**: This is a binary file, might show garbled text

```
read file ~/test-output.txt
```
**Expected**: 📄 File contents (if file exists)

---

### **3. System Information**

```
show system information
```
**Expected**: OS, CPU, memory, disk info  
**Router**: TinyLlama  
**Time**: ~2 seconds (tool takes time to gather system info)

```
what system am I running on
```
**Expected**: Same as above

```
get my computer specs
```
**Expected**: Detailed system information

---

### **4. File Writing**

```
write file ~/test-llama.txt with content Hello from TinyLlama!
```
**Expected**: File created, shows bytes written  
**Router**: TinyLlama + rule-based params

```
create file ~/Downloads/my-test-note.txt with content Testing LEA Desktop integration
```
**Expected**: File created in Downloads

---

### **5. Command Execution**

```
run command echo "Hello from LEA Desktop"
```
**Expected**: Command output: "Hello from LEA Desktop"  
**Router**: TinyLlama

```
execute command pwd
```
**Expected**: Shows current working directory

```
run command ls -la ~/Downloads
```
**Expected**: Directory listing via command line

---

### **6. Vague Queries (Force TinyLlama)**

```
help me with files
```
**Expected**: Might not match well, will try TinyLlama

```
show me stuff
```
**Expected**: TinyLlama will attempt to classify

```
my folders please
```
**Expected**: TinyLlama classification

```
what's in my computer
```
**Expected**: Might match get_system_info

---

## 📊 **What to Watch For**

### **In Browser Chat:**
- ✅ Response should end with: `*✨ Executed via LEA Desktop (local) in XXms*`
- ✅ Should show actual file/folder contents
- ✅ Fast response (< 1 second)

### **In Desktop Logs:**

**Rule-Based (if confidence > 0.85):**
```
[HybridRouter] ✅ High confidence rule match (0.9)
[Tool-XXX] ✅ Completed in 3-7ms
```

**TinyLlama (TEST MODE - all queries):**
```
[HybridRouter] 🧪 TEST MODE: forcing TinyLlama
[HybridRouter] 🤖 Using TinyLlama for tool classification...
[LLMRouter] 🤖 Running inference...
[LLMRouter] ⚡ Inference completed in 78ms  ← Key metric!
[LLMRouter] 📝 Raw output: {"tool": "XXX", "params": {...}}
[LLMRouter] 📋 Extracted JSON: ...
[LLMRouter] 🎯 TinyLlama classified: XXX
[HybridRouter] 📋 TinyLlama params empty, extracting with rule-based...
[HybridRouter] ✅ Using rule-based params: {"path": "..."}
[Tool-XXX] ✅ Completed in 3ms
```

---

## 🎯 **Expected Results**

| Query | Router | Inference | Tool Exec | Total |
|-------|--------|-----------|-----------|-------|
| "list downloads" | TinyLlama | 50-100ms | 3ms | ~53-103ms |
| "show system" | TinyLlama | 50-100ms | 2000ms | ~2050ms |
| "read file X" | TinyLlama | 50-100ms | 5ms | ~55-105ms |
| "write file X" | TinyLlama | 50-100ms | 10ms | ~60-110ms |

**First query after restart**: Might be slower (up to 5 seconds for context warming)  
**Subsequent queries**: Should be 50-100ms consistently

---

## 🔍 **Troubleshooting**

### **If TinyLlama returns wrong tool:**
- Model misclassified
- Check: `[LLMRouter] 🎯 Detected tool: XXX`
- Solution: Improve training data

### **If params are empty:**
- Model didn't extract params (expected - it wasn't trained for this)
- Check: `[HybridRouter] 📋 TinyLlama params empty`
- Solution: Hybrid router fills them with rule-based ✅

### **If execution fails:**
- Path might be wrong
- Check: `[Tool-XXX] 📍 Expanded path: ...`
- Check: `[Tool-XXX] 📍 Path exists check: true/false`

---

## 🚀 **Start Testing!**

1. **Open**: http://localhost:3001
2. **Run**: `tail -f /tmp/lea-llama-only.log` (in terminal)
3. **Try** each command above
4. **Watch** both browser and logs

**Report back with what you see!** 🔬


