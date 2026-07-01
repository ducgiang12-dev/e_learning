import { ExerciseRepository } from '../repositories/exercise.repository';
import { LessonRepository } from '../repositories/lesson.repository';
import { CourseRepository } from '../repositories/course.repository';
import { NotFoundError } from '../utils/errors';
import { Exercise, TestCase } from '../types';
import { PaginationParams, PaginatedResult } from '../utils/helpers';

export class ExerciseService {
  private exerciseRepository: ExerciseRepository;
  private lessonRepository: LessonRepository;
  private courseRepository: CourseRepository;

  constructor() {
    this.exerciseRepository = new ExerciseRepository();
    this.lessonRepository = new LessonRepository();
    this.courseRepository = new CourseRepository();
  }

  async getAllExercises(pagination: PaginationParams, filters?: {
    course_id?: string;
    lesson_id?: string;
    is_active?: boolean;
  }): Promise<PaginatedResult<Exercise>> {
    return this.exerciseRepository.findAll(pagination, filters);
  }

  async getExercisesByLessonId(lessonId: string): Promise<Exercise[]> {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson');
    }
    return this.exerciseRepository.findByLessonId(lessonId);
  }

  async getExercisesByCourseId(courseId: string): Promise<Exercise[]> {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course');
    }
    return this.exerciseRepository.findByCourseId(courseId);
  }

  async getExerciseById(exerciseId: string, includeTestCases: boolean = false): Promise<Exercise & { test_cases?: any[] }> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }
    
    if (includeTestCases) {
      const testCases = await this.exerciseRepository.findTestCasesByExerciseId(exerciseId);
      return { ...exercise, test_cases: testCases };
    }
    
    return exercise;
  }

  async createExercise(exerciseData: {
    lesson_id?: string;
    course_id: string;
    title: string;
    topic?: string;
    problem_description: string;
    sample_code?: string;
    sample_input?: string;
    sample_output?: string;
    expected_output?: string;
    difficulty?: number;
    max_score?: number;
    max_attempts?: number;
    time_limit_minutes?: number;
    due_date?: Date;
    order_index?: number;
    creator_id: string;
  }): Promise<Exercise> {
    // Verify course exists
    const course = await this.courseRepository.findById(exerciseData.course_id);
    if (!course) {
      throw new NotFoundError('Course');
    }

    // If lesson_id provided, verify lesson exists
    if (exerciseData.lesson_id) {
      const lesson = await this.lessonRepository.findById(exerciseData.lesson_id);
      if (!lesson) {
        throw new NotFoundError('Lesson');
      }
    }

    return this.exerciseRepository.create(exerciseData);
  }

  async updateExercise(exerciseId: string, exerciseData: Partial<Exercise>): Promise<Exercise> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }

    const updated = await this.exerciseRepository.update(exerciseId, exerciseData);
    if (!updated) {
      throw new NotFoundError('Exercise');
    }
    return updated;
  }

  async deleteExercise(exerciseId: string): Promise<void> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }
    await this.exerciseRepository.delete(exerciseId);
  }

  // Test Cases
  async getTestCasesByExerciseId(exerciseId: string): Promise<TestCase[]> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }
    return this.exerciseRepository.findTestCasesByExerciseId(exerciseId);
  }

  async createTestCase(testCaseData: {
    exercise_id: string;
    input_data: string;
    expected_output: string;
    is_hidden?: boolean;
    points?: number;
    description?: string;
    order_index?: number;
  }): Promise<TestCase> {
    const exercise = await this.exerciseRepository.findById(testCaseData.exercise_id);
    if (!exercise) {
      throw new NotFoundError('Exercise');
    }
    return this.exerciseRepository.createTestCase(testCaseData);
  }

  async updateTestCase(testCaseId: string, testCaseData: Partial<TestCase>): Promise<TestCase> {
    const updated = await this.exerciseRepository.updateTestCase(testCaseId, testCaseData);
    if (!updated) {
      throw new NotFoundError('Test case');
    }
    return updated;
  }

  async deleteTestCase(testCaseId: string): Promise<void> {
    await this.exerciseRepository.deleteTestCase(testCaseId);
  }
}
