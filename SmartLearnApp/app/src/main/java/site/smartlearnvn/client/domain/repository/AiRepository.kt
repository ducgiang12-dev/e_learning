package site.smartlearnvn.client.domain.repository

import site.smartlearnvn.client.data.model.*

interface AiRepository {
    // Existing method
    suspend fun sendMessage(message: String, history: List<ChatMessage>): Result<String>
    suspend fun reviewCode(request: CodeReviewRequest): Result<CodeReviewData>

    // Chat History methods
    suspend fun getConversations(limit: Int = 20, offset: Int = 0): Result<ConversationListResponse>
    suspend fun getConversation(conversationId: String): Result<ConversationDetailResponse>
    suspend fun sendChatMessage(conversationId: String?, message: String, context: ChatContext? = null): Result<SendChatMessageResponse>
    suspend fun deleteConversation(conversationId: String): Result<Unit>
    suspend fun deleteMessage(messageId: String): Result<Unit>
}

