import { ChatRepository, ChatMessage, ChatConversation, MessageMeta } from '../repositories/chat.repository';
import { AIService } from './ai.service';
import { NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

export interface SendMessageResult {
    conversation: ChatConversation;
    userMessage: ChatMessage;
    assistantMessage: ChatMessage;
}

export interface ChatContext {
    type?: string;
    id?: string;
    codeSnippet?: string;
}

export class ChatService {
    private chatRepository: ChatRepository;
    private aiService: AIService;

    constructor() {
        this.chatRepository = new ChatRepository();
        this.aiService = new AIService();
    }

    async getConversations(
        userId: string,
        limit: number = 20,
        offset: number = 0,
        archived: boolean = false
    ) {
        const result = await this.chatRepository.getConversations(userId, {
            limit,
            offset,
            archived,
        });

        return {
            conversations: result.conversations,
            total: result.total,
            hasMore: offset + limit < result.total,
        };
    }

    async getConversation(userId: string, conversationId: string) {
        const conversation = await this.chatRepository.getConversationById(
            conversationId,
            userId
        );

        if (!conversation) {
            throw new NotFoundError('Conversation');
        }

        const messages = await this.chatRepository.getMessages(conversationId);

        return {
            conversation,
            messages,
        };
    }

    async getMessages(
        userId: string,
        conversationId: string,
        limit: number = 50,
        beforeId?: string
    ) {
        // Verify user owns conversation
        const conversation = await this.chatRepository.getConversationById(
            conversationId,
            userId
        );

        if (!conversation) {
            throw new NotFoundError('Conversation');
        }

        return this.chatRepository.getMessages(conversationId, limit, beforeId);
    }

    async sendMessage(
        userId: string,
        message: string,
        conversationId?: string,
        context?: ChatContext
    ): Promise<SendMessageResult> {
        let conversation: ChatConversation;

        // Create or get conversation
        if (conversationId) {
            const existingConversation = await this.chatRepository.getConversationById(
                conversationId,
                userId
            );
            if (!existingConversation) {
                throw new NotFoundError('Conversation');
            }
            conversation = existingConversation;
        } else {
            // Create new conversation with auto-generated title
            const title = message.substring(0, 50) + (message.length > 50 ? '...' : '');
            conversation = await this.chatRepository.createConversation(
                userId,
                title,
                context?.type,
                context?.id
            );
        }

        // Save user message
        const userMessage = await this.chatRepository.addMessage(
            conversation.conversation_id,
            'user',
            message
        );

        // Get recent messages for context
        const recentMessages = await this.chatRepository.getRecentMessages(
            conversation.conversation_id,
            10
        );

        // Format messages for AI
        const aiMessages = recentMessages.map((msg) => ({
            role: msg.role as 'user' | 'assistant' | 'system',
            content: msg.content,
        }));

        // Call AI service
        const startTime = Date.now();
        let aiResponse: { response: string; tokensUsed?: number };

        try {
            aiResponse = await this.aiService.chat(userId, aiMessages, {
                exerciseId: context?.type === 'exercise' ? context.id : undefined,
                courseId: context?.type === 'course' ? context.id : undefined,
                codeSnippet: context?.codeSnippet,
            });
        } catch (error: any) {
            logger.error('AI service error in chat', error);
            // Save error as assistant message
            const errorMessage = await this.chatRepository.addMessage(
                conversation.conversation_id,
                'assistant',
                'Xin lỗi, tôi không thể xử lý yêu cầu của bạn lúc này. Vui lòng thử lại sau.',
                {
                    tokensUsed: 0,
                    responseTimeMs: Date.now() - startTime,
                }
            );

            return {
                conversation,
                userMessage,
                assistantMessage: errorMessage,
            };
        }

        // Save assistant message
        const assistantMessage = await this.chatRepository.addMessage(
            conversation.conversation_id,
            'assistant',
            aiResponse.response,
            {
                tokensUsed: aiResponse.tokensUsed,
                responseTimeMs: Date.now() - startTime,
                aiModel: 'gpt-4o-mini',
            }
        );

        return {
            conversation,
            userMessage,
            assistantMessage,
        };
    }

    async deleteMessage(userId: string, messageId: string): Promise<boolean> {
        const success = await this.chatRepository.softDeleteMessage(messageId, userId);
        if (!success) {
            throw new NotFoundError('Message');
        }
        return true;
    }

    async deleteConversation(
        userId: string,
        conversationId: string
    ): Promise<boolean> {
        const success = await this.chatRepository.deleteConversation(
            conversationId,
            userId
        );
        if (!success) {
            throw new NotFoundError('Conversation');
        }
        return true;
    }

    async archiveConversation(
        userId: string,
        conversationId: string,
        archived: boolean
    ): Promise<boolean> {
        const success = await this.chatRepository.archiveConversation(
            conversationId,
            userId,
            archived
        );
        if (!success) {
            throw new NotFoundError('Conversation');
        }
        return true;
    }
}
