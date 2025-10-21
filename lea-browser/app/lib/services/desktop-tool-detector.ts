/**
 * Desktop Tool Detector
 * Simple pattern matching to detect if a message needs desktop tools
 */

export interface ToolIntent {
  usesDesktop: boolean
  tool?: string
  confidence: number
}

export function detectToolIntent(message: string): ToolIntent {
  const lower = message.toLowerCase()

  // File reading patterns
  if (
    /\b(read|show|display|open|cat|view)\b.*\b(file|document|txt|pdf)\b/.test(lower) ||
    /\bfile\b.*\b(read|show|display|open)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'read_file', confidence: 0.9 }
  }

  // Directory listing patterns
  if (
    /\b(list|show|display|ls)\b.*\b(directory|folder|dir|files)\b/.test(lower) ||
    /\b(directory|folder|dir)\b.*\b(list|show|display|contents)\b/.test(lower) ||
    /\bmy\s+(downloads|documents|desktop|pictures)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'list_directory', confidence: 0.9 }
  }

  // File writing patterns (CHECK BEFORE READ!)
  if (
    /\b(write|save|create|make)\b.*\b(file|to file|\.txt)\b/.test(lower) ||
    /\bfile\b.*\b(write|save|create)\b/.test(lower) ||
    /\b(with content|containing|text to)\b/.test(lower) ||
    /\bto\b.*\bfile\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'write_file', confidence: 0.9 }
  }

  // Command execution patterns (MORE PERMISSIVE)
  if (
    /\b(run|execute|exec)\b/.test(lower) ||  // Just "run", "execute", or "exec"
    /\bcommand\b/.test(lower)                 // Or contains "command"
  ) {
    return { usesDesktop: true, tool: 'execute_command', confidence: 0.85 }
  }

  // System info patterns
  if (
    /\b(system|computer|machine|hardware)\b.*\b(info|information|specs|details)\b/.test(lower) ||
    /what\s+(system|os|operating system)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'get_system_info', confidence: 0.8 }
  }

  // File search patterns (Phase 1)
  if (
    /\b(find|search|locate)\b.*\b(files?|folders?|directories)\b/.test(lower) ||
    /\b(files?|folders?|directories)\b.*\b(named|called|matching)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'search_files', confidence: 0.9 }
  }

  // Content search patterns (Phase 1)
  if (
    /\b(grep|search)\b.*\b(for|in)\b.*\b(text|content|string)\b/.test(lower) ||
    /\b(search|find)\b.*\b(text|content)\b.*\b(in|within)\b.*\b(files?)\b/.test(lower) ||
    /\bsearch\b.*\b(inside|within)\b.*\b(files?)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'grep_files', confidence: 0.9 }
  }

  // File copy patterns (Phase 1)
  if (
    /\b(copy|duplicate)\b.*\b(file|folder|directory)\b/.test(lower) ||
    /\b(copy|duplicate)\b.*\b(to|into)\b/.test(lower) ||
    /\b(make\s+a\s+copy|backup)\b.*\b(of)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'copy_file', confidence: 0.9 }
  }

  // File move/rename patterns (Phase 1)
  if (
    /\b(move|rename|relocate)\b.*\b(file|folder|directory)\b/.test(lower) ||
    /\b(move|rename)\b.*\b(to|into)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'move_file', confidence: 0.9 }
  }

  // File delete patterns (Phase 1)
  if (
    /\b(delete|remove|trash)\b.*\b(file|folder|directory)\b/.test(lower) ||
    /\b(delete|remove)\b.*\b(this|that|the)\b.*\b(file|folder)\b/.test(lower) ||
    /\b(clean\s+up|cleanup)\b.*\b(files?|folders?)\b/.test(lower)
  ) {
    return { usesDesktop: true, tool: 'delete_file', confidence: 0.9 }
  }

  // No desktop tool detected
  return { usesDesktop: false, confidence: 0.0 }
}

