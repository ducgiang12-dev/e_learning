import { useEffect, useState } from 'react';
import api from '../../lib/api';

interface Exercise {
  exercise_id: string;
  lesson_id: string | null;
  course_id: string;
  title: string;
  topic: string | null;
  problem_description: string;
  sample_code?: string | null;
  sample_input?: string | null;
  sample_output?: string | null;
  expected_output?: string | null;
  difficulty: number | null;
  max_score: number;
  max_attempts?: number | null;
  time_limit_minutes?: number | null;
  due_date?: string | null;
  is_active?: boolean;
  test_cases?: TestCase[];
}

interface TestCase {
  test_case_id: string;
  exercise_id: string;
  input_data: string;
  expected_output: string;
  is_hidden: boolean;
  points: number;
  description?: string | null;
  order_index: number;
}

// Helper function to strip LaTeX syntax ($...$)
const stripLatexSyntax = (text: string): string => {
  if (!text) return text;
  return text.replace(/\$([^$]+)\$/g, '$1');
};

export default function ExerciseDetail() {
  const getExerciseId = (): string | null => {
    if (typeof window === 'undefined') return null;
    const path = window.location.pathname;
    const match = path.match(/\/admin\/exercises\/([^/]+)\/view/);
    return match ? match[1] : null;
  };

  const [exerciseId, setExerciseId] = useState<string | null>(getExerciseId());
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const id = getExerciseId();
    if (id) {
      setExerciseId(id);
      fetchExercise(id);
    }
  }, []);

  const fetchExercise = async (id: string) => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get(`/admin/exercises/${id}`, {
        params: { include_test_cases: 'true' }
      });
      setExercise(response.data.data || response.data);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải chi tiết bài tập';
      setError(errorMsg);
      console.error('Failed to fetch exercise:', err);
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyBadge = (difficulty: number | null) => {
    if (!difficulty) return null;
    
    const colors = [
      'bg-green-100 text-green-800 border-green-200', // 1 - Rất Dễ
      'bg-blue-100 text-blue-800 border-blue-200',   // 2 - Dễ
      'bg-yellow-100 text-yellow-800 border-yellow-200', // 3 - Trung bình
      'bg-orange-100 text-orange-800 border-orange-200', // 4 - Khó
      'bg-red-100 text-red-800 border-red-200',     // 5 - Rất Khó
    ];
    
    const labels = ['Rất Dễ', 'Dễ', 'Trung Bình', 'Khó', 'Rất Khó'];
    
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${colors[difficulty - 1] || colors[2]}`}>
        {labels[difficulty - 1] || 'Trung Bình'}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !exercise) {
    return (
      <div className="bg-red-50 border-2 border-red-200 text-red-700 px-6 py-4 rounded-xl">
        <div className="flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error || 'Không tìm thấy bài tập'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-primary rounded-xl md:rounded-2xl p-4 md:p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div className="flex-1 mb-4 md:mb-0">
            <h1 className="text-2xl md:text-3xl font-bold mb-2">{exercise.title}</h1>
            <div className="flex items-center gap-3 flex-wrap">
              {getDifficultyBadge(exercise.difficulty)}
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                exercise.is_active !== false
                  ? 'bg-green-100 text-green-800 border border-green-200' 
                  : 'bg-gray-100 text-gray-800 border border-gray-200'
              }`}>
                {exercise.is_active !== false ? (
                  <>
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Hoạt Động
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-gray-400 rounded-full mr-2"></div>
                    Tạm Dừng
                  </>
                )}
              </span>
            </div>
          </div>
          <div className="flex gap-3">
            <a
              href={`/admin/exercises/${exerciseId}`}
              className="bg-white text-primary-600 px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg flex items-center justify-center"
            >
              <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Sửa Bài Tập
            </a>
            <a
              href="/admin/exercises"
              className="bg-white/20 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-white/30 transition-all duration-200 flex items-center justify-center"
            >
              <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Quay lại
            </a>
          </div>
        </div>
      </div>

      {/* Problem Description */}
      <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 border border-gray-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Mô tả bài tập</h2>
        <div className="prose max-w-none">
          <pre className="whitespace-pre-wrap text-gray-700 font-sans text-base leading-relaxed bg-gray-50 p-4 rounded-lg border border-gray-200">
            {stripLatexSyntax(exercise.problem_description)}
          </pre>
        </div>
      </div>

      {/* Sample Input/Output */}
      {(exercise.sample_input || exercise.sample_output) && (
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Ví dụ</h2>
          <div className="space-y-4">
            {exercise.sample_input && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Input mẫu:</h3>
                <pre className="bg-gray-50 p-4 rounded-lg border border-gray-200 overflow-x-auto">
                  <code className="text-sm">{exercise.sample_input}</code>
                </pre>
              </div>
            )}
            {exercise.sample_output && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Output mẫu:</h3>
                <pre className="bg-gray-50 p-4 rounded-lg border border-gray-200 overflow-x-auto">
                  <code className="text-sm">{exercise.sample_output}</code>
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sample Code */}
      {exercise.sample_code && (
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Code mẫu</h2>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
            <code className="text-sm">{exercise.sample_code}</code>
          </pre>
        </div>
      )}

      {/* Exercise Info */}
      <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 border border-gray-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Thông tin bài tập</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <span className="text-sm text-gray-600">Điểm tối đa:</span>
            <span className="ml-2 font-semibold text-gray-900">{exercise.max_score}</span>
          </div>
          {exercise.max_attempts && (
            <div>
              <span className="text-sm text-gray-600">Số lần nộp tối đa:</span>
              <span className="ml-2 font-semibold text-gray-900">{exercise.max_attempts}</span>
            </div>
          )}
          {exercise.time_limit_minutes && (
            <div>
              <span className="text-sm text-gray-600">Thời gian giới hạn:</span>
              <span className="ml-2 font-semibold text-gray-900">{exercise.time_limit_minutes} phút</span>
            </div>
          )}
          {exercise.due_date && (
            <div>
              <span className="text-sm text-gray-600">Hạn nộp:</span>
              <span className="ml-2 font-semibold text-gray-900">
                {new Date(exercise.due_date).toLocaleDateString('vi-VN')}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Test Cases */}
      {exercise.test_cases && exercise.test_cases.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Test Cases ({exercise.test_cases.length})</h2>
            <a
              href={`/admin/testcases?exercise_id=${exerciseId}`}
              className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Quản lý Test Cases
            </a>
          </div>
          <div className="space-y-4">
            {exercise.test_cases.map((testCase, index) => (
              <div
                key={testCase.test_case_id}
                className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="bg-primary-100 text-primary-800 px-3 py-1 rounded-full text-sm font-semibold">
                      Test Case #{testCase.order_index || index + 1}
                    </span>
                    {testCase.is_hidden && (
                      <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs font-semibold">
                        Ẩn
                      </span>
                    )}
                    {testCase.points > 0 && (
                      <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-semibold">
                        {testCase.points} điểm
                      </span>
                    )}
                  </div>
                  <a
                    href={`/admin/testcases/${testCase.test_case_id}`}
                    className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Sửa
                  </a>
                </div>
                {testCase.description && (
                  <p className="text-sm text-gray-600 mb-3">{testCase.description}</p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Input:</h4>
                    <pre className="bg-gray-50 p-3 rounded-lg border border-gray-200 overflow-x-auto">
                      <code className="text-xs">{testCase.input_data}</code>
                    </pre>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Expected Output:</h4>
                    <pre className="bg-gray-50 p-3 rounded-lg border border-gray-200 overflow-x-auto">
                      <code className="text-xs">{stripLatexSyntax(testCase.expected_output)}</code>
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Test Cases Message */}
      {(!exercise.test_cases || exercise.test_cases.length === 0) && (
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-yellow-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-yellow-800 font-medium">Bài tập này chưa có test case nào.</span>
            </div>
            <a
              href={`/admin/testcases/new?exercise_id=${exerciseId}`}
              className="bg-primary-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-primary-700 transition-all duration-200"
            >
              + Tạo Test Case
            </a>
          </div>
        </div>
      )}
    </div>
  );
}










