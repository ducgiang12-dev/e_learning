import api from './api';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AIChatContext {
  exerciseId?: string;
  courseId?: string;
  codeSnippet?: string;
}

export interface CodeReviewResult {
  review: string;
  suggestions: string;
  qualityScore: number;
}

export async function aiChat(
  messages: ChatMessage[],
  context?: AIChatContext
): Promise<{ response: string; tokensUsed?: number }> {
  const response = await api.post('/ai/chat', { messages, context });
  return response.data.data;
}

export async function aiCodeReview(
  code: string,
  language: string,
  exerciseId?: string
): Promise<CodeReviewResult> {
  const response = await api.post('/ai/code-review', { code, language, exercise_id: exerciseId });
  return response.data.data;
}

