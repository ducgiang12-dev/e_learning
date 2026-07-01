import { SubmissionRepository, Submission } from '../repositories/submission.repository';
import { ExerciseRepository } from '../repositories/exercise.repository';
import { UserRepository } from '../repositories/user.repository';
import { NotFoundError } from '../utils/errors';
import { PaginationParams, PaginatedResult } from '../utils/helpers';
import { CodeExecutionService } from './code-execution.service';
import { logger } from '../utils/logger';

export class SubmissionService {
  private submissionRepository: SubmissionRepository;
  private exerciseRepository: ExerciseRepository;
  private userRepository: UserRepository;
  private codeExecutionService: CodeExecutionService;

  constructor() {
    this.submissionRepository = new SubmissionRepository();
    this.exerciseRepository = new ExerciseRepository();
    this.userRepository = new UserRepository();
    this.codeExecutionService = new CodeExecutionService();
  }

  async getAllSubmissions(pagination: PaginationParams, filters?: {
    user_id?: string;
    exercise_id?: string;
    status?: string;
    programming_language?: string;
  }): Promise<PaginatedResult<Submission>> {
    return this.submissionRepository.findAll(pagination, filters);
  }

  async getSubmissionById(submissionId: string): Promise<Submission> {
    const submission = await this.submissionRepository.findById(submissionId);
    if (!submission) {
      throw new NotFoundError('Submission');
    }
    return submission;
  }

  async getSubmissionsByUserId(userId: string): Promise<Submission[]> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    return this.submissionRepository.findByUserId(userId);
  }

  async getSubmissionsByExerciseId(exerciseId: string): Promise<Submission[]> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }
    return this.submissionRepository.findByExerciseId(exerciseId);
  }

  async createSubmission(submissionData: {
    user_id: string;
    exercise_id: string;
    source_code: string;
    programming_language: string;
    attempt_number?: number;
  }): Promise<Submission> {
    // Verify user exists
    const user = await this.userRepository.findById(submissionData.user_id);
    if (!user) {
      throw new NotFoundError('User');
    }

    // Verify exercise exists
    const exercise = await this.exerciseRepository.findById(submissionData.exercise_id);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }

    // Get next attempt number if not provided
    if (!submissionData.attempt_number) {
      const userSubmissions = await this.submissionRepository.findByUserId(submissionData.user_id);
      const exerciseSubmissions = userSubmissions.filter(s => s.exercise_id === submissionData.exercise_id);
      submissionData.attempt_number = exerciseSubmissions.length + 1;
    }

    return this.submissionRepository.create(submissionData);
  }

  async updateSubmission(submissionId: string, submissionData: {
    score?: number | null;
    status?: string;
    execution_time_ms?: number | null;
    memory_usage_mb?: number | null;
    passed_test_cases?: number;
    total_test_cases?: number;
    is_completed?: boolean;
    execution_result?: any | null;
    error_message?: string | null;
  }): Promise<Submission> {
    const submission = await this.submissionRepository.findById(submissionId);
    if (!submission) {
      throw new NotFoundError('Submission');
    }

    const updated = await this.submissionRepository.update(submissionId, submissionData);
    if (!updated) {
      throw new NotFoundError('Submission');
    }
    return updated;
  }

  async deleteSubmission(submissionId: string): Promise<void> {
    const submission = await this.submissionRepository.findById(submissionId);
    if (!submission) {
      throw new NotFoundError('Submission');
    }
    await this.submissionRepository.delete(submissionId);
  }

  /**
   * Submit code and automatically execute and grade it
   */
  async submitAndExecute(submissionData: {
    user_id: string;
    exercise_id: string;
    source_code: string;
    programming_language: string;
    attempt_number?: number;
  }): Promise<Submission> {
    // Verify user exists
    const user = await this.userRepository.findById(submissionData.user_id);
    if (!user) {
      throw new NotFoundError('User');
    }

    // Verify exercise exists
    const exercise = await this.exerciseRepository.findById(submissionData.exercise_id);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }

    // Get test cases for the exercise
    const testCases = await this.exerciseRepository.findTestCasesByExerciseId(
      submissionData.exercise_id
    );

    if (testCases.length === 0) {
      throw new Error('No test cases found for this exercise');
    }

    // Get next attempt number if not provided
    if (!submissionData.attempt_number) {
      const userSubmissions = await this.submissionRepository.findByUserId(submissionData.user_id);
      const exerciseSubmissions = userSubmissions.filter(
        (s) => s.exercise_id === submissionData.exercise_id
      );
      submissionData.attempt_number = exerciseSubmissions.length + 1;
    }

    // Create submission with pending status
    const submission = await this.submissionRepository.create({
      ...submissionData,
      status: 'pending',
    });

    try {
      logger.info('[SubmissionService] Starting code execution', {
        submissionId: submission.submission_id,
        exerciseId: submissionData.exercise_id,
        language: submissionData.programming_language,
        testCasesCount: testCases.length,
      });

      // Execute code against test cases
      const executionResult = await this.codeExecutionService.executeSubmission(
        submissionData.source_code,
        submissionData.programming_language,
        testCases,
        {
          timeout: exercise.time_limit_minutes
            ? exercise.time_limit_minutes * 60 * 1000
            : undefined,
        }
      );

      // Ensure score is a number (not string) and round to 2 decimal places
      let score: number;
      if (typeof executionResult.score === 'number') {
        score = Math.round(executionResult.score * 100) / 100;
      } else {
        score = parseFloat(String(executionResult.score || 0)) || 0;
      }
      
      // Clamp score to valid range (0 to max_score)
      if (score < 0) score = 0;
      const maxScore = exercise.max_score || 100;
      if (score > maxScore) score = maxScore;
      
      logger.info('[SubmissionService] Code execution completed', {
        submissionId: submission.submission_id,
        status: executionResult.status,
        score: score,
        originalScore: executionResult.score,
        exerciseMaxScore: exercise.max_score,
        passedTestCases: executionResult.passed_test_cases,
        totalTestCases: executionResult.total_test_cases,
        scoreAfterClamp: score,
      });

      // Update submission with results
      const updatedSubmission = await this.submissionRepository.update(submission.submission_id, {
        score: score,
        status: executionResult.status,
        execution_time_ms: executionResult.execution_time_ms,
        memory_usage_mb: executionResult.memory_usage_mb,
        passed_test_cases: executionResult.passed_test_cases,
        total_test_cases: executionResult.total_test_cases,
        is_completed: true,
        execution_result: executionResult.test_results,
        error_message: executionResult.error_message || null,
      });

      return updatedSubmission!;
    } catch (error: any) {
      logger.error('[SubmissionService] Code execution failed', {
        submissionId: submission.submission_id,
        error: error.message,
        errorName: error.name,
      });

      // Update submission with error status
      const errorMessage = error.message || 'Failed to execute code';
      await this.submissionRepository.update(submission.submission_id, {
        status: 'error',
        error_message: errorMessage,
        is_completed: true,
      });

      // Re-fetch to return updated submission
      const updatedSubmission = await this.submissionRepository.findById(submission.submission_id);
      if (!updatedSubmission) {
        throw new NotFoundError('Submission');
      }

      throw error;
    }
  }
}
