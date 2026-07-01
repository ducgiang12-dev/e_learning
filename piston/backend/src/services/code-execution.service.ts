import { PistonService } from './piston.service';
import { TestCase } from '../types';
import {
  PistonExecuteResponse,
  TestCaseResult,
} from '../types/piston.types';
import {
  CodeExecutionError,
  CodeTimeoutError,
} from '../utils/piston-errors';
import { logger } from '../utils/logger';

export interface ExecutionResult {
  score: number;
  status: 'passed' | 'failed' | 'error';
  passed_test_cases: number;
  total_test_cases: number;
  execution_time_ms: number;
  memory_usage_mb: number;
  test_results: TestCaseResult[];
  error_message?: string;
}

export class CodeExecutionService {
  private pistonService: PistonService;
  private readonly DEFAULT_TIMEOUT = 100000; // 100 seconds
  private readonly MAX_CODE_LENGTH = 100 * 1024; // 100KB

  constructor() {
    this.pistonService = new PistonService();
  }

  /**
   * Execute submission against all test cases
   */
  async executeSubmission(
    code: string,
    language: string,
    testCases: TestCase[],
    options?: {
      timeout?: number;
      memoryLimit?: number;
    }
  ): Promise<ExecutionResult> {
    logger.info('[CodeExecutionService] Starting execution', {
      language,
      testCasesCount: testCases.length,
      codeLength: code.length,
      timeout: options?.timeout || this.DEFAULT_TIMEOUT,
    });

    // Validate code length
    if (code.length > this.MAX_CODE_LENGTH) {
      throw new CodeExecutionError(
        `Code exceeds maximum length of ${this.MAX_CODE_LENGTH / 1024}KB`
      );
    }

    const timeout = options?.timeout || this.DEFAULT_TIMEOUT;
    const testResults: TestCaseResult[] = [];
    let totalExecutionTime = 0;
    let totalMemoryUsage = 0;
    let compileError: string | null = null;

    // Execute each test case
    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      logger.debug(`[CodeExecutionService] Executing test case ${i + 1}/${testCases.length}`, {
        testCaseId: testCase.test_case_id,
        isHidden: testCase.is_hidden,
      });
      try {
        const result = await this.executeTestCase(
          code,
          language,
          testCase,
          timeout,
          options?.memoryLimit
        );

        testResults.push(result);
        totalExecutionTime += result.execution_time_ms;
        totalMemoryUsage += result.memory_usage_mb;

        // If compile error occurs, stop execution
        if (result.error_message && result.error_message.includes('compile')) {
          compileError = result.error_message;
          // Fill remaining test cases as failed
           for (let i = testResults.length; i < testCases.length; i++) {
         testResults.push({
           test_case_id: testCases[i].test_case_id,
           passed: false,
           actual_output: '',
           expected_output: testCases[i].expected_output,
           execution_time_ms: 0,
           memory_usage_mb: 0,
           error_message: compileError,
           is_hidden: testCases[i].is_hidden,
           input: testCases[i].input_data,
           points: testCases[i].points || 0,
         });
          }
          break;
        }
      } catch (error: any) {
        // Handle timeout or other errors
        const errorMessage =
          error instanceof CodeTimeoutError
            ? 'Execution timeout'
            : error.message || 'Unknown error';

        logger.error(`[CodeExecutionService] Test case ${i + 1} failed`, {
          testCaseId: testCase.test_case_id,
          error: errorMessage,
        });

        testResults.push({
          test_case_id: testCase.test_case_id,
          passed: false,
          actual_output: '',
          expected_output: testCase.expected_output,
          execution_time_ms: 0,
          memory_usage_mb: 0,
          error_message: errorMessage,
          is_hidden: testCase.is_hidden,
          input: testCase.input_data,
          points: testCase.points || 0,
        });

        // If it's a critical error, stop execution
        if (error instanceof CodeTimeoutError || error instanceof CodeExecutionError) {
          logger.error('[CodeExecutionService] Critical error, stopping execution', {
            error: errorMessage,
          });
          break;
        }
      }
    }

