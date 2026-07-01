import { Request, Response, NextFunction } from 'express';
import { SubmissionService } from '../../services/submission.service';
import { ExerciseService } from '../../services/exercise.service';
import { EnrollmentService } from '../../services/enrollment.service';
import { NotFoundError } from '../../utils/errors';

export class UserSubmissionController {
  private submissionService: SubmissionService;
  private exerciseService: ExerciseService;
  private enrollmentService: EnrollmentService;

  constructor() {
    this.submissionService = new SubmissionService();
    this.exerciseService = new ExerciseService();
    this.enrollmentService = new EnrollmentService();
  }

  /**
   * Submit code for an exercise
   * POST /api/exercises/:exerciseId/submit
   */
  submitCode = async (req: Request, res: Response, next: NextFunction) => {
    console.log('[SubmissionController] submitCode called', {
      params: req.params,
      body: {
        source_code_length: req.body.source_code?.length,
        programming_language: req.body.programming_language,
      },
      user: req.user ? { userId: req.user.userId } : 'No user',
    });
    
    try {
      const { exerciseId } = req.params;
      const userId = req.user!.userId;
      const { source_code, programming_language } = req.body;
      
      console.log('[SubmissionController] Processing submission', {
        exerciseId,
        userId,
        sourceCodeLength: source_code?.length,
        programmingLanguage: programming_language,
      });

      // Validate required fields
      if (!source_code || !programming_language) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'source_code and programming_language are required',
          },
        });
      }

      // Validate code length (max 100KB)
      const MAX_CODE_LENGTH = 100 * 1024;
      if (source_code.length > MAX_CODE_LENGTH) {
        return res.status(400).json({
          success: false,
          error: {
            message: `Code exceeds maximum length of ${MAX_CODE_LENGTH / 1024}KB`,
          },
        });
      }

      // Verify exercise exists
      const exercise = await this.exerciseService.getExerciseById(exerciseId);
      if (!exercise) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Exercise not found',
          },
        });
      }

      // Check if user is enrolled in the course
      const enrollment = await this.enrollmentService.getUserEnrollmentByCourseId(
        userId,
        exercise.course_id
      );

      if (!enrollment) {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Bạn cần đăng ký khóa học để nộp bài tập này',
          },
        });
      }

      // Check max attempts if specified
      if (exercise.max_attempts) {
        const userSubmissions = await this.submissionService.getSubmissionsByUserId(userId);
        const exerciseSubmissions = userSubmissions.filter(
          (s) => s.exercise_id === exerciseId
        );

        if (exerciseSubmissions.length >= exercise.max_attempts) {
          return res.status(400).json({
            success: false,
            error: {
              message: `Đã đạt số lần nộp tối đa (${exercise.max_attempts})`,
            },
          });
        }
      }

      // Submit and execute code
      const submission = await this.submissionService.submitAndExecute({
        user_id: userId,
        exercise_id: exerciseId,
        source_code,
        programming_language,
      });

      console.log('[SubmissionController] ========== SUBMISSION FROM SERVICE ==========');
      console.log('[SubmissionController] Submission ID:', submission.submission_id);
      console.log('[SubmissionController] Status:', submission.status);
      console.log('[SubmissionController] Score:', submission.score);
      console.log('[SubmissionController] Passed Test Cases:', submission.passed_test_cases);
      console.log('[SubmissionController] Total Test Cases:', submission.total_test_cases);
      console.log('[SubmissionController] Execution Result Type:', typeof submission.execution_result);
      console.log('[SubmissionController] Execution Result Is Array:', Array.isArray(submission.execution_result));
      console.log('[SubmissionController] Execution Result Length:', Array.isArray(submission.execution_result) ? submission.execution_result.length : 'N/A');
      
      // Get exercise with test cases to map input data
      const exerciseWithTestCases = await this.exerciseService.getExerciseById(exerciseId, true);
      const testCasesMap = new Map(
        (exerciseWithTestCases.test_cases || []).map((tc: any) => [tc.test_case_id, tc])
      );

      console.log('[SubmissionController] Test Cases Map Size:', testCasesMap.size);

      // Map test results to frontend format (camelCase) and filter hidden test cases
      const testResults = submission.execution_result
        ? (submission.execution_result as any[]).map((result: any, index: number) => {
            const testCase = testCasesMap.get(result.test_case_id);
            
            console.log(`[SubmissionController] ---------- Mapping Test Case #${index + 1} ----------`);
            console.log(`[SubmissionController] Test Case ID:`, result.test_case_id);
            console.log(`[SubmissionController] Passed:`, result.passed);
            console.log(`[SubmissionController] Is Hidden:`, result.is_hidden);
            console.log(`[SubmissionController] Input:`, result.input);
            console.log(`[SubmissionController] Expected Output:`, result.expected_output);
            console.log(`[SubmissionController] Actual Output:`, result.actual_output);
            console.log(`[SubmissionController] Error Message:`, result.error_message || 'None');
            console.log(`[SubmissionController] Execution Time (ms):`, result.execution_time_ms);
            console.log(`[SubmissionController] Memory Usage (MB):`, result.memory_usage_mb);
            
            // For hidden test cases, hide input and expected output
            if (result.is_hidden) {
              return {
                testCaseId: result.test_case_id,
                input: '[Hidden]',
                expectedOutput: '[Hidden]',
                actualOutput: result.passed ? '[Hidden]' : result.actual_output,
                isPassed: result.passed,
                executionTimeMs: result.execution_time_ms,
                memoryUsageMb: result.memory_usage_mb,
                errorMessage: result.error_message || null,
                points: result.points || testCase?.points || 0,
              };
            }
            
            // For visible test cases, return all details
            return {
              testCaseId: result.test_case_id,
              input: result.input || testCase?.input_data || '',
              expectedOutput: result.expected_output,
              actualOutput: result.actual_output,
              isPassed: result.passed,
              executionTimeMs: result.execution_time_ms,
              memoryUsageMb: result.memory_usage_mb,
              errorMessage: result.error_message || null,
              points: result.points || testCase?.points || 0,
            };
          })
        : [];

      console.log('[SubmissionController] ========== MAPPED TEST RESULTS ==========');
      console.log('[SubmissionController] Test Results Count:', testResults.length);
      testResults.forEach((tr, idx) => {
        console.log(`[SubmissionController] Test Result #${idx + 1}:`, {
          testCaseId: tr.testCaseId,
          isPassed: tr.isPassed,
          input: tr.input,
          expectedOutput: tr.expectedOutput,
          actualOutput: tr.actualOutput,
          errorMessage: tr.errorMessage,
        });
      });
      console.log('[SubmissionController] ========== END MAPPED TEST RESULTS ==========');

      res.json({
        success: true,
        data: {
          submission_id: submission.submission_id,
          user_id: submission.user_id,
          exercise_id: submission.exercise_id,
          source_code: submission.source_code,
          programming_language: submission.programming_language,
          submission_date: submission.submission_date,
          attempt_number: submission.attempt_number,
          score: submission.score,
          status: submission.status,
          execution_time_ms: submission.execution_time_ms,
          memory_usage_mb: submission.memory_usage_mb,
          passed_test_cases: submission.passed_test_cases,
          total_test_cases: submission.total_test_cases,
          is_completed: submission.is_completed,
          execution_result: testResults,
          error_message: submission.error_message,
        },
      });
    } catch (error: any) {
      next(error);
    }
  };
}
