# Race Condition: Duplicate Messages

## Problem
Commands work but show "can't perform task" message first, then correct output appears.

## Likely Causes

### 1. Streaming API Being Called in Parallel
The desktop tool detection might not be working properly, causing BOTH:
- Desktop execution (slow, 1.5s)
- GPT/Claude API call (fast, responds with "I can't perform that")

### 2. Error Message from Streaming Indicator
The streaming dots might timeout and show an error before desktop responds.

### 3. Tool Detection False Negative
`detectToolIntent()` might not be detecting desktop tools correctly, causing fallback to GPT.

## Debug Steps

Open browser console (F12) and run a command, look for:
```
[useChat] Routing to desktop tool: xxx
```

If you DON'T see this, then tool detection is failing and it's calling GPT instead!

## Quick Fix

Add more console logging to see what's happening:

In browser console, paste:
```javascript
// Override console to see all messages
const originalLog = console.log;
console.log = function(...args) {
  if (args[0]?.includes?.('[useChat]') || args[0]?.includes?.('[Desktop')) {
    originalLog.apply(console, ['🔍', ...args]);
  }
  originalLog.apply(console, args);
};
```

Then try a command and paste the console output here.

