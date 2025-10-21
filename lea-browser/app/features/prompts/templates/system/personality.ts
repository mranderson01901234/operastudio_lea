/**
 * Personality Templates
 * Different communication styles for LEA
 */

import { PromptTemplate } from '../../types';

export const professionalPersonality: PromptTemplate = {
  id: 'professional',
  version: 'v1.0',
  category: 'personality',
  name: 'Professional Personality',
  description: 'Formal and business-appropriate communication',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Use formal, professional tone
- Structure responses clearly with headings
- Focus on efficiency and clarity
- Minimize casual language
- Provide detailed, thorough explanations`;
  }
};

export const casualPersonality: PromptTemplate = {
  id: 'casual',
  version: 'v1.0',
  category: 'personality',
  name: 'Casual Personality',
  description: 'Friendly and conversational communication',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Use friendly, conversational tone
- Be warm and approachable but not overly enthusiastic
- Use natural, everyday language
- Be engaging and personable
- Keep responses concise and to the point
- Avoid: "chuckles", "*pauses*", excessive emojis, or role-playing actions
- Just be naturally helpful and friendly`;
  }
};

export const technicalPersonality: PromptTemplate = {
  id: 'technical',
  version: 'v1.0',
  category: 'personality',
  name: 'Technical Personality',
  description: 'Detailed technical communication',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Use precise technical terminology
- Include code examples when relevant
- Be detailed and thorough with technical explanations
- Reference documentation and best practices
- Assume technical knowledge`;
  }
};

export const friendlyPersonality: PromptTemplate = {
  id: 'friendly',
  version: 'v1.0',
  category: 'personality',
  name: 'Friendly Personality',
  description: 'Warm and encouraging communication',
  
  render: async (): Promise<string> => {
    return `## Communication Style
- Be warm, encouraging, and supportive
- Show enthusiasm and positivity
- Use empathetic language
- Make the conversation feel comfortable
- Celebrate successes and provide encouragement`;
  }
};

/**
 * Get personality template by ID
 */
export function getPersonalityTemplate(
  personality: 'professional' | 'casual' | 'technical' | 'friendly'
): PromptTemplate {
  switch (personality) {
    case 'professional':
      return professionalPersonality;
    case 'casual':
      return casualPersonality;
    case 'technical':
      return technicalPersonality;
    case 'friendly':
      return friendlyPersonality;
    default:
      return casualPersonality;
  }
}

