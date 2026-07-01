import { useState, FormEvent, useEffect } from 'react';
import api from '../../lib/api';

interface ExerciseFormData {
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
  due_date?: string;
  order_index?: number;
  is_active?: boolean;
}

interface ExerciseFormProps {
  exerciseId?: string;
  onSuccess?: () => void;
}

// Helper function to strip LaTeX syntax ($...$)
const stripLatexSyntax = (text: string): string => {
  if (!text) return text;
  return text.replace(/\$([^$]+)\$/g, '$1');
};

export default function ExerciseForm({ exerciseId: propExerciseId, onSuccess }: ExerciseFormProps) {
  // Get exerciseId from props or from URL
  const getExerciseId = (): string | undefined => {
    if (propExerciseId) return propExerciseId;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const match = path.match(/\/admin\/exercises\/([^/]+)$/);
      if (match && match[1] !== 'new') {
        return match[1];
      }
    }
    return undefined;
  };

  const exerciseId = getExerciseId();
  const [loading, setLoading] = useState(false);
  const [loadingExercise, setLoadingExercise] = useState(!!exerciseId);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [formData, setFormData] = useState<ExerciseFormData>({
    course_id: '',
    title: '',
    topic: '',
    problem_description: '',
    sample_code: '',
    sample_input: '',
    sample_output: '',
    expected_output: '',
    difficulty: 3,
    max_score: 10,
    max_attempts: 5,
    time_limit_minutes: undefined,
    due_date: '',
    order_index: 0,
    is_active: true,
  });

  useEffect(() => {
    fetchCourses();
    if (exerciseId) {
      loadExercise();
    }
  }, [exerciseId]);

  useEffect(() => {
    if (formData.course_id) {
      fetchLessons();
    } else {
      setLessons([]);
      setFormData((prev) => ({ ...prev, lesson_id: undefined }));
    }
  }, [formData.course_id]);

  const fetchCourses = async () => {
    try {
      setLoadingCourses(true);
      const response = await api.get('/admin/courses');
      setCourses(response.data.data || response.data || []);
    } catch (err: any) {
      console.error('Failed to fetch courses:', err);
    } finally {
      setLoadingCourses(false);
    }
  };

  const fetchLessons = async () => {
    try {
      setLoadingLessons(true);
      const response = await api.get('/admin/lessons', {
        params: { course_id: formData.course_id }
      });
      setLessons(response.data.data || response.data || []);
    } catch (err: any) {
      console.error('Failed to fetch lessons:', err);
    } finally {
      setLoadingLessons(false);
    }
  };

  const loadExercise = async () => {
    try {
      setLoadingExercise(true);
      const response = await api.get(`/admin/exercises/${exerciseId}`);
      const exercise = response.data.data || response.data;
      setFormData({
        course_id: exercise.course_id || '',
        lesson_id: exercise.lesson_id || undefined,
        title: exercise.title || exercise.exercise_title || '',
        topic: exercise.topic || '',
        problem_description: stripLatexSyntax(exercise.problem_description || exercise.exercise_description || ''),
        sample_code: exercise.sample_code || '',
        sample_input: exercise.sample_input || '',
        sample_output: exercise.sample_output || '',
        expected_output: exercise.expected_output || '',
        difficulty: exercise.difficulty || 3,
        max_score: exercise.max_score || 10,
        // Allow 0 for max_attempts (0 = unlimited), use !== undefined check instead of || operator
        max_attempts: exercise.max_attempts !== undefined && exercise.max_attempts !== null ? exercise.max_attempts : 5,
        time_limit_minutes: exercise.time_limit_minutes || undefined,
        due_date: exercise.due_date ? new Date(exercise.due_date).toISOString().slice(0, 16) : '',
        order_index: exercise.order_index || 0,
        is_active: exercise.is_active !== undefined ? exercise.is_active : true,
      });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải thông tin bài tập');
      console.error('Load exercise error:', err);
    } finally {
      setLoadingExercise(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData: any = {
        ...formData,
        difficulty: formData.difficulty ? parseInt(formData.difficulty.toString()) : undefined,
        max_score: formData.max_score ? parseFloat(formData.max_score.toString()) : undefined,
        // Allow 0 for max_attempts (0 = unlimited)
        max_attempts: formData.max_attempts !== undefined && formData.max_attempts !== null 
          ? parseInt(formData.max_attempts.toString()) 
          : undefined,
        time_limit_minutes: formData.time_limit_minutes ? parseInt(formData.time_limit_minutes.toString()) : undefined,
        order_index: formData.order_index ? parseInt(formData.order_index.toString()) : 0,
        due_date: formData.due_date ? new Date(formData.due_date).toISOString() : undefined,
      };

      // Clean up empty strings
      Object.keys(submitData).forEach((key) => {
        if (submitData[key] === '') {
          submitData[key] = undefined;
        }
      });

      if (exerciseId) {
        await api.put(`/admin/exercises/${exerciseId}`, submitData);
      } else {
        await api.post('/admin/exercises', submitData);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin/exercises';
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message || 
                          err.response?.data?.message || 
                          err.message || 
                          exerciseId ? 'Cập nhật bài tập thất bại' : 'Tạo bài tập thất bại';
      setError(errorMessage);
      console.error('Submit error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'difficulty' || name === 'max_attempts' || name === 'time_limit_minutes' || name === 'order_index'
        ? (value === '' ? undefined : parseInt(value, 10))
        : name === 'max_score'
        ? (value === '' ? undefined : parseFloat(value))
        : name === 'is_active'
        ? (e.target as HTMLInputElement).checked
        : value,
    }));
  };

  if (loadingExercise || loadingCourses) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 md:p-8">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
          {exerciseId ? 'Chỉnh Sửa Bài Tập' : 'Tạo Bài Tập Mới'}
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Course & Lesson Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="course_id" className="block text-sm font-medium text-gray-700 mb-2">
                Khóa Học <span className="text-red-500">*</span>
              </label>
              <select
                id="course_id"
                name="course_id"
                value={formData.course_id}
                onChange={handleChange}
                required
                disabled={!!exerciseId}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Chọn khóa học</option>
                {courses.map((course) => {
                  const courseId = (course as any).course_id || course.id;
                  return (
                    <option key={courseId} value={courseId}>
                      {course.course_name}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label htmlFor="lesson_id" className="block text-sm font-medium text-gray-700 mb-2">
                Bài Học (Tùy chọn)
              </label>
              <select
                id="lesson_id"
                name="lesson_id"
                value={formData.lesson_id || ''}
                onChange={handleChange}
                disabled={!formData.course_id || !!exerciseId || loadingLessons}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Không chọn (Bài tập khóa học)</option>
                {lessons.map((lesson) => {
                  const lessonId = (lesson as any).lesson_id || lesson.id;
                  return (
                    <option key={lessonId} value={lessonId}>
                      {lesson.title || lesson.lesson_title}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Tên Bài Tập <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Ví dụ: Tính tổng hai số"
            />
          </div>

          {/* Topic */}
          <div>
            <label htmlFor="topic" className="block text-sm font-medium text-gray-700 mb-2">
              Chủ Đề
            </label>
            <input
              type="text"
              id="topic"
              name="topic"
              value={formData.topic}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Ví dụ: Vòng lặp, Mảng, Đệ quy..."
            />
          </div>

          {/* Problem Description */}
          <div>
            <label htmlFor="problem_description" className="block text-sm font-medium text-gray-700 mb-2">
              Mô Tả Bài Tập <span className="text-red-500">*</span>
            </label>
            <textarea
              id="problem_description"
              name="problem_description"
              value={formData.problem_description}
              onChange={handleChange}
              required
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
              placeholder="Mô tả chi tiết bài tập..."
            />
          </div>

          {/* Difficulty, Max Score, Max Attempts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <div>
              <label htmlFor="difficulty" className="block text-sm font-medium text-gray-700 mb-2">
                Độ Khó (1-5)
              </label>
              <select
                id="difficulty"
                name="difficulty"
                value={formData.difficulty || 3}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              >
                <option value={1}>1 - Rất Dễ</option>
                <option value={2}>2 - Dễ</option>
                <option value={3}>3 - Trung Bình</option>
                <option value={4}>4 - Khó</option>
                <option value={5}>5 - Rất Khó</option>
              </select>
            </div>

            <div>
              <label htmlFor="max_score" className="block text-sm font-medium text-gray-700 mb-2">
                Điểm Tối Đa
              </label>
              <input
                type="number"
                id="max_score"
                name="max_score"
                value={formData.max_score || ''}
                onChange={handleChange}
                min="0"
                step="0.1"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="10"
              />
            </div>

            <div>
              <label htmlFor="max_attempts" className="block text-sm font-medium text-gray-700 mb-2">
                Số Lần Thử (0 = không giới hạn)
              </label>
              <input
                type="number"
                id="max_attempts"
                name="max_attempts"
                value={formData.max_attempts !== undefined && formData.max_attempts !== null ? formData.max_attempts : ''}
                onChange={handleChange}
                min="0"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="5"
              />
            </div>
          </div>

          {/* Time Limit & Order Index */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="time_limit_minutes" className="block text-sm font-medium text-gray-700 mb-2">
                Giới Hạn Thời Gian (phút)
              </label>
              <input
                type="number"
                id="time_limit_minutes"
                name="time_limit_minutes"
                value={formData.time_limit_minutes || ''}
                onChange={handleChange}
                min="1"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="60"
              />
            </div>

            <div>
              <label htmlFor="order_index" className="block text-sm font-medium text-gray-700 mb-2">
                Thứ Tự
              </label>
              <input
                type="number"
                id="order_index"
                name="order_index"
                value={formData.order_index || 0}
                onChange={handleChange}
                min="0"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="0"
              />
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label htmlFor="due_date" className="block text-sm font-medium text-gray-700 mb-2">
              Hạn Nộp
            </label>
            <input
              type="datetime-local"
              id="due_date"
              name="due_date"
              value={formData.due_date}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Sample Code */}
          <div>
            <label htmlFor="sample_code" className="block text-sm font-medium text-gray-700 mb-2">
              Code Mẫu (Starter Code)
            </label>
            <textarea
              id="sample_code"
              name="sample_code"
              value={formData.sample_code}
              onChange={handleChange}
              rows={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
              placeholder="def solution():&#10;    # Your code here&#10;    pass"
            />
          </div>

          {/* Sample Input/Output */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="sample_input" className="block text-sm font-medium text-gray-700 mb-2">
                Input Mẫu
              </label>
              <textarea
                id="sample_input"
                name="sample_input"
                value={formData.sample_input}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
                placeholder="1 2"
              />
            </div>

            <div>
              <label htmlFor="sample_output" className="block text-sm font-medium text-gray-700 mb-2">
                Output Mẫu
              </label>
              <textarea
                id="sample_output"
                name="sample_output"
                value={formData.sample_output}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
                placeholder="3"
              />
            </div>
          </div>

          {/* Expected Output */}
          <div>
            <label htmlFor="expected_output" className="block text-sm font-medium text-gray-700 mb-2">
              Kết Quả Mong Đợi
            </label>
            <textarea
              id="expected_output"
              name="expected_output"
              value={formData.expected_output}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
              placeholder="Kết quả mong đợi..."
            />
          </div>

          {/* Is Active - only show when editing */}
          {exerciseId && (
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_active"
                name="is_active"
                checked={formData.is_active}
                onChange={handleChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                Bài tập đang hoạt động
              </label>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => window.location.href = '/admin/exercises'}
              className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? 'Đang xử lý...' : exerciseId ? 'Cập Nhật' : 'Tạo Bài Tập'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}



