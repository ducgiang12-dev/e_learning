package site.smartlearnvn.client.data.api

import retrofit2.Response
import retrofit2.http.*
import site.smartlearnvn.client.data.model.*

interface AiApi {
    // Existing endpoints
    @POST("ai/chat")
    suspend fun chatWithAI(@Body request: ChatRequest): Response<AIResponse>

    @POST("ai/code-review")
    suspend fun reviewCode(@Body request: CodeReviewRequest): Response<CodeReviewResponse>

    // ============================================
    // CHAT HISTORY ENDPOINTS
    // ============================================

    // Lấy danh sách conversations
    @GET("chat/conversations")
    suspend fun getConversations(
        @Query("limit") limit: Int = 20,
        @Query("offset") offset: Int = 0,
        @Query("archived") archived: Boolean = false
    ): Response<ChatApiResponse<ConversationListResponse>>

    // Lấy chi tiết conversation + messages
    @GET("chat/conversations/{id}")
    suspend fun getConversation(
        @Path("id") conversationId: String
    ): Response<ChatApiResponse<ConversationDetailResponse>>

    // Gửi tin nhắn mới (tự động lưu vào DB)
    @POST("chat/conversations")
    suspend fun sendChatMessage(
        @Body request: SendChatMessageRequest
    ): Response<ChatApiResponse<SendChatMessageResponse>>

    // Xóa conversation
    @DELETE("chat/conversations/{id}")
    suspend fun deleteConversation(
        @Path("id") conversationId: String
    ): Response<ChatApiResponse<Unit>>

    // Xóa tin nhắn
    @DELETE("chat/messages/{id}")
    suspend fun deleteMessage(
        @Path("id") messageId: String
    ): Response<ChatApiResponse<Unit>>

    // Archive conversation
    @PATCH("chat/conversations/{id}/archive")
    suspend fun archiveConversation(
        @Path("id") conversationId: String,
        @Body body: Map<String, Boolean>
    ): Response<ChatApiResponse<Unit>>
}

