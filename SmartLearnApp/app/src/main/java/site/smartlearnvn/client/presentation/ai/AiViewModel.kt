package site.smartlearnvn.client.presentation.ai

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.smartlearnvn.client.data.model.*
import site.smartlearnvn.client.domain.repository.AiRepository
import javax.inject.Inject

// UI State for Chat History list
data class ChatHistoryUiState(
    val conversations: List<ChatConversation> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
    val hasMore: Boolean = false
)

// UI State for current chat
data class ChatUiState(
    val messages: List<ChatMessage> = emptyList(),
    val conversationId: String? = null,
    val conversationTitle: String? = null,
    val isLoading: Boolean = false,
    val isSending: Boolean = false,
    val error: String? = null
)

@HiltViewModel
class AiViewModel @Inject constructor(
    private val repo: AiRepository
) : ViewModel() {

    // State cho danh sách conversations (Chat History)
    private val _historyState = MutableStateFlow(ChatHistoryUiState())
    val historyState = _historyState.asStateFlow()

    // State cho màn hình chat hiện tại
    private val _chatState = MutableStateFlow(ChatUiState())
    val chatState = _chatState.asStateFlow()

    // Legacy states cho backward compatibility
    private val _messages = MutableStateFlow<List<ChatMessage>>(emptyList())
    val messages = _messages.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading = _isLoading.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error = _error.asStateFlow()

    // ============================================
    // CHAT HISTORY METHODS
    // ============================================

    /**
     * Load danh sách conversations
     */
    fun loadConversations() {
        viewModelScope.launch {
            _historyState.update { it.copy(isLoading = true, error = null) }

            repo.getConversations().fold(
                onSuccess = { data ->
                    _historyState.update {
                        it.copy(
                            conversations = data.conversations,
                            isLoading = false,
                            hasMore = data.hasMore
                        )
                    }
                },
                onFailure = { error ->
                    _historyState.update {
                        it.copy(
                            isLoading = false,
                            error = error.message
                        )
                    }
                }
            )
        }
    }

    /**
     * Load chi tiết conversation từ lịch sử
     */
    fun loadConversation(conversationId: String) {
        viewModelScope.launch {
            _chatState.update { it.copy(isLoading = true, error = null) }

            repo.getConversation(conversationId).fold(
                onSuccess = { data ->
                    // Convert ChatMessageExtended to ChatMessage for UI
                    val messages = data.messages.map { msg ->
                        ChatMessage(role = msg.role, content = msg.content)
                    }
                    _chatState.update {
                        it.copy(
                            conversationId = conversationId,
                            conversationTitle = data.conversation.title,
                            messages = messages,
                            isLoading = false
                        )
                    }
                    // Sync with legacy state
                    _messages.value = messages
                },
                onFailure = { error ->
                    _chatState.update {
                        it.copy(
                            isLoading = false,
                            error = error.message
                        )
                    }
                }
            )
        }
    }

    /**
     * Bắt đầu chat mới (reset state)
     */
    fun startNewChat() {
        _chatState.update { ChatUiState() }
        _messages.value = emptyList()
        _error.value = null
    }

    /**
     * Gửi tin nhắn VÀ lưu vào database
     */
    fun sendMessageWithSave(content: String, context: ChatContext? = null) {
        viewModelScope.launch {
            // 1. Add user message optimistically
            val userMsg = ChatMessage("user", content)
            val currentMessages = _chatState.value.messages + userMsg
            
            _chatState.update { 
                it.copy(
                    messages = currentMessages,
                    isSending = true,
                    error = null
                )
            }
            _messages.value = currentMessages

            // 2. Call API to send and save
            repo.sendChatMessage(
                conversationId = _chatState.value.conversationId,
                message = content,
                context = context
            ).fold(
                onSuccess = { response ->
                    // 3. Replace temp message with actual messages from API
                    val updatedMessages = _chatState.value.messages.dropLast(1) + listOf(
                        ChatMessage(role = response.userMessage.role, content = response.userMessage.content),
                        ChatMessage(role = response.assistantMessage.role, content = response.assistantMessage.content)
                    )
                    
                    _chatState.update {
                        it.copy(
                            conversationId = response.conversationId,
                            messages = updatedMessages,
                            isSending = false
                        )
                    }
                    _messages.value = updatedMessages
                },
                onFailure = { error ->
                    // Remove temp message on error
                    _chatState.update {
                        it.copy(
                            messages = it.messages.dropLast(1),
                            isSending = false,
                            error = error.message
                        )
                    }
                    _messages.value = _chatState.value.messages
                    _error.value = error.message
                }
            )
        }
    }

    /**
     * Xóa conversation
     */
    fun deleteConversation(conversationId: String) {
        viewModelScope.launch {
            repo.deleteConversation(conversationId).fold(
                onSuccess = {
                    // Remove from list
                    _historyState.update {
                        it.copy(
                            conversations = it.conversations.filter { c ->
                                c.conversationId != conversationId
                            }
                        )
                    }
                },
                onFailure = { error ->
                    _historyState.update {
                        it.copy(error = error.message)
                    }
                }
            )
        }
    }

    /**
     * Clear error
     */
    fun clearError() {
        _historyState.update { it.copy(error = null) }
        _chatState.update { it.copy(error = null) }
        _error.value = null
    }

    // ============================================
    // LEGACY METHOD (keep for backward compatibility)
    // ============================================

    /**
     * Legacy sendMessage - uses old API without saving to DB
     */
    fun sendMessage(content: String) {
        viewModelScope.launch {
            // 1. Add user message to UI immediately
            val userMsg = ChatMessage("user", content)
            _messages.value += userMsg

            _isLoading.value = true
            _error.value = null

            // 2. Call API
            val result = repo.sendMessage(content, _messages.value)

            _isLoading.value = false

            result.onSuccess { aiReply ->
                // 3. Add AI message to list
                _messages.value += ChatMessage("assistant", aiReply)
            }.onFailure { e ->
                _error.value = e.message
                // Optionally add an error message to chat
                _messages.value += ChatMessage("system", "Error: ${e.message}")
            }
        }
    }
}

