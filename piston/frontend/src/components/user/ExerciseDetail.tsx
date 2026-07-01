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
  submission_status?: 'pending' | 'passed' | 'failed';
  best_score?: number | null;
  submission_count?: number;
  course_name?: string;
  lesson_title?: string;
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
    const match = path.match(/\/exercises\/([^/]+)/);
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
      const response = await api.get(`/exercises/${id}`);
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
      'bg-green-100 text-green-800', // 1 - Rất Dễ
      'bg-blue-100 text-blue-800',   // 2 - Dễ
      'bg-yellow-100 text-yellow-800', // 3 - Trung bình
      'bg-orange-100 text-orange-800', // 4 - Khó
      'bg-red-100 text-red-800',     // 5 - Rất Khó
    ];
    
    const labels = ['Rất Dễ', 'Dễ', 'Trung Bình', 'Khó', 'Rất Khó'];
    
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${colors[difficulty - 1] || colors[2]}`}>
        {difficulty} - {labels[difficulty - 1] || 'Trung Bình'}
      </span>
    );
  };

  const getStatusBadge = (status?: string) => {
    if (!status) return null;
    
    switch (status) {
      case 'passed':
        return (
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
            Đã Pass
          </span>
        );
      case 'failed':
        return (
          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-semibold">
            Chưa Pass
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-semibold">
            Chưa làm
          </span>
        );
    }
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
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        {error || 'Không tìm thấy bài tập'}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{exercise.title}</h1>
            <div className="flex items-center gap-3 flex-wrap">
              {exercise.course_name && (
                <span className="text-primary-600 font-medium">{exercise.course_name}</span>
              )}
              {exercise.lesson_title && (
                <span className="text-gray-600">• Bài học: {exercise.lesson_title}</span>
              )}
            </div>
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-3 flex-wrap">
          {getDifficultyBadge(exercise.difficulty)}
          {getStatusBadge(exercise.submission_status)}
          {exercise.submission_count !== undefined && exercise.submission_count > 0 && (
            <span className="text-sm text-gray-600">
              Đã làm: {exercise.submission_count} lần
            </span>
          )}
        </div>
      </div>

      {/* Problem Description */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Mô tả bài tập</h2>
        <div className="prose max-w-none">
          <pre className="whitespace-pre-wrap text-gray-700 font-sans text-base leading-relaxed">
            {stripLatexSyntax(exercise.problem_description)}
          </pre>
        </div>
      </div>

      {/* Sample Input/Output */}
      {(exercise.sample_input || exercise.sample_output) && (
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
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
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Code mẫu</h2>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
            <code className="text-sm">{exercise.sample_code}</code>
          </pre>
        </div>
      )}

      {/* Exercise Info */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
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
          {exercise.best_score !== null && exercise.best_score !== undefined && (
            <div>
              <span className="text-sm text-gray-600">Điểm cao nhất:</span>
              <span className="ml-2 font-semibold text-green-600">
                {exercise.best_score}/{exercise.max_score}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={() => {
            window.location.href = `/exercises/${exerciseId}/submit`;
          }}
          className="flex-1 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all shadow-md text-center"
        >
          {exercise.submission_status === 'pending' ? 'Làm bài' : 'Làm lại'}
        </button>
        <button
          onClick={() => {
            window.location.href = '/exercises';
          }}
          className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-all"
        >
          Quay lại danh sách
        </button>
      </div>
    </div>
  );
}

