import { NextRequest, NextResponse } from 'next/server';
import { conversationService } from '../../../../features/chat/services/conversation-service';
import { getAIProvider, getConversationHistory, normalizeModelName } from '../../../../features/chat/services/ai-provider';
import { classifyQuery } from '../../../../lib/services/query-classifier';
import { searchWeb, formatWebResults, extractSources, type WebSearchResult } from '../../../../lib/services/web-search';
import { createPromptBuilder } from '../../../../features/prompts';
import { baseSystemPrompt } from '../../../../features/prompts/templates/system/base';
import { casualPersonality } from '../../../../features/prompts/templates/system/personality';

/**
 * GET /api/conversations/[id]/messages
 * Get messages for a conversation with pagination
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const before = searchParams.get('before');

    // Check if conversation exists
    const conversation = await conversationService.getConversation(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Get messages from database
    const messages = await conversationService.getMessages(
      conversationId,
      limit,
      before ? new Date(before) : undefined
    );

    const hasMore = messages.length === limit;
    const nextCursor = hasMore && messages.length > 0 
      ? messages[messages.length - 1]?.createdAt.toISOString()
      : null;

    console.log('[Messages API] Retrieved messages:', {
      conversationId,
      count: messages.length,
      hasMore
    });

    return NextResponse.json({
      messages,
      hasMore,
      nextCursor
    });
  } catch (error) {
    console.error('[Messages API] Failed to get messages:', error);
    return NextResponse.json(
      { error: 'Failed to get messages' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/conversations/[id]/messages
 * Create a new message (streaming response)
 * 
 * NOTE: This will be updated in Week 3 with real streaming implementation
 * For now, it saves messages to database but streaming is simulated
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const { message, role = 'user' } = await req.json();

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    if (message.length > 4000) {
      return NextResponse.json(
        { error: 'Message too long (max 4000 characters)' },
        { status: 400 }
      );
    }

    // Check if conversation exists
    const conversation = await conversationService.getConversation(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Save user message to database
    await conversationService.createMessage({
      conversationId,
      role,
      content: message,
      metadata: {}
    });

    console.log('[Messages API] Saved user message to database');

    // Stream AI response using real OpenAI/Anthropic
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        let fullResponse = '';
        let tokenCount = 0;
        let webSearchResults: WebSearchResult[] = [];
        let webSearchSources: any[] = [];
        
        try {
          // Get conversation model and history
          const conversationModel = conversation.model || 'gpt-4-turbo-preview';
          const normalizedModel = normalizeModelName(conversationModel);
          const provider = getAIProvider(conversationModel);
          
          // Get conversation history
          const history = await getConversationHistory(conversationId, conversationService);
          
          // Classify the query to determine if web search is needed
          const classification = classifyQuery(message, false);
          console.log('\n🔍 [Messages API] ================================');
          console.log('🔍 [Messages API] Query:', message);
          console.log('🔍 [Messages API] Classification:', JSON.stringify(classification, null, 2));
          console.log('🔍 [Messages API] Will use web search:', classification.useWebSearch ? 'YES ✅' : 'NO ❌');
          
          // Perform web search if needed
          if (classification.useWebSearch) {
            try {
              console.log('🌐 [Messages API] Starting web search...');
              const searchResponse = await searchWeb(message, 5);
              webSearchResults = searchResponse.results;
              webSearchSources = extractSources(webSearchResults);
              console.log(`✅ [Messages API] Web search SUCCESS! Found ${webSearchResults.length} results`);
              console.log(`📄 [Messages API] First result: ${webSearchResults[0]?.title || 'N/A'}`);
            } catch (error) {
              console.error('❌ [Messages API] Web search FAILED:', error);
              console.error('❌ [Messages API] Error details:', error instanceof Error ? error.message : String(error));
              // Continue without web results - LLM will still respond
            }
          } else {
            console.log('⏭️  [Messages API] Skipping web search (classifier said no)');
          }
          console.log('🔍 [Messages API] ================================\n');
          
          // Build messages using PromptBuilder
          const promptBuilder = createPromptBuilder();
          
          // Add base system prompt and personality
          promptBuilder
            .withTemplate(baseSystemPrompt)
            .withTemplate(casualPersonality);
          
          // Add web search context if available
          if (webSearchResults.length > 0) {
            promptBuilder.withWebSearch({
              query: message,
              results: webSearchResults,
              apiUsed: 'brave',
              searchedAt: new Date(),
              resultsCount: webSearchResults.length,
            });
          }
          
          // Add conversation history
          promptBuilder.withConversationHistory(history);
          
          // Build the messages array
          const messages = await promptBuilder.build();
          
          // Add the new user message
          const userMessage = webSearchResults.length > 0 
            ? message + formatWebResults(webSearchResults, message)
            : message;
          
          messages.push({
            role: 'user',
            content: userMessage
          });
          
          console.log('[Messages API] Starting AI streaming with model:', conversationModel, '(normalized:', normalizedModel, ')');
          
          // Stream response from AI provider
          for await (const token of provider.streamCompletion(messages, {
            model: normalizedModel,
            temperature: 0.7,
            maxTokens: 4096,
          })) {
            fullResponse += token;
            tokenCount++;
            
            // Send token to client
            const sseMessage = `data: ${JSON.stringify({ token })}\n\n`;
            controller.enqueue(encoder.encode(sseMessage));
          }
          
          console.log('[Messages API] AI streaming completed, tokens:', tokenCount);
          
          // Save assistant response to database
          await conversationService.createMessage({
            conversationId,
            role: 'assistant',
            content: fullResponse.trim(),
            metadata: { 
              model: conversationModel, 
              tokenCount,
              provider: conversationModel.startsWith('gpt-') ? 'openai' : 'anthropic',
              webSearch: webSearchResults.length > 0 ? {
                query: message,
                resultsCount: webSearchResults.length,
                sources: webSearchSources
              } : undefined
            }
          });
          
          console.log('[Messages API] Saved assistant response to database');
          
          // Auto-generate conversation title from first message if it's still "New Chat"
          // Do this AFTER streaming completes to avoid disrupting the response
          if (conversation.title === 'New Chat' && role === 'user') {
            try {
              // Generate a concise title from the first message (first 50 chars)
              const autoTitle = message.length > 50 
                ? message.substring(0, 47) + '...' 
                : message;
              
              await conversationService.updateConversation(conversationId, {
                title: autoTitle
              });
              
              console.log('[Messages API] Auto-generated conversation title:', autoTitle);
            } catch (error) {
              console.warn('[Messages API] Failed to auto-generate title:', error);
              // Non-critical error, already completed streaming
            }
          }
          
          // Send completion signal
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          console.error('[Messages API] Streaming error:', error);
          const errorMessage = error instanceof Error ? error.message : 'Streaming failed';
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('[Messages API] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
