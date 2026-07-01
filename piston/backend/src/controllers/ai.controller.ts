import { Request, Response, NextFunction } from 'express';
import { AIService, ChatMessage } from '../services/ai.service';

export class AIController {
  private aiService: AIService;

  constructor() {
    this.aiService = new AIService();
  }

  chat = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { messages, context } = req.body;

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({
          success: false,
          error: { message: 'Messages array is required', statusCode: 400 },
        });
      }

      // Validate messages format
      const chatMessages: ChatMessage[] = messages.map((msg: any) => ({
        role: msg.role || 'user',
        content: msg.content || '',
      }));

      const result = await this.aiService.chat(userId, chatMessages, context);

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      next(error);
    }
  };

  codeReview = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const { code, language, exercise_id, submission_status, error_message, test_case_results } = req.body;

      if (!code || !language) {
        return res.status(400).json({
          success: false,
          error: { message: 'Code and language are required', statusCode: 400 },
        });
      }

      const result = await this.aiService.codeReview(
        userId,
        code,
        language,
        exercise_id,
        submission_status,
        error_message,
        test_case_results
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      next(error);
    }
  };
}
