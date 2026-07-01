package site.smartlearnvn.client.data.repository

import android.util.Log
import site.smartlearnvn.client.data.api.AiApi
import site.smartlearnvn.client.data.model.*
import site.smartlearnvn.client.domain.repository.AiRepository
import javax.inject.Inject

class AiRepositoryImpl @Inject constructor(
    private val aiApi: AiApi
) : AiRepository {

    companion object {
        private const val TAG = "AiRepository"
    }

    override suspend fun sendMessage(message: String, history: List<ChatMessage>): Result<String> {
        return try {
            val messagesToSend = history.toMutableList().apply {
                add(ChatMessage("user", message))
            }

            val response = aiApi.chatWithAI(ChatRequest(messages = messagesToSend))

            if (response.isSuccessful && response.body()?.success == true) {
                // Ensure response data is not null
                 response.body()?.data?.response?.let {
                     Result.success(it)
                 } ?: Result.failure(Exception("Empty response from AI"))
            } else {
                Result.failure(Exception("AI Error: ${response.message()}"))
            }
        } catch (e: Exception) {
            Log.e(TAG, "sendMessage error", e)
            Result.failure(e)
        }
    }

    override suspend fun reviewCode(request: CodeReviewRequest): Result<CodeReviewData> {
        return try {
            val response = aiApi.reviewCode(request)
            if (response.isSuccessful && response.body()?.success == true) {
                response.body()?.data?.let {
                    Result.success(it)
                } ?: Result.failure(Exception("Empty code review response"))
            } else {
                Result.failure(Exception("AI Error: ${response.message()}"))
            }
        } catch (e: Exception) {
            Log.e(TAG, "reviewCode error", e)
            Result.failure(e)
        }
    }

    // ============================================
    // CHAT HISTORY METHODS
    // ============================================

    override suspend fun getConversations(limit: Int, offset: Int): Result<ConversationListResponse> {
        return try {
            Log.d(TAG, "Getting conversations: limit=$limit, offset=$offset")
            val response = aiApi.getConversations(limit, offset)
            
            if (response.isSuccessful && response.body()?.success == true) {
                response.body()?.data?.let {
                    Log.d(TAG, "Got ${it.conversations.size} conversations")
                    Result.success(it)
                } ?: Result.failure(Exception("Không thể tải danh sách hội thoại"))
            } else {
                val errorMsg = response.body()?.error?.message ?: "Lỗi không xác định"
                Log.e(TAG, "getConversations error: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "getConversations exception", e)
            Result.failure(e)
        }
    }

    override suspend fun getConversation(conversationId: String): Result<ConversationDetailResponse> {
        return try {
            Log.d(TAG, "Getting conversation: $conversationId")
            val response = aiApi.getConversation(conversationId)
            
            if (response.isSuccessful && response.body()?.success == true) {
                response.body()?.data?.let {
                    Log.d(TAG, "Got conversation with ${it.messages.size} messages")
                    Result.success(it)
                } ?: Result.failure(Exception("Không thể tải cuộc hội thoại"))
            } else {
                val errorMsg = response.body()?.error?.message ?: "Lỗi không xác định"
                Log.e(TAG, "getConversation error: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "getConversation exception", e)
            Result.failure(e)
        }
    }

    override suspend fun sendChatMessage(
        conversationId: String?,
        message: String,
        context: ChatContext?
    ): Result<SendChatMessageResponse> {
        return try {
            Log.d(TAG, "Sending chat message: conversationId=$conversationId, message length=${message.length}")
            
            val request = SendChatMessageRequest(
                conversationId = conversationId,
                message = message,
                context = context
            )
            val response = aiApi.sendChatMessage(request)
            
            if (response.isSuccessful && response.body()?.success == true) {
                response.body()?.data?.let {
                    Log.d(TAG, "Message sent successfully, conversationId=${it.conversationId}")
                    Result.success(it)
                } ?: Result.failure(Exception("Không thể gửi tin nhắn"))
            } else {
                val errorMsg = response.body()?.error?.message ?: "Lỗi gửi tin nhắn"
                Log.e(TAG, "sendChatMessage error: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "sendChatMessage exception", e)
            Result.failure(e)
        }
    }

    override suspend fun deleteConversation(conversationId: String): Result<Unit> {
        return try {
            Log.d(TAG, "Deleting conversation: $conversationId")
            val response = aiApi.deleteConversation(conversationId)
            
            if (response.isSuccessful) {
                Log.d(TAG, "Conversation deleted successfully")
                Result.success(Unit)
            } else {
                val errorMsg = response.body()?.error?.message ?: "Không thể xóa cuộc hội thoại"
                Log.e(TAG, "deleteConversation error: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "deleteConversation exception", e)
            Result.failure(e)
        }
    }

    override suspend fun deleteMessage(messageId: String): Result<Unit> {
        return try {
            Log.d(TAG, "Deleting message: $messageId")
            val response = aiApi.deleteMessage(messageId)
            
            if (response.isSuccessful) {
                Log.d(TAG, "Message deleted successfully")
                Result.success(Unit)
            } else {
                val errorMsg = response.body()?.error?.message ?: "Không thể xóa tin nhắn"
                Log.e(TAG, "deleteMessage error: $errorMsg")
                Result.failure(Exception(errorMsg))
            }
        } catch (e: Exception) {
            Log.e(TAG, "deleteMessage exception", e)
            Result.failure(e)
        }
    }
}

