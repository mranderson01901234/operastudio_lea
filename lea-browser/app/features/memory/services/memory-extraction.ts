import prisma from '../../../lib/database/prisma';

// FIX #7: Prevent race conditions in memory extraction
const extractionLocks = new Map<string, boolean>();

export interface QualityAnalysis {
  shouldExtract: boolean;
  qualityScore: number;
  reasons: string[];
  hasPII: boolean;
  piiDetected: string[];
}

export interface ExtractedMemory {
  summary: string;
  keyTopics: string[];
  importantDecisions: string[];
  userPreferences: string[];
  fileReferences: string[];
  technicalConcepts: string[];
}

export interface MemoryExtractionRequest {
  conversationId: string;
  userId: string;
  messages: Array<{
    role: string;
    content: string;
  }>;
}

export interface MemoryExtractionResult {
  success: boolean;
  memories: ExtractedMemory[];
  qualityAnalysis: QualityAnalysis;
  error?: string;
}

// FIX #7: PII Detection patterns
const PII_PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  phone: /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
  ipAddress: /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g,
  apiKey: /\b(sk-|AIza|AKIA|ya29)[A-Za-z0-9_-]{20,}\b/g,
};

function detectPII(text: string): { hasPII: boolean; detected: string[] } {
  const detected: string[] = [];
  
  for (const [type, pattern] of Object.entries(PII_PATTERNS)) {
    if (pattern.test(text)) {
      detected.push(type);
    }
  }
  
  return {
    hasPII: detected.length > 0,
    detected
  };
}

function analyzeConversationQuality(messages: Array<{ role: string; content: string }>): QualityAnalysis {
  const contentLength = messages.reduce((sum, m) => sum + m.content.length, 0);
  const hasTechnicalTerms = messages.some(m => 
    /\b(code|function|api|database|server|algorithm|framework|library|package|npm|git|docker|kubernetes)\b/i.test(m.content)
  );
  const hasQuestions = messages.some(m => m.role === 'user' && m.content.includes('?'));
  const hasLongResponses = messages.some(m => m.content.length > 200);
  const messageCount = messages.length;
  
  let qualityScore = 0;
  let reasons: string[] = [];
  
  // Content length scoring
  if (contentLength > 500) {
    qualityScore += 0.3;
    reasons.push('Substantial content');
  } else if (contentLength > 200) {
    qualityScore += 0.2;
    reasons.push('Moderate content');
  } else {
    reasons.push('Minimal content');
  }
  
  // Technical content scoring
  if (hasTechnicalTerms) {
    qualityScore += 0.3;
    reasons.push('Technical discussion');
  }
  
  // Interactive content scoring
  if (hasQuestions) {
    qualityScore += 0.2;
    reasons.push('Contains questions');
  }
  
  // Response quality scoring
  if (hasLongResponses) {
    qualityScore += 0.1;
    reasons.push('Detailed responses');
  }
  
  // Message count scoring
  if (messageCount >= 6) {
    qualityScore += 0.1;
    reasons.push('Extended conversation');
  } else if (messageCount >= 4) {
    qualityScore += 0.05;
    reasons.push('Multi-turn conversation');
  }
  
  // PII detection
  const conversationText = messages.map(m => m.content).join(' ');
  const piiCheck = detectPII(conversationText);
  
  const shouldExtract = qualityScore >= 0.3 && !piiCheck.hasPII;
  
  if (!shouldExtract) {
    if (qualityScore < 0.3) {
      reasons.push('Quality score too low');
    }
    if (piiCheck.hasPII) {
      reasons.push(`PII detected: ${piiCheck.detected.join(', ')}`);
    }
  }
  
  return {
    shouldExtract,
    qualityScore,
    reasons,
    hasPII: piiCheck.hasPII,
    piiDetected: piiCheck.detected
  };
}

export async function triggerMemoryExtraction(conversationId: string): Promise<void> {
  // FIX #7: Check if extraction already in progress
  if (extractionLocks.get(conversationId)) {
    console.log(`[Memory] Extraction already in progress for ${conversationId}`);
    return;
  }
  
  extractionLocks.set(conversationId, true);
  
  try {
    await extractMemoriesFromConversation(conversationId);
  } finally {
    extractionLocks.delete(conversationId);
  }
}

