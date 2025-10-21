/**
 * Query Classification Service
 * Determines if a query needs web search, documents, or just LLM
 */

/**
 * Check if query is asking for current/recent information
 */
function needsCurrentInfo(query: string): boolean {
  const currentPatterns = [
    /\b(latest|recent|current|today|this week|this month|2024|2025)\b/i,
    /\b(now|nowadays|currently|right now)\b/i,
    /\b(what'?s new|what'?s happening|trending)\b/i,
    /\b(breaking|news|update)\b/i,
  ];

  return currentPatterns.some((pattern) => pattern.test(query));
}

/**
 * Check if query is asking for factual information
 */
function needsFactualInfo(query: string): boolean {
  const factualPatterns = [
    /^(what|who|when|where|how|why|which)/i,
    /\b(explain|define|describe|tell me about)\b/i,
    /\b(information|facts|details|statistics)\b/i,
    /\b(search|find|look up|look for)\b/i,
  ];

  return factualPatterns.some((pattern) => pattern.test(query));
}

/**
 * Check if query explicitly requests web search
 */
function explicitlyRequestsSearch(query: string): boolean {
  const searchPatterns = [
    /\b(search|google|look up|find on the (web|internet))\b/i,
    /\b(browse|web search|online)\b/i,
    /\b(check (the )?(web|internet|online))\b/i,
    /\b(can you|could you|please|would you).*(search|look up|find|google)\b/i, // NEW: "can you search..."
    /\b(search the (web|internet)|web search)\b/i, // NEW: "search the web"
  ];

  return searchPatterns.some((pattern) => pattern.test(query));
}

/**
 * Check if query is about shopping/products
 */
function isShoppingQuery(query: string): boolean {
  const shoppingPatterns = [
    /\b(buy|purchase|shop|price|cost|deal)\b/i,
    /\b(product|item|store|amazon|ebay)\b/i,
    /\b(review|compare|best|top rated)\b/i,
  ];

  return shoppingPatterns.some((pattern) => pattern.test(query));
}

/**
 * Check if query is about news/events
 */
function isNewsQuery(query: string): boolean {
  const newsPatterns = [
    /\b(news|article|report|announcement)\b/i,
    /\b(event|happening|occurred|happened)\b/i,
    /\b(press release|media|journalist)\b/i,
  ];

  return newsPatterns.some((pattern) => pattern.test(query));
}

/**
 * Check if query is conversational (doesn't need web search)
 */
function isConversational(query: string): boolean {
  const conversationalPatterns = [
    /^(hi|hello|hey|greetings|good morning|good afternoon|good evening)$/i,
    /^(thanks|thank you|appreciate|thx)$/i,
    /^(yes|no|okay|ok|sure|i see|got it|alright)$/i,
  ];

  // Only match very short, simple queries
  if (query.length < 15) {
    return conversationalPatterns.some((pattern) => pattern.test(query));
  }

  return false;
}

/**
 * Check if query mentions documents/files
 */
function mentionsDocuments(query: string): boolean {
  const documentPatterns = [
    /\b(document|file|pdf|doc|text)\b/i,
    /\b(upload|attachment|attached)\b/i,
    /\b(in (the|my) (document|file))\b/i,
  ];

  return documentPatterns.some((pattern) => pattern.test(query));
}

/**
 * Check if query is a desktop tool operation
 * These queries should NOT trigger web search
 */
function isDesktopToolQuery(query: string): boolean {
  const desktopToolPatterns = [
    // File search patterns
    /\b(find|search|locate)\b.*\b(files?|folders?|directories)\b/i,
    /\b(files?|folders?|directories)\b.*\b(named|called|matching)\b/i,
    
    // Content search patterns
    /\b(grep|search)\b.*\b(for|in)\b.*\b(text|content|string)\b/i,
    /\b(search|find)\b.*\b(text|content)\b.*\b(in|within)\b.*\b(files?)\b/i,
    
    // File operations patterns
    /\b(copy|move|rename|delete|remove)\b.*\b(file|folder|directory)\b/i,
    
    // System info patterns
    /\b(system|computer)\b.*\b(info|information|specs)\b/i,
    
    // Command execution patterns
    /\b(run|execute|exec)\b.*\b(command|script)\b/i,
    
    // Directory listing patterns
    /\b(list|show|display)\b.*\b(files?|folder|directory|downloads|documents)\b/i,
  ];

  return desktopToolPatterns.some((pattern) => pattern.test(query));
}