    // Calculate results
    const passedTestCases = testResults.filter((r) => r.passed).length;
    const totalTestCases = testCases.length;
    const score = this.calculateScore(testResults, testCases);
    const status = this.determineStatus(testResults, compileError);
    const avgExecutionTime = totalExecutionTime / testResults.length || 0;
    const avgMemoryUsage = totalMemoryUsage / testResults.length || 0;

    const result = {
      score,
      status,
      passed_test_cases: passedTestCases,
      total_test_cases: totalTestCases,
      execution_time_ms: Math.round(avgExecutionTime),
      memory_usage_mb: Math.round(avgMemoryUsage * 100) / 100, // Round to 2 decimal places
      test_results: testResults,
      error_message: compileError || undefined,
    };

    logger.info('[CodeExecutionService] Execution completed', {
      status,
      score,
      passedTestCases,
      totalTestCases,
      avgExecutionTime: Math.round(avgExecutionTime),
      avgMemoryUsage: Math.round(avgMemoryUsage * 100) / 100,
    });

    return result;
  }

  /**
   * Execute code against a single test case
   */
  private async executeTestCase(
    code: string,
    language: string,
    testCase: TestCase,
    timeout: number,
    memoryLimit?: number
  ): Promise<TestCaseResult> {
    try {
      logger.info('[CodeExecutionService] Executing test case via Piston API', {
        testCaseId: testCase.test_case_id,
        language,
        input: testCase.input_data,
        timeout,
        codeLength: code.length,
      });

      const response = await this.pistonService.executeCode({
        language,
        code,
        stdin: testCase.input_data,
        compileTimeout: timeout,
        runTimeout: timeout,
        memoryLimit,
      });

      logger.info('[CodeExecutionService] Piston API response received', {
        testCaseId: testCase.test_case_id,
        hasCompile: !!response.compile,
        compileCode: response.compile?.code,
        compileStderr: response.compile?.stderr,
        runCode: response.run?.code,
        runStdout: response.run?.stdout,
        runStderr: response.run?.stderr,
        runWallTime: response.run?.wall_time,
        runMemory: response.run?.memory,
      });

      // Check for compile errors
      if (response.compile && response.compile.code !== 0) {
        logger.warn('[CodeExecutionService] Compile error detected', {
          testCaseId: testCase.test_case_id,
          compileCode: response.compile.code,
          compileStderr: response.compile.stderr,
        });
        return {
          test_case_id: testCase.test_case_id,
          passed: false,
          actual_output: '',
          expected_output: testCase.expected_output,
          execution_time_ms: response.compile.wall_time || 0,
          memory_usage_mb: response.compile.memory ? response.compile.memory / (1024 * 1024) : 0,
          error_message: `Compile error: ${response.compile.stderr}`,
          is_hidden: testCase.is_hidden,
          input: testCase.input_data,
          points: testCase.points || 0,
        };
      }

      // Check for runtime errors
      if (!response.run || response.run.code !== 0) {
        logger.warn('[CodeExecutionService] Runtime error detected', {
          testCaseId: testCase.test_case_id,
          runCode: response.run.code,
          runStderr: response.run.stderr,
          runStdout: response.run.stdout,
        });
        return {
          test_case_id: testCase.test_case_id,
          passed: false,
          actual_output: response.run.stdout || '',
          expected_output: testCase.expected_output,
          execution_time_ms: response.run.wall_time || 0,
          memory_usage_mb: response.run.memory ? response.run.memory / (1024 * 1024) : 0,
          error_message: response.run.stderr || `Exit code: ${response.run.code}`,
          is_hidden: testCase.is_hidden,
          input: testCase.input_data,
          points: testCase.points || 0,
        };
      }

      // Compare output
      const passed = this.compareOutput(response.run.stdout, testCase.expected_output);

      logger.info('[CodeExecutionService] Test case execution completed', {
        testCaseId: testCase.test_case_id,
        passed,
        actualOutput: response.run.stdout,
        expectedOutput: testCase.expected_output,
        executionTimeMs: response.run.wall_time,
      });

      return {
        test_case_id: testCase.test_case_id,
        passed,
        actual_output: response.run.stdout || '',
        expected_output: testCase.expected_output,
        execution_time_ms: response.run.wall_time || 0,
        memory_usage_mb: response.run.memory ? response.run.memory / (1024 * 1024) : 0,
        is_hidden: testCase.is_hidden,
        input: testCase.input_data,
        points: testCase.points || 0,
      };
    } catch (error: any) {
      logger.error('[CodeExecutionService] Error executing test case', {
        testCaseId: testCase.test_case_id,
        errorMessage: error.message,
        errorStack: error.stack,
        errorCode: error.code,
        errorResponse: error.response?.data,
        isAxiosError: error.isAxiosError,
      });

      // Handle timeout or API errors
      if (error.message?.includes('timeout') || error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        throw new CodeTimeoutError('Execution timeout');
      }

      throw new CodeExecutionError(
        error.message || 'Failed to execute code',
        error.stderr || error.response?.data?.message,
        error.exitCode || error.response?.status
      );
    }
  }

  /**
   * Compare actual output with expected output
   */
  private compareOutput(actual: string, expected: string): boolean {
    if (!actual && !expected) return true;
    if (!actual || !expected) return false;

    // Normalize outputs: trim whitespace, normalize line endings, and remove trailing newlines
    let normalizedActual = actual.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    let normalizedExpected = expected.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Remove trailing newlines (Piston API often adds \n at the end)
    normalizedActual = normalizedActual.replace(/\n+$/, '');
    normalizedExpected = normalizedExpected.replace(/\n+$/, '');

    // Log comparison for debugging
    logger.debug('[CodeExecutionService] Comparing outputs', {
      actual: `"${actual}"`,
      expected: `"${expected}"`,
      normalizedActual: `"${normalizedActual}"`,
      normalizedExpected: `"${normalizedExpected}"`,
      actualLength: actual.length,
      expectedLength: expected.length,
      normalizedActualLength: normalizedActual.length,
      normalizedExpectedLength: normalizedExpected.length,
      match: normalizedActual === normalizedExpected,
    });

    return normalizedActual === normalizedExpected;
  }

  /**
   * Calculate score based on test case results
   */
  private calculateScore(
    testResults: TestCaseResult[],
    testCases: TestCase[]
  ): number {
    let totalScore = 0;
    let maxScore = 0;

    logger.debug('[CodeExecutionService] Calculating score', {
      testResultsLength: testResults.length,
      testCasesLength: testCases.length,
    });

    for (let i = 0; i < testResults.length; i++) {
      const testCase = testCases[i];
      const result = testResults[i];

      // Convert points to number (handle string/undefined/null)
      const testCasePoints = Number(testCase.points) || 0;
      maxScore += testCasePoints;

      logger.debug(`[CodeExecutionService] Test case ${i + 1} score calculation`, {
        testCaseId: testCase.test_case_id,
        testCasePoints: testCasePoints,
        testCasePointsRaw: testCase.points,
        passed: result.passed,
        totalScoreBefore: totalScore,
      });

      if (result.passed) {
        totalScore += testCasePoints;
        logger.debug(`[CodeExecutionService] Test case ${i + 1} passed, added ${testCasePoints} points`, {
          totalScoreAfter: totalScore,
        });
      }
    }

    logger.info('[CodeExecutionService] Score calculation completed', {
      totalScore: totalScore,
      maxScore: maxScore,
      passedCount: testResults.filter((r) => r.passed).length,
    });

    // If no points assigned, calculate percentage
    if (maxScore === 0) {
      const passed = testResults.filter((r) => r.passed).length;
      return testResults.length > 0 ? (passed / testResults.length) * 100 : 0;
    }

    // Round to 2 decimal places
    const finalScore = Math.round(totalScore * 100) / 100;
    logger.debug('[CodeExecutionService] Final score', { finalScore });
    return finalScore;
  }

  /**
   * Determine submission status based on test results
   */
  private determineStatus(
    testResults: TestCaseResult[],
    compileError: string | null
  ): 'passed' | 'failed' | 'error' {
    if (compileError) {
      return 'error';
    }

    // Check if all test cases passed
    const allPassed = testResults.every((r) => r.passed);

    if (allPassed) {
      return 'passed';
    }

    // Check if there are any execution errors
    const hasErrors = testResults.some((r) => r.error_message);

    if (hasErrors) {
      return 'error';
    }

    return 'failed';
  }
}