async function extractMemoriesFromConversation(conversationId: string): Promise<void> {
  try {
    // Get conversation with messages
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        },
        user: {
          include: { settings: true }
        }
      }
    });
    
    if (!conversation || !conversation.user.settings?.memoryEnabled) {
      return;
    }
    
    // Analyze conversation quality
    const qualityAnalysis = analyzeConversationQuality(
      conversation.messages.map(m => ({ role: m.role, content: m.content }))
    );
    
    console.log(`[Memory] Quality analysis for ${conversationId}:`, {
      shouldExtract: qualityAnalysis.shouldExtract,
      qualityScore: qualityAnalysis.qualityScore,
      reasons: qualityAnalysis.reasons
    });
    
    if (!qualityAnalysis.shouldExtract) {
      return;
    }
    
    // Extract memories using LLM
    const extractionService = new MemoryExtractionService();
    const result = await extractionService.extractMemories({
      conversationId,
      userId: conversation.userId,
      messages: conversation.messages.map(m => ({ role: m.role, content: m.content }))
    });
    
    if (result.success && result.memories.length > 0) {
      await storeExtractedMemories(conversation.userId, conversationId, result.memories);
      console.log(`[Memory] Extracted ${result.memories.length} memories for conversation ${conversationId}`);
    }
    
  } catch (error) {
    console.error(`[Memory] Extraction failed for ${conversationId}:`, error);
  }
}

async function storeExtractedMemories(
  userId: string,
  conversationId: string,
  memories: ExtractedMemory[]
): Promise<void> {
  for (const memory of memories) {
    // Check for duplicates before storing
    const isDuplicate = await checkForDuplicateMemories(userId, memory);
    
    if (!isDuplicate.isDuplicate) {
      // Store memory with embedding (will be generated in semantic search service)
      await prisma.memory.create({
        data: {
          userId,
          conversationId,
          content: memory.summary,
          category: 'topic',
          relevanceScore: 1.0,
          embedding: [], // Will be populated by semantic search service
          extractionTrigger: 'auto',
          isActive: true
        }
      });
    } else {
      console.log(`[Memory] Skipping duplicate memory for user ${userId}`);
    }
  }
}

async function checkForDuplicateMemories(
  userId: string,
  newMemory: ExtractedMemory
): Promise<{ isDuplicate: boolean; similarMemory?: any; similarityScore: number }> {
  // Get recent memories for comparison
  const recentMemories = await prisma.memory.findMany({
    where: {
      userId,
      isActive: true,
      createdAt: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
      }
    },
    take: 50
  });
  
  let highestSimilarity = 0;
  let mostSimilarMemory = null;
  
  for (const memory of recentMemories) {
    const similarity = calculateTextSimilarity(newMemory.summary, memory.content);
    if (similarity > highestSimilarity) {
      highestSimilarity = similarity;
      mostSimilarMemory = memory;
    }
  }
  
  return {
    isDuplicate: highestSimilarity > 0.8,
    similarMemory: mostSimilarMemory,
    similarityScore: highestSimilarity
  };
}

function calculateTextSimilarity(text1: string, text2: string): number {
  const words1 = new Set(text1.toLowerCase().split(/\s+/));
  const words2 = new Set(text2.toLowerCase().split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return union.size > 0 ? intersection.size / union.size : 0;
}

export class MemoryExtractionService {
  async extractMemories(request: MemoryExtractionRequest): Promise<MemoryExtractionResult> {
    const qualityAnalysis = analyzeConversationQuality(request.messages);
    
    if (!qualityAnalysis.shouldExtract) {
      return {
        success: false,
        memories: [],
        qualityAnalysis,
        error: 'Quality analysis failed'
      };
    }
    
    try {
      // Use OpenAI for extraction (consistent with embedding provider)
      const memories = await this.extractWithOpenAI(request);
      
      return {
        success: true,
        memories,
        qualityAnalysis
      };
    } catch (error) {
      return {
        success: false,
        memories: [],
        qualityAnalysis,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  private async extractWithOpenAI(request: MemoryExtractionRequest): Promise<ExtractedMemory[]> {
    const conversationText = request.messages
      .map(m => `${m.role}: ${m.content}`)
      .join('\n');
    
    const prompt = `Analyze the following conversation and extract key memories that would be useful for future reference. Focus on:

1. Important topics discussed
2. Decisions made or recommendations given
3. User preferences expressed
4. Technical concepts or solutions
5. File references or resources mentioned

Conversation:
${conversationText}

Return your analysis as a JSON array of memory objects. Each memory should have:
- summary: A concise summary of the key point
- keyTopics: Array of main topics
- importantDecisions: Array of decisions or recommendations
- userPreferences: Array of user preferences expressed
- fileReferences: Array of files or resources mentioned
- technicalConcepts: Array of technical concepts discussed

Limit to 3-5 most important memories.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a memory extraction assistant. Extract key memories from conversations in JSON format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      })
    });
    
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content in OpenAI response');
    }
    
    try {
      const memories = JSON.parse(content);
      return Array.isArray(memories) ? memories : [memories];
    } catch (parseError) {
      throw new Error(`Failed to parse OpenAI response: ${parseError}`);
    }
  }
}