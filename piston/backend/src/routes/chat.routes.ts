import { Router } from 'express';
import { ChatController } from '../controllers/chat.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validator';
import { z } from 'zod';

const router = Router();
const chatController = new ChatController();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const sendMessageSchema = z.object({
    body: z.object({
        conversation_id: z.string().uuid().optional().nullable(),
        message: z.string().min(1, 'Tin nhắn không được để trống'),
        context: z.object({
            type: z.enum(['general', 'exercise', 'course']).optional(),
            id: z.string().uuid().optional(),
            codeSnippet: z.string().optional(),
        }).optional(),
    }),
});

const archiveSchema = z.object({
    body: z.object({
        archived: z.boolean(),
    }),
});

// Routes
// GET /api/chat/conversations - Lấy danh sách conversations
router.get('/conversations', chatController.getConversations);

// GET /api/chat/conversations/:conversationId - Lấy chi tiết conversation
router.get('/conversations/:conversationId', chatController.getConversation);

// POST /api/chat/conversations - Gửi tin nhắn (tạo mới hoặc tiếp tục conversation)
router.post('/conversations', validate(sendMessageSchema), chatController.sendMessage);

// DELETE /api/chat/conversations/:conversationId - Xóa conversation
router.delete('/conversations/:conversationId', chatController.deleteConversation);

// PATCH /api/chat/conversations/:conversationId/archive - Archive/Unarchive
router.patch(
    '/conversations/:conversationId/archive',
    validate(archiveSchema),
    chatController.archiveConversation
);

// DELETE /api/chat/messages/:messageId - Xóa tin nhắn (soft delete)
router.delete('/messages/:messageId', chatController.deleteMessage);

export default router;
