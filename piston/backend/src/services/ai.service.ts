import OpenAI from 'openai';
import { config } from '../config/env';
import { query } from '../config/database';
import { logger } from '../utils/logger';
import { SettingRepository } from '../repositories/setting.repository';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export class AIService {
  private openai: OpenAI | null = null;
  private settingRepository: SettingRepository;

  constructor() {
    this.settingRepository = new SettingRepository();
    this.initializeOpenAI();
  }

  private async initializeOpenAI() {
    try {
      // Try to get API key from settings first, fallback to .env
      const apiKeySetting = await this.settingRepository.findByKey('openai_api_key');
      const apiKey = apiKeySetting?.setting_value || config.openai.apiKey;

      if (apiKey) {
        this.openai = new OpenAI({
          apiKey: apiKey,
        });
        logger.info('OpenAI client initialized successfully');
      } else {
        logger.warn('OpenAI API key not configured in settings or .env');
      }
    } catch (error) {
      logger.error('Failed to initialize OpenAI client', error);
      // Fallback to .env config
      if (config.openai.apiKey) {
        this.openai = new OpenAI({
          apiKey: config.openai.apiKey,
        });
      }
    }
  }

  private async getModel(): Promise<string> {
    try {
      const modelSetting = await this.settingRepository.findByKey('openai_model');
      return modelSetting?.setting_value || 'gpt-4o-mini';
    } catch (error) {
      logger.error('Failed to get OpenAI model from settings', error);
      return 'gpt-4o-mini';
    }
  }

  private async getOpenAIClient(): Promise<OpenAI> {
    // Reinitialize if needed (in case API key was updated)
    if (!this.openai) {
      await this.initializeOpenAI();
    }

    if (!this.openai) {
      throw new Error('OpenAI API key not configured. Please configure it in Settings.');
    }

    return this.openai;
  }

  async chat(
    userId: string,
    messages: ChatMessage[],
    context?: {
      exerciseId?: string;
      courseId?: string;
      codeSnippet?: string;
    }
  ): Promise<{ response: string; tokensUsed?: number }> {
    const startTime = Date.now();

    try {
      const openaiClient = await this.getOpenAIClient();
      const model = await this.getModel();

      // Build system message with context
      let systemMessage = 'You are a helpful programming tutor. Help students learn programming by explaining concepts, debugging code, and providing guidance.';

      if (context?.codeSnippet) {
        systemMessage += `\n\nThe student is working on the following code:\n\`\`\`\n${context.codeSnippet}\n\`\`\``;
      }

      // Prepare messages
      const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: 'system', content: systemMessage },
        ...messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      ];

      // Call OpenAI API
      const completion = await openaiClient.chat.completions.create({
        model: model,
        messages: chatMessages,
        temperature: 0.7,
        max_tokens: 1000,
      });

      const response = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
      const tokensUsed = completion.usage?.total_tokens || 0;
      const responseTime = Date.now() - startTime;

      // Log interaction to database
      await this.logInteraction(userId, messages, response, tokensUsed, responseTime, context, true, undefined, model);

      return { response, tokensUsed };
    } catch (error: any) {
      logger.error('OpenAI API error', error);

      // Log failed interaction - get model or fallback
      let errorModel: string;
      try {
        errorModel = await this.getModel();
      } catch {
        errorModel = 'gpt-4o-mini';
      }

      await this.logInteraction(
        userId,
        messages,
        '',
        0,
        Date.now() - startTime,
        context,
        false,
        error.message,
        errorModel
      );

      throw new Error(`AI service error: ${error.message || 'Unknown error'}`);
    }
  }

  async codeReview(
    userId: string,
    code: string,
    language: string,
    exerciseId?: string,
    submissionStatus?: string,
    errorMessage?: string,
    testCaseResults?: any[]
  ): Promise<{ review: string; suggestions: string; qualityScore: number }> {
    const startTime = Date.now();

    try {
      const openaiClient = await this.getOpenAIClient();
      const model = await this.getModel();

      let contextInfo = '';
      if (submissionStatus) {
        contextInfo += `\nTrạng thái nộp bài: ${submissionStatus}`;
        if (submissionStatus === 'failed' || submissionStatus === 'error') {
          if (errorMessage) {
            contextInfo += `\nLỗi gặp phải: ${errorMessage}`;
          }
          if (testCaseResults && testCaseResults.length > 0) {
            const failedTests = testCaseResults.filter(r => !r.isPassed);
            if (failedTests.length > 0) {
              contextInfo += `\nThông tin test case thất bại: ${JSON.stringify(failedTests.map(t => ({
                input: t.input,
                expected: t.expectedOutput,
                actual: t.actualOutput,
                error: t.errorMessage
              })))}`;
            }
          }
        } else if (submissionStatus === 'passed') {
          contextInfo += `\nBài làm đã vượt qua tất cả test case. Hãy tập trung vào việc tối ưu hóa hiệu năng, độ sạch của code (clean code) và các best practices.`;
        }
      }

      const systemMessage = `You are an expert code reviewer. Review the following ${language} code and provide feedback in Vietnamese. Your response must include:
1. A detailed review comment (nội dung đánh giá chi tiết)
2. Suggestions for improvement (gợi ý cải thiện)
3. A code quality score from 0 to 10 (điểm chất lượng từ 0 đến 10)

Bối cảnh bài nộp: ${contextInfo || 'Không có thông tin bổ sung'}

Code to review:
\`\`\`${language}
${code}
\`\`\`

Format your response as JSON:
{
  "review": "your review comment",
  "suggestions": "suggestions for improvement",
  "qualityScore": 8.5
}`;

      const completion = await openaiClient.chat.completions.create({
        model: model,
        messages: [
          { role: 'system', content: systemMessage },
          { role: 'user', content: 'Please review this code.' },
        ],
        temperature: 0.3,
        max_tokens: 1500,
      });

      const response = completion.choices[0]?.message?.content || '';
      const tokensUsed = completion.usage?.total_tokens || 0;

      // Parse JSON response
      let reviewData: { review: string; suggestions: string; qualityScore: number };
      try {
        reviewData = JSON.parse(response);
      } catch {
        // Fallback if JSON parsing fails
        reviewData = {
          review: response,
          suggestions: 'Please review the code structure and best practices.',
          qualityScore: 5.0,
        };
      }

      // Log interaction
      await this.logInteraction(
        userId,
        [{ role: 'user', content: `Code review request for ${language} code` }],
        reviewData.review,
        tokensUsed,
        Date.now() - startTime,
        { exerciseId },
        true,
        undefined,
        model
      );

      return reviewData;
    } catch (error: any) {
      logger.error('OpenAI code review error', error);
      throw new Error(`Code review error: ${error.message || 'Unknown error'}`);
    }
  }

  private async logInteraction(
    userId: string,
    inputMessages: ChatMessage[],
    aiResponse: string,
    tokensUsed: number,
    responseTimeMs: number,
    context?: { exerciseId?: string; courseId?: string },
    isSuccessful: boolean = true,
    errorMessage?: string,
    model: string = 'gpt-4o-mini'
  ): Promise<void> {
    try {
      const inputData = JSON.stringify({
        messages: inputMessages,
        context,
      });

      await query(
        `INSERT INTO ai_interactions (
          user_id, interaction_type, input_data, ai_response,
          ai_model, tokens_used, response_time_ms, is_successful, error_message
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          userId,
          'qa',
          inputData,
          aiResponse,
          model,
          tokensUsed,
          responseTimeMs,
          isSuccessful,
          errorMessage || null,
        ]
      );
    } catch (error) {
      logger.error('Failed to log AI interaction', error);
      // Don't throw, just log the error
    }
  }
}
