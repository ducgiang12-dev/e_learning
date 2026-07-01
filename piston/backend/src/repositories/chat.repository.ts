import { query } from '../config/database';
import { logger } from '../utils/logger';

export interface ChatConversation {
    conversation_id: string;
    user_id: string;
    title: string | null;
    context_type: string | null;
    context_id: string | null;
    is_archived: boolean;
    created_at: Date;
    updated_at: Date;
    last_message_at: Date;
    last_message?: string;
    message_count?: number;
}

export interface ChatMessage {
    message_id: string;
    conversation_id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    tokens_used: number;
    response_time_ms: number | null;
    ai_model: string | null;
    is_deleted: boolean;
    created_at: Date;
}

export interface MessageMeta {
    tokensUsed?: number;
    responseTimeMs?: number;
    aiModel?: string;
}

export interface ListOptions {
    limit: number;
    offset: number;
    archived?: boolean;
}

export class ChatRepository {
    async createConversation(
        userId: string,
        title?: string,
        contextType?: string,
        contextId?: string
    ): Promise<ChatConversation> {
        const result = await query(
            `INSERT INTO chat_conversations (user_id, title, context_type, context_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
            [userId, title || null, contextType || null, contextId || null]
        );
        return result.rows[0];
    }

    async getConversationById(
        conversationId: string,
        userId: string
    ): Promise<ChatConversation | null> {
        const result = await query(
            `SELECT * FROM chat_conversations 
       WHERE conversation_id = $1 AND user_id = $2`,
            [conversationId, userId]
        );
        return result.rows[0] || null;
    }

    async updateConversationTitle(
        conversationId: string,
        title: string
    ): Promise<void> {
        await query(
            `UPDATE chat_conversations 
       SET title = $1, updated_at = NOW() 
       WHERE conversation_id = $2`,
            [title, conversationId]
        );
    }

    async updateConversationTimestamp(conversationId: string): Promise<void> {
        await query(
            `UPDATE chat_conversations 
       SET last_message_at = NOW(), updated_at = NOW() 
       WHERE conversation_id = $1`,
            [conversationId]
        );
    }

    async addMessage(
        conversationId: string,
        role: string,
        content: string,
        meta?: MessageMeta
    ): Promise<ChatMessage> {
        const result = await query(
            `INSERT INTO chat_messages (conversation_id, role, content, tokens_used, response_time_ms, ai_model)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [
                conversationId,
                role,
                content,
                meta?.tokensUsed || 0,
                meta?.responseTimeMs || null,
                meta?.aiModel || null,
            ]
        );

        // Update conversation timestamp
        await this.updateConversationTimestamp(conversationId);

        return result.rows[0];
    }

    async getConversations(
        userId: string,
        options: ListOptions
    ): Promise<{ conversations: ChatConversation[]; total: number }> {
        const archived = options.archived || false;

        // Get conversations with last message and count
        const result = await query(
            `SELECT c.*, 
              (SELECT content FROM chat_messages 
               WHERE conversation_id = c.conversation_id AND NOT is_deleted 
               ORDER BY created_at DESC LIMIT 1) as last_message,
              (SELECT COUNT(*)::int FROM chat_messages 
               WHERE conversation_id = c.conversation_id AND NOT is_deleted) as message_count
       FROM chat_conversations c
       WHERE c.user_id = $1 AND c.is_archived = $2
       ORDER BY c.last_message_at DESC
       LIMIT $3 OFFSET $4`,
            [userId, archived, options.limit, options.offset]
        );

        // Get total count
        const countResult = await query(
            `SELECT COUNT(*)::int as total FROM chat_conversations 
       WHERE user_id = $1 AND is_archived = $2`,
            [userId, archived]
        );

        return {
            conversations: result.rows,
            total: countResult.rows[0]?.total || 0,
        };
    }

    async getMessages(
        conversationId: string,
        limit: number = 50,
        beforeId?: string
    ): Promise<ChatMessage[]> {
        let sql = `SELECT * FROM chat_messages 
               WHERE conversation_id = $1 AND NOT is_deleted`;
        const params: any[] = [conversationId];

        if (beforeId) {
            sql += ` AND created_at < (SELECT created_at FROM chat_messages WHERE message_id = $2)`;
            params.push(beforeId);
        }

        sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
        params.push(limit);

        const result = await query(sql, params);
        return result.rows.reverse(); // Return in chronological order
    }

    async softDeleteMessage(messageId: string, userId: string): Promise<boolean> {
        const result = await query(
            `UPDATE chat_messages m SET is_deleted = true
       FROM chat_conversations c
       WHERE m.message_id = $1 
         AND m.conversation_id = c.conversation_id 
         AND c.user_id = $2
       RETURNING m.*`,
            [messageId, userId]
        );
        return (result.rowCount || 0) > 0;
    }

    async deleteConversation(
        conversationId: string,
        userId: string
    ): Promise<boolean> {
        const result = await query(
            `DELETE FROM chat_conversations 
       WHERE conversation_id = $1 AND user_id = $2`,
            [conversationId, userId]
        );
        return (result.rowCount || 0) > 0;
    }

    async archiveConversation(
        conversationId: string,
        userId: string,
        archived: boolean
    ): Promise<boolean> {
        const result = await query(
            `UPDATE chat_conversations 
       SET is_archived = $1, updated_at = NOW() 
       WHERE conversation_id = $2 AND user_id = $3
       RETURNING *`,
            [archived, conversationId, userId]
        );
        return (result.rowCount || 0) > 0;
    }

    async getRecentMessages(
        conversationId: string,
        limit: number = 10
    ): Promise<ChatMessage[]> {
        const result = await query(
            `SELECT * FROM chat_messages 
       WHERE conversation_id = $1 AND NOT is_deleted
       ORDER BY created_at DESC LIMIT $2`,
            [conversationId, limit]
        );
        return result.rows.reverse();
    }
}