/**
 * Main classification function
 */
export interface QueryClassification {
  useWebSearch: boolean;
  useDocuments: boolean;
  confidence: number;
  reasoning: string;
  queryType: 'factual' | 'current' | 'conversational' | 'shopping' | 'news' | 'general';
}

export function classifyQuery(
  query: string,
  hasAttachments: boolean = false
): QueryClassification {
  const trimmedQuery = query.trim().toLowerCase();

  // Check for desktop tool operations FIRST (before web search)
  if (isDesktopToolQuery(trimmedQuery)) {
    return {
      useWebSearch: false,
      useDocuments: false,
      confidence: 0.95,
      reasoning: 'Desktop tool operation - will be handled by LEA Desktop',
      queryType: 'general',
    };
  }

  // If user uploaded documents, prioritize document search
  if (hasAttachments || mentionsDocuments(trimmedQuery)) {
    return {
      useWebSearch: false,
      useDocuments: true,
      confidence: 0.95,
      reasoning: 'Query mentions or has document attachments',
      queryType: 'general',
    };
  }

  // If explicitly requests search, use web search
  if (explicitlyRequestsSearch(trimmedQuery)) {
    return {
      useWebSearch: true,
      useDocuments: false,
      confidence: 0.98,
      reasoning: 'Query explicitly requests web search',
      queryType: 'general',
    };
  }

  // If conversational/greeting, skip web search
  if (isConversational(trimmedQuery)) {
    return {
      useWebSearch: false,
      useDocuments: false,
      confidence: 0.9,
      reasoning: 'Conversational query - LLM can handle directly',
      queryType: 'conversational',
    };
  }

  // Check for current information needs
  if (needsCurrentInfo(trimmedQuery)) {
    return {
      useWebSearch: true,
      useDocuments: false,
      confidence: 0.92,
      reasoning: 'Query asks for current/recent information',
      queryType: 'current',
    };
  }

  // Check for news queries
  if (isNewsQuery(trimmedQuery)) {
    return {
      useWebSearch: true,
      useDocuments: false,
      confidence: 0.88,
      reasoning: 'News-related query',
      queryType: 'news',
    };
  }

  // Check for shopping queries
  if (isShoppingQuery(trimmedQuery)) {
    return {
      useWebSearch: true,
      useDocuments: false,
      confidence: 0.85,
      reasoning: 'Shopping/product query',
      queryType: 'shopping',
    };
  }

  // Check for factual information needs
  if (needsFactualInfo(trimmedQuery)) {
    return {
      useWebSearch: true,
      useDocuments: false,
      confidence: 0.85,
      reasoning: 'Factual information query',
      queryType: 'factual',
    };
  }

  // Default: USE web search for most queries
  // Only skip for very simple/short queries
  if (trimmedQuery.length > 15) {
    return {
      useWebSearch: true,
      useDocuments: false,
      confidence: 0.70,
      reasoning: 'General query - using web search for up-to-date information',
      queryType: 'general',
    };
  }

  // Very short queries: skip web search
  return {
    useWebSearch: false,
    useDocuments: false,
    confidence: 0.8,
    reasoning: 'Very short query - LLM knowledge is sufficient',
    queryType: 'general',
  };
}

/**
 * Helper to decide if web search should be used
 */
export function shouldUseWebSearch(query: string, hasAttachments: boolean = false): boolean {
  const classification = classifyQuery(query, hasAttachments);
  return classification.useWebSearch && classification.confidence > 0.7;
}

