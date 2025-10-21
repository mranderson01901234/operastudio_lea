/**
 * Conversation Service
 * Handles CRUD operations for conversations and messages
 */

import prisma from '../../../lib/database/prisma';
import { queryCache } from '../../../lib/cache/query-cache';

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  model: string;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  id: string;
  conversationId: string;
  role: string;
  content: string;
  metadata?: any;
  createdAt: Date;
}

export interface CreateConversationInput {
  userId: string;
  title: string;
  model?: string;
}

export interface CreateMessageInput {
  conversationId: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  metadata?: any;
}

export interface ConversationListResult {
  conversations: Conversation[];
  total: number;
  hasMore: boolean;
}

export class ConversationService {
  /**
   * Create a new conversation
   */
  async createConversation(input: CreateConversationInput): Promise<Conversation> {
    const conversation = await prisma.conversation.create({
      data: {
        userId: input.userId,
        title: input.title,
        model: input.model || 'opera-auto',
        archived: false
      }
    });

    // Invalidate user's conversation cache
    queryCache.invalidateByTag(`user:${input.userId}`);

    return conversation as Conversation;
  }

  /**
   * Get conversation by ID
   */
  async getConversation(conversationId: string): Promise<Conversation | null> {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId }
    });

    return conversation as Conversation | null;
  }

  /**
   * Get conversations for a user
   */
  async getConversationsByUser(
    userId: string,
    limit: number = 20,
    before?: Date
  ): Promise<ConversationListResult> {
    const whereClause: any = {
      userId,
      archived: false
    };

    if (before) {
      whereClause.updatedAt = {
        lt: before
      };
    }

    const [conversations, total] = await Promise.all([
      prisma.conversation.findMany({
        where: whereClause,
        orderBy: { updatedAt: 'desc' },
        take: limit
      }),
      prisma.conversation.count({ where: { userId, archived: false } })
    ]);

    return {
      conversations: conversations as Conversation[],
      total,
      hasMore: conversations.length === limit
    };
  }

  /**
   * Update conversation
   */
  async updateConversation(
    conversationId: string,
    updates: Partial<Conversation>
  ): Promise<Conversation> {
    const conversation = await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        ...updates,
        updatedAt: new Date()
      }
    });

    // Invalidate cache
    queryCache.invalidateByTag(`user:${conversation.userId}`);

    return conversation as Conversation;
  }

  /**
   * Archive conversation
   */
  async archiveConversation(conversationId: string): Promise<void> {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId }
    });

    if (conversation) {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { archived: true }
      });

      queryCache.invalidateByTag(`user:${conversation.userId}`);
    }
  }

  /**
   * Delete conversation (hard delete)
   */
  async deleteConversation(conversationId: string): Promise<void> {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId }
    });

    if (conversation) {
      await prisma.conversation.delete({
        where: { id: conversationId }
      });

      queryCache.invalidateByTag(`user:${conversation.userId}`);
    }
  }

  /**
   * Create a new message
   */
  async createMessage(input: CreateMessageInput): Promise<Message> {
    const message = await prisma.message.create({
      data: {
        conversationId: input.conversationId,
        role: input.role,
        content: input.content,
        metadata: input.metadata || null
      }
    });

    // Update conversation's updatedAt timestamp
    await prisma.conversation.update({
      where: { id: input.conversationId },
      data: { updatedAt: new Date() }
    });

    return message as Message;
  }

  /**
   * Get messages for a conversation
   */
  async getMessages(
    conversationId: string,
    limit: number = 50,
    before?: Date
  ): Promise<Message[]> {
    const whereClause: any = {
      conversationId
    };

    if (before) {
      whereClause.createdAt = {
        lt: before
      };
    }

    const messages = await prisma.message.findMany({
      where: whereClause,
      orderBy: { createdAt: 'asc' },
      take: limit
    });

    return messages as Message[];
  }

  /**
   * Get message count for a conversation
   */
  async getMessageCount(conversationId: string): Promise<number> {
    return await prisma.message.count({
      where: { conversationId }
    });
  }

  /**
   * Search conversations
   */
  async searchConversations(
    userId: string,
    query: string,
    limit: number = 20
  ): Promise<Conversation[]> {
    const conversations = await prisma.conversation.findMany({
      where: {
        userId,
        archived: false,
        title: {
          contains: query,
          mode: 'insensitive'
        }
      },
      orderBy: { updatedAt: 'desc' },
      take: limit
    });

    return conversations as Conversation[];
  }

  /**
   * Get conversation with message count
   */
  async getConversationWithStats(conversationId: string): Promise<Conversation & { messageCount: number } | null> {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        _count: {
          select: { messages: true }
        }
      }
    });

    if (!conversation) return null;

    return {
      ...conversation,
      messageCount: conversation._count.messages
    } as Conversation & { messageCount: number };
  }
}

// Export singleton instance
export const conversationService = new ConversationService();

