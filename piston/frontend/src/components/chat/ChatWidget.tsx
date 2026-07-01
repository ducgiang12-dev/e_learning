import React, { useState, useEffect, useRef } from 'react';
import api from '../../lib/api';

interface ChatMessage {
    message_id: string;
    role: 'user' | 'assistant';
    content: string;
    created_at: string;
    tokens_used?: number;
}

interface ChatConversation {
    conversation_id: string;
    title: string;
    last_message?: string;
    message_count?: number;
    last_message_at: string;
}

export default function ChatWidget() {
    const [isOpen, setIsOpen] = useState(false);
    const [activeView, setActiveView] = useState<'list' | 'chat'>('list');
    const [conversations, setConversations] = useState<ChatConversation[]>([]);
    const [currentConversation, setCurrentConversation] = useState<ChatConversation | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen && activeView === 'list') {
            loadConversations();
        }
    }, [isOpen, activeView]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const loadConversations = async () => {
        try {
            setLoading(true);
            const response = await api.get('/chat/conversations');
            setConversations(response.data.data.conversations || []);
        } catch (error) {
            console.error('Failed to load conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadConversation = async (conversationId: string) => {
        try {
            setLoading(true);
            const response = await api.get(`/chat/conversations/${conversationId}`);
            setCurrentConversation(response.data.data.conversation);
            setMessages(response.data.data.messages || []);
            setActiveView('chat');
        } catch (error) {
            console.error('Failed to load conversation:', error);
        } finally {
            setLoading(false);
        }
    };

    const startNewChat = () => {
        setCurrentConversation(null);
        setMessages([]);
        setActiveView('chat');
    };

    const sendMessage = async () => {
        if (!inputMessage.trim() || sending) return;

        const messageText = inputMessage.trim();
        setInputMessage('');
        setSending(true);

        // Optimistically add user message
        const tempUserMessage: ChatMessage = {
            message_id: 'temp-' + Date.now(),
            role: 'user',
            content: messageText,
            created_at: new Date().toISOString(),
        };
        setMessages(prev => [...prev, tempUserMessage]);

        try {
            const response = await api.post('/chat/conversations', {
                conversation_id: currentConversation?.conversation_id || null,
                message: messageText,
            });

            const data = response.data.data;

            // Update conversation if new
            if (!currentConversation) {
                setCurrentConversation({
                    conversation_id: data.conversation_id,
                    title: messageText.substring(0, 50),
                    last_message_at: new Date().toISOString(),
                });
            }

            // Replace temp message and add AI response
            setMessages(prev => [
                ...prev.filter(m => m.message_id !== tempUserMessage.message_id),
                data.user_message,
                data.assistant_message,
            ]);
        } catch (error: any) {
            console.error('Failed to send message:', error);
            // Remove temp message on error
            setMessages(prev => prev.filter(m => m.message_id !== tempUserMessage.message_id));
            alert(error.response?.data?.error?.message || 'Gửi tin nhắn thất bại');
        } finally {
            setSending(false);
        }
    };

    const deleteConversation = async (conversationId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm('Bạn có chắc muốn xóa cuộc hội thoại này?')) return;

        try {
            await api.delete(`/chat/conversations/${conversationId}`);
            setConversations(prev => prev.filter(c => c.conversation_id !== conversationId));
        } catch (error) {
            console.error('Failed to delete conversation:', error);
        }
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Vừa xong';
        if (diffMins < 60) return `${diffMins} phút trước`;
        if (diffHours < 24) return `${diffHours} giờ trước`;
        if (diffDays < 7) return `${diffDays} ngày trước`;
        return date.toLocaleDateString('vi-VN');
    };

    return (
        <>
            {/* Floating Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center z-50"
            >
                {isOpen ? (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                ) : (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                )}
            </button>

            {/* Chat Panel */}
            {isOpen && (
                <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 border border-gray-200">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-primary-500 to-primary-600 text-white p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {activeView === 'chat' && (
                                <button onClick={() => setActiveView('list')} className="hover:bg-white/20 p-1 rounded">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                            )}
                            <div>
                                <h3 className="font-semibold">
                                    {activeView === 'list' ? 'Lịch sử Chat' : (currentConversation?.title || 'Chat mới')}
                                </h3>
                                <p className="text-xs text-white/70">AI Trợ giảng</p>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1 rounded">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-hidden flex flex-col">
                        {activeView === 'list' ? (
                            /* Conversation List */
                            <div className="flex-1 overflow-y-auto">
                                <button
                                    onClick={startNewChat}
                                    className="w-full p-4 border-b border-gray-100 hover:bg-gray-50 flex items-center gap-3 text-primary-600"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                    <span className="font-medium">Chat mới</span>
                                </button>

                                {loading ? (
                                    <div className="flex items-center justify-center h-32">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
                                    </div>
                                ) : conversations.length === 0 ? (
                                    <div className="text-center text-gray-500 p-8">
                                        <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                        </svg>
                                        <p>Chưa có cuộc hội thoại nào</p>
                                        <p className="text-sm">Bắt đầu chat mới!</p>
                                    </div>
                                ) : (
                                    conversations.map(conv => (
                                        <div
                                            key={conv.conversation_id}
                                            onClick={() => loadConversation(conv.conversation_id)}
                                            className="p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer group"
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-medium text-gray-900 truncate">{conv.title || 'Cuộc hội thoại'}</h4>
                                                    <p className="text-sm text-gray-500 truncate">{conv.last_message}</p>
                                                    <p className="text-xs text-gray-400 mt-1">{formatTime(conv.last_message_at)}</p>
                                                </div>
                                                <button
                                                    onClick={(e) => deleteConversation(conv.conversation_id, e)}
                                                    className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 p-1"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        ) : (
                            /* Chat View */
                            <>
                                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                    {messages.length === 0 ? (
                                        <div className="text-center text-gray-500 py-8">
                                            <p className="text-lg mb-2">👋 Xin chào!</p>
                                            <p className="text-sm">Tôi là AI trợ giảng. Hãy hỏi tôi về lập trình nhé!</p>
                                        </div>
                                    ) : (
                                        messages.map(message => (
                                            <div
                                                key={message.message_id}
                                                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${message.role === 'user'
                                                            ? 'bg-primary-500 text-white'
                                                            : 'bg-gray-100 text-gray-800'
                                                        }`}
                                                >
                                                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                    {sending && (
                                        <div className="flex justify-start">
                                            <div className="bg-gray-100 rounded-2xl px-4 py-3">
                                                <div className="flex gap-1">
                                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Input */}
                                <div className="p-4 border-t border-gray-200">
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={inputMessage}
                                            onChange={(e) => setInputMessage(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                            placeholder="Nhập câu hỏi..."
                                            disabled={sending}
                                            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                                        />
                                        <button
                                            onClick={sendMessage}
                                            disabled={!inputMessage.trim() || sending}
                                            className="w-10 h-10 bg-primary-500 text-white rounded-full flex items-center justify-center hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
