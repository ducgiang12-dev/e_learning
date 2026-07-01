import { TestCaseRepository, TestCase } from '../repositories/testcase.repository';
import { ExerciseRepository } from '../repositories/exercise.repository';
import { NotFoundError } from '../utils/errors';
import { PaginationParams, PaginatedResult } from '../utils/helpers';

export class TestCaseService {
  private testCaseRepository: TestCaseRepository;
  private exerciseRepository: ExerciseRepository;

  constructor() {
    this.testCaseRepository = new TestCaseRepository();
    this.exerciseRepository = new ExerciseRepository();
  }

  async getAllTestCases(pagination: PaginationParams, filters?: {
    exercise_id?: string;
    is_hidden?: boolean;
  }): Promise<PaginatedResult<TestCase>> {
    return this.testCaseRepository.findAll(pagination, filters);
  }

  async getTestCaseById(testCaseId: string): Promise<TestCase> {
    const testCase = await this.testCaseRepository.findById(testCaseId);
    if (!testCase) {
      throw new NotFoundError('Test Case');
    }
    return testCase;
  }

  async getTestCasesByExerciseId(exerciseId: string): Promise<TestCase[]> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }
    return this.testCaseRepository.findByExerciseId(exerciseId);
  }

  async createTestCase(testCaseData: {
    exercise_id: string;
    input_data: string;
    expected_output: string;
    is_hidden?: boolean;
    points?: number;
    description?: string | null;
    order_index?: number;
  }): Promise<TestCase> {
    // Verify exercise exists
    const exercise = await this.exerciseRepository.findById(testCaseData.exercise_id);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }

    return this.testCaseRepository.create(testCaseData);
  }

  async updateTestCase(testCaseId: string, testCaseData: {
    input_data?: string;
    expected_output?: string;
    is_hidden?: boolean;
    points?: number;
    description?: string | null;
    order_index?: number;
  }): Promise<TestCase> {
    const testCase = await this.testCaseRepository.findById(testCaseId);
    if (!testCase) {
      throw new NotFoundError('Test Case');
    }

    const updated = await this.testCaseRepository.update(testCaseId, testCaseData);
    if (!updated) {
      throw new NotFoundError('Test Case');
    }
    return updated;
  }

  async deleteTestCase(testCaseId: string): Promise<void> {
    const testCase = await this.testCaseRepository.findById(testCaseId);
    if (!testCase) {
      throw new NotFoundError('Test Case');
    }
    await this.testCaseRepository.delete(testCaseId);
  }
}












