import { Request, Response, NextFunction } from 'express';
import { ChatService } from '../services/chat.service';

export class ChatController {
    private chatService: ChatService;

    constructor() {
        this.chatService = new ChatService();
    }

    getConversations = async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            const userId = req.user!.userId;
            const limit = parseInt(req.query.limit as string) || 20;
            const offset = parseInt(req.query.offset as string) || 0;
            const archived = req.query.archived === 'true';

            const result = await this.chatService.getConversations(
                userId,
                limit,
                offset,
                archived
            );

            res.json({
                success: true,
                data: result,
            });
        } catch (error) {
            next(error);
        }
    };

    getConversation = async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            const userId = req.user!.userId;
            const { conversationId } = req.params;
            const limit = parseInt(req.query.limit as string) || 50;
            const beforeId = req.query.before as string | undefined;

            const result = await this.chatService.getConversation(
                userId,
                conversationId
            );

            res.json({
                success: true,
                data: result,
            });
        } catch (error) {
            next(error);
        }
    };

    sendMessage = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user!.userId;
            const { conversation_id, message, context } = req.body;

            const result = await this.chatService.sendMessage(
                userId,
                message,
                conversation_id || undefined,
                context
            );

            res.json({
                success: true,
                data: {
                    conversation_id: result.conversation.conversation_id,
                    user_message: result.userMessage,
                    assistant_message: result.assistantMessage,
                },
            });
        } catch (error) {
            next(error);
        }
    };

    deleteMessage = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user!.userId;
            const { messageId } = req.params;

            await this.chatService.deleteMessage(userId, messageId);

            res.json({
                success: true,
                message: 'Đã xóa tin nhắn',
            });
        } catch (error) {
            next(error);
        }
    };

    deleteConversation = async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            const userId = req.user!.userId;
            const { conversationId } = req.params;

            await this.chatService.deleteConversation(userId, conversationId);

            res.json({
                success: true,
                message: 'Đã xóa cuộc hội thoại',
            });
        } catch (error) {
            next(error);
        }
    };

    archiveConversation = async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            const userId = req.user!.userId;
            const { conversationId } = req.params;
            const { archived } = req.body;

            await this.chatService.archiveConversation(
                userId,
                conversationId,
                archived
            );

            res.json({
                success: true,
                message: archived ? 'Đã lưu trữ cuộc hội thoại' : 'Đã bỏ lưu trữ cuộc hội thoại',
            });
        } catch (error) {
            next(error);
        }
    };
}
