/**
 * Memory Feedback Service
 * Stub - Will be implemented in Week 2
 */

export class MemoryFeedbackService {
  async submitFeedback(memoryId: string, userId: string, feedback: any) {
    return {
      success: true,
      message: 'Feedback received',
    };
  }
}

export const memoryFeedbackService = new MemoryFeedbackService();
