package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

data class ChatRequest(
    @SerializedName("messages") val messages: List<ChatMessage>,
    @SerializedName("context") val context: ChatContext? = null
)

data class ChatMessage(
    @SerializedName("role") val role: String, // "user", "assistant", "system"
    @SerializedName("content") val content: String
)

data class ChatContext(
    @SerializedName("exerciseId") val exerciseId: String? = null,
    @SerializedName("courseId") val courseId: String? = null,
    @SerializedName("codeSnippet") val codeSnippet: String? = null,
    @SerializedName("type") val type: String? = null,  // "exercise", "course", "general"
    @SerializedName("id") val id: String? = null
)

data class AIResponse(
    @SerializedName("success") val success: Boolean,
    @SerializedName("data") val data: AIResponseData?
)

data class AIResponseData(
    @SerializedName("response") val response: String,
    @SerializedName("tokensUsed") val tokensUsed: Int
)

data class CodeReviewRequest(
    @SerializedName("code") val code: String,
    @SerializedName("language") val language: String,
    @SerializedName("exercise_id") val exerciseId: String? = null,
    @SerializedName("submission_status") val submissionStatus: String? = null,
    @SerializedName("error_message") val errorMessage: String? = null,
    @SerializedName("test_case_results") val testCaseResults: List<TestCaseResult>? = null
)

data class CodeReviewResponse(
    @SerializedName("success") val success: Boolean,
    @SerializedName("data") val data: CodeReviewData?
)

data class CodeReviewData(
    @SerializedName("review") val review: String,
    @SerializedName("suggestions") val suggestions: String,
    @SerializedName("qualityScore") val qualityScore: Double? = null
)

// ============================================
// CHAT HISTORY MODELS
// ============================================

/**
 * Represents a chat conversation from API
 */
data class ChatConversation(
    @SerializedName("conversation_id") val conversationId: String,
    val title: String?,
    @SerializedName("context_type") val contextType: String?,
    @SerializedName("context_id") val contextId: String?,
    @SerializedName("is_archived") val isArchived: Boolean = false,
    @SerializedName("created_at") val createdAt: String,
    @SerializedName("updated_at") val updatedAt: String? = null,
    @SerializedName("last_message_at") val lastMessageAt: String,
    @SerializedName("last_message") val lastMessage: String? = null,
    @SerializedName("message_count") val messageCount: Int = 0
)

/**
 * Extended ChatMessage with additional metadata from API
 */
data class ChatMessageExtended(
    @SerializedName("message_id") val messageId: String? = null,
    val role: String,
    val content: String,
    @SerializedName("tokens_used") val tokensUsed: Int? = null,
    @SerializedName("created_at") val createdAt: String? = null
)

// Response for GET /api/chat/conversations
data class ConversationListResponse(
    val conversations: List<ChatConversation>,
    val total: Int,
    val hasMore: Boolean
)

// Response for GET /api/chat/conversations/:id
data class ConversationDetailResponse(
    val conversation: ChatConversation,
    val messages: List<ChatMessageExtended>
)

// Request for POST /api/chat/conversations
data class SendChatMessageRequest(
    @SerializedName("conversation_id") val conversationId: String?,
    val message: String,
    val context: ChatContext? = null
)

// Response for POST /api/chat/conversations
data class SendChatMessageResponse(
    @SerializedName("conversation_id") val conversationId: String,
    @SerializedName("user_message") val userMessage: ChatMessageExtended,
    @SerializedName("assistant_message") val assistantMessage: ChatMessageExtended
)

// Generic API Response wrapper
// Generic API Response wrapper
data class ChatApiResponse<T>(
    val success: Boolean,
    val data: T?,
    val error: ApiError?
)

data class ApiError(
    val message: String?,
    val code: String?
)

