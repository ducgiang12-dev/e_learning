import { useEffect, useRef, useState } from 'react';
import api from '../../lib/api';

interface ChatMessage {
  message_id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at?: string;
  tokens_used?: number;
}

interface ChatConversation {
  conversation_id: string;
  title: string | null;
  context_type: string | null;
  context_id: string | null;
  last_message_at: string;
}

interface AIChatProps {
  exerciseId?: string;
  codeSnippet?: string;
  courseId?: string;
  onClose?: () => void;
  isOpen?: boolean;
  onError?: (message: string) => void;
}

export default function AIChat({
  exerciseId,
  codeSnippet,
  courseId,
  onClose,
  isOpen = true,
  onError,
}: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load conversation from database on mount
  useEffect(() => {
    const loadConversation = async () => {
      try {
        setInitialLoading(true);
        console.log('[AIChat] Loading conversations... exerciseId:', exerciseId, 'courseId:', courseId);

        // Get conversations and find one matching context
        const response = await api.get('/chat/conversations', {
          params: { limit: 50 }
        });

        console.log('[AIChat] API response:', response.data);
        const conversations = response.data.data?.conversations || [];
        console.log('[AIChat] Found conversations:', conversations.length);

        // Find matching conversation by context
        let matchingConv = null;
        if (exerciseId) {
          matchingConv = conversations.find((c: ChatConversation) =>
            c.context_type === 'exercise' && c.context_id === exerciseId
          );
          console.log('[AIChat] Looking for exercise context, found:', matchingConv);
        } else if (courseId) {
          matchingConv = conversations.find((c: ChatConversation) =>
            c.context_type === 'course' && c.context_id === courseId
          );
          console.log('[AIChat] Looking for course context, found:', matchingConv);
        } else {
          // Find general conversation (no context) or most recent one
          matchingConv = conversations.find((c: ChatConversation) =>
            !c.context_type || c.context_type === 'general'
          );
          // If no general context found, just use the most recent conversation
          if (!matchingConv && conversations.length > 0) {
            matchingConv = conversations[0]; // Already sorted by last_message_at DESC
            console.log('[AIChat] No general context, using most recent:', matchingConv);
          }
        }

        if (matchingConv) {
          console.log('[AIChat] Loading messages for conversation:', matchingConv.conversation_id);
          // Load messages for this conversation
          const convResponse = await api.get(`/chat/conversations/${matchingConv.conversation_id}`);
          console.log('[AIChat] Messages loaded:', convResponse.data);
          setConversationId(matchingConv.conversation_id);
          setMessages(convResponse.data.data?.messages || []);
        } else {
          console.log('[AIChat] No matching conversation found, starting fresh');
        }
      } catch (error: any) {
        console.error('[AIChat] Error loading conversation:', error);
        console.error('[AIChat] Error details:', error.response?.data || error.message);
        // Don't show error to user - just start fresh
      } finally {
        setInitialLoading(false);
      }
    };

    if (isOpen) {
      loadConversation();
    }
  }, [isOpen, exerciseId, courseId]);


  // Auto-scroll to bottom when new message arrives
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current && !initialLoading) {
      inputRef.current.focus();
    }
  }, [isOpen, initialLoading]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || loading) return;

    const userMessageContent = inputText.trim();

    // Add user message immediately (optimistic update)
    const tempUserMessage: ChatMessage = {
      role: 'user',
      content: userMessageContent,
    };

    setMessages((prev) => [...prev, tempUserMessage]);
    setInputText('');
    setLoading(true);

    try {
      // Build context
      const context: { type?: string; id?: string; codeSnippet?: string } = {};
      if (exerciseId) {
        context.type = 'exercise';
        context.id = exerciseId;
      } else if (courseId) {
        context.type = 'course';
        context.id = courseId;
      }
      if (codeSnippet) {
        context.codeSnippet = codeSnippet;
      }

      // Call Chat API
      const response = await api.post('/chat/conversations', {
        conversation_id: conversationId,
        message: userMessageContent,
        context: Object.keys(context).length > 0 ? context : undefined,
      });

      const data = response.data.data;

      // Update conversation ID if new
      if (!conversationId && data.conversation_id) {
        setConversationId(data.conversation_id);
      }

      // Replace temp message with actual messages from API
      setMessages((prev) => {
        // Remove temp user message and add actual messages
        const withoutTemp = prev.slice(0, -1);
        return [...withoutTemp, data.user_message, data.assistant_message];
      });
    } catch (error: any) {
      console.error('[AIChat] Error sending message:', error);
      const errorMessage = error.response?.data?.error?.message || error.message || 'Không thể gửi tin nhắn. Vui lòng thử lại.';

      if (onError) {
        onError(errorMessage);
      } else {
        alert(errorMessage);
      }

      // Remove the temp user message on error
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = async () => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    if (!confirm('Bạn có chắc muốn xóa cuộc hội thoại này?')) return;

    try {
      await api.delete(`/chat/conversations/${conversationId}`);
      setMessages([]);
      setConversationId(null);
    } catch (error) {
      console.error('[AIChat] Error clearing chat:', error);
      if (onError) {
        onError('Không thể xóa cuộc hội thoại. Vui lòng thử lại.');
      }
    }
  };

  const formatMessage = (content: string) => {
    let formatted = content;

    // Split by code blocks first to preserve them
    const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g;
    const codeBlocks: string[] = [];
    formatted = formatted.replace(codeBlockRegex, (match, lang, code) => {
      const id = `__CODE_BLOCK_${codeBlocks.length}__`;
      codeBlocks.push(`<pre class="bg-gray-900 text-gray-100 p-4 rounded-lg mt-3 mb-3 overflow-x-auto text-sm"><code>${code.trim()}</code></pre>`);
      return id;
    });

    // Headings (process in order from most specific to least)
    formatted = formatted.replace(/^###\s+(.+)$/gm, '<h3 class="text-lg font-bold mt-4 mb-2 text-gray-900">$1</h3>');
    formatted = formatted.replace(/^##\s+(.+)$/gm, '<h2 class="text-xl font-bold mt-5 mb-3 text-gray-900">$1</h2>');
    formatted = formatted.replace(/^#\s+(.+)$/gm, '<h1 class="text-2xl font-bold mt-6 mb-4 text-gray-900">$1</h1>');

    // Inline code (only outside code blocks)
    formatted = formatted.replace(/`([^`\n]+)`/g, '<code class="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>');

    // Bold and italic
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>');
    formatted = formatted.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em class="italic">$1</em>');

    // Links
    formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 underline">$1</a>');

    // Blockquotes
    formatted = formatted.replace(/^>\s+(.+)$/gm, '<blockquote class="border-l-4 border-blue-400 pl-4 my-3 italic text-gray-700 bg-blue-50 py-2 rounded-r">$1</blockquote>');

    // Unordered lists - group consecutive list items
    const lines = formatted.split('\n');
    let inList = false;
    let listItems: string[] = [];
    const processedLines: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const listMatch = line.match(/^[-*]\s+(.+)$/);

      if (listMatch) {
        if (!inList) {
          inList = true;
          listItems = [];
        }
        listItems.push(`<li class="mb-1">${listMatch[1]}</li>`);
      } else {
        if (inList) {
          processedLines.push(`<ul class="list-disc list-inside my-3 space-y-1 ml-4">${listItems.join('')}</ul>`);
          listItems = [];
          inList = false;
        }
        processedLines.push(line);
      }
    }
    if (inList) {
      processedLines.push(`<ul class="list-disc list-inside my-3 space-y-1 ml-4">${listItems.join('')}</ul>`);
    }
    formatted = processedLines.join('\n');

    // Ordered lists - similar processing
    const olLines = formatted.split('\n');
    let inOrderedList = false;
    let orderedItems: string[] = [];
    const olProcessed: string[] = [];

    for (let i = 0; i < olLines.length; i++) {
      const line = olLines[i];
      const olMatch = line.match(/^\d+\.\s+(.+)$/);

      if (olMatch) {
        if (!inOrderedList) {
          inOrderedList = true;
          orderedItems = [];
        }
        orderedItems.push(`<li class="mb-1">${olMatch[1]}</li>`);
      } else {
        if (inOrderedList) {
          olProcessed.push(`<ol class="list-decimal list-inside my-3 space-y-1 ml-4">${orderedItems.join('')}</ol>`);
          orderedItems = [];
          inOrderedList = false;
        }
        olProcessed.push(line);
      }
    }
    if (inOrderedList) {
      olProcessed.push(`<ol class="list-decimal list-inside my-3 space-y-1 ml-4">${orderedItems.join('')}</ol>`);
    }
    formatted = olProcessed.join('\n');

    // Horizontal rule
    formatted = formatted.replace(/^---+$/gm, '<hr class="my-4 border-gray-300" />');

    // Restore code blocks
    codeBlocks.forEach((block, index) => {
      formatted = formatted.replace(`__CODE_BLOCK_${index}__`, block);
    });

    // Process paragraphs - split by double line breaks, but preserve block elements
    const paragraphs = formatted.split(/\n\n+/);
    formatted = paragraphs.map(p => {
      p = p.trim();
      if (!p) return '';

      // Don't wrap block elements in paragraphs
      if (/^<(h[1-6]|ul|ol|pre|blockquote|hr)/.test(p)) {
        return p;
      }

      // Replace single line breaks with <br> for paragraphs
      p = p.replace(/\n/g, '<br />');
      return `<p class="mb-3 leading-relaxed">${p}</p>`;
    }).join('');

    return formatted;
  };

  if (!isOpen) return null;

  return (
    <div className="flex flex-col h-full bg-white border-l border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-teal-500 text-white">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-sm">AI Assistant</h3>
            <p className="text-xs text-white/80">Hỏi bất kỳ điều gì về lập trình</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              onClick={handleClearChat}
              className="p-1.5 hover:bg-white/20 rounded transition-colors"
              title="Xóa lịch sử chat"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/20 rounded transition-colors"
              title="Đóng"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {initialLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <div className="mb-4">
              <svg
                className="w-16 h-16 mx-auto text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                />
              </svg>
            </div>
            <p className="text-sm">Bắt đầu trò chuyện với AI Assistant</p>
            <p className="text-xs mt-1">Hỏi về code, debug, hoặc các khái niệm lập trình</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <div
              key={message.message_id || index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
            >
              <div
                className={`max-w-[85%] rounded-lg p-3 ${message.role === 'user'
                  ? 'bg-gradient-to-r from-blue-500 to-teal-500 text-white'
                  : 'bg-white border border-gray-200 text-gray-800'
                  }`}
              >
                <div
                  className="text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: formatMessage(message.content) }}
                />
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-xs text-gray-500">AI đang suy nghĩ...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Nhập câu hỏi của bạn... (Enter để gửi, Shift+Enter để xuống dòng)"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            rows={2}
            disabled={loading || initialLoading}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputText.trim() || loading || initialLoading}
            className="px-6 py-2 bg-gradient-to-r from-blue-500 to-teal-500 text-white rounded-lg font-medium hover:from-blue-600 hover:to-teal-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </button>
        </div>
        {codeSnippet && (
          <p className="text-xs text-gray-500 mt-2">
            💡 AI có thể xem code của bạn để hỗ trợ tốt hơn
          </p>
        )}
      </div>
    </div>
  );
}
