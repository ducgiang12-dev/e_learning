import { useEffect, useState } from 'react';
import api from '../../lib/api';

interface Exercise {
  exercise_id: string;
  lesson_id: string | null;
  course_id: string;
  title: string;
  topic: string | null;
  difficulty: number | null;
  max_score: number;
  submission_status: 'pending' | 'passed' | 'failed';
  best_score: number | null;
  submission_count: number;
  course_name?: string;
  lesson_title?: string;
}

interface Course {
  course_id: string;
  course_name: string;
}

export default function ExerciseList() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');

  useEffect(() => {
    fetchCourses();
    fetchExercises();
  }, []);

  useEffect(() => {
    fetchExercises();
  }, [selectedCourse, selectedStatus, selectedDifficulty]);

  const fetchCourses = async () => {
    try {
      const response = await api.get('/courses/me/enrollments');
      const enrollments = response.data.data || response.data || [];
      const courseList = enrollments.map((enrollment: any) => ({
        course_id: enrollment.course_id || enrollment.course?.course_id,
        course_name: enrollment.course?.course_name || enrollment.course_name,
      }));
      setCourses(courseList);
    } catch (err: any) {
      console.error('Failed to fetch courses:', err);
    }
  };

  const fetchExercises = async () => {
    try {
      setLoading(true);
      setError('');
      const params: any = {};
      
      if (selectedCourse !== 'all') {
        params.course_id = selectedCourse;
      }
      
      if (selectedStatus !== 'all') {
        params.status = selectedStatus;
      }
      
      if (selectedDifficulty !== 'all') {
        params.difficulty = parseInt(selectedDifficulty);
      }

      const response = await api.get('/exercises', { params });
      setExercises(response.data.data || response.data || []);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách bài tập';
      setError(errorMsg);
      console.error('Failed to fetch exercises:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'passed':
        return (
          <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
            Đã Pass
          </span>
        );
      case 'failed':
        return (
          <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
            Chưa Pass
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs font-semibold">
            Chưa làm
          </span>
        );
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
      <span className={`px-2 py-1 rounded text-xs font-semibold ${colors[difficulty - 1] || colors[2]}`}>
        {difficulty} - {labels[difficulty - 1] || 'Trung Bình'}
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

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  return (
    <div>
      {/* Filters */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Bộ lọc</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Course Filter */}
          <div>
            <label htmlFor="course-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Khóa Học
            </label>
            <select
              id="course-filter"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">Tất cả khóa học</option>
              {courses.map((course) => (
                <option key={course.course_id} value={course.course_id}>
                  {course.course_name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Trạng Thái
            </label>
            <select
              id="status-filter"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">Tất cả</option>
              <option value="pending">Chưa làm</option>
              <option value="passed">Đã Pass</option>
              <option value="failed">Chưa Pass</option>
            </select>
          </div>

          {/* Difficulty Filter */}
          <div>
            <label htmlFor="difficulty-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Độ Khó
            </label>
            <select
              id="difficulty-filter"
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">Tất cả</option>
              <option value="1">1 - Rất Dễ</option>
              <option value="2">2 - Dễ</option>
              <option value="3">3 - Trung Bình</option>
              <option value="4">4 - Khó</option>
              <option value="5">5 - Rất Khó</option>
            </select>
          </div>
        </div>
      </div>

      {/* Exercises List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {exercises.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <p className="text-gray-500 text-lg">Không có bài tập nào</p>
          </div>
        ) : (
          exercises.map((exercise) => (
            <div
              key={exercise.exercise_id}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-200"
            >
              <div className="p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-bold text-gray-900 line-clamp-2 flex-1">
                    {exercise.title}
                  </h3>
                </div>

                {/* Course/Lesson Info */}
                <div className="mb-3 space-y-1">
                  {exercise.course_name && (
                    <p className="text-sm text-primary-600 font-medium">
                      {exercise.course_name}
                    </p>
                  )}
                  {exercise.lesson_title && (
                    <p className="text-sm text-gray-600">
                      Bài học: {exercise.lesson_title}
                    </p>
                  )}
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {getStatusBadge(exercise.submission_status)}
                  {getDifficultyBadge(exercise.difficulty)}
                </div>

                {/* Stats */}
                {exercise.submission_count > 0 && (
                  <div className="mb-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Điểm cao nhất:</span>
                      <span className="font-semibold text-gray-900">
                        {exercise.best_score !== null ? `${exercise.best_score}/${exercise.max_score}` : '-'}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm mt-1">
                      <span className="text-gray-600">Số lần làm:</span>
                      <span className="font-semibold text-gray-900">{exercise.submission_count}</span>
                    </div>
                  </div>
                )}

                {/* Action Button */}
                <a
                  href={`/exercises/${exercise.exercise_id}`}
                  className="block w-full text-center px-4 py-2 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all shadow-md"
                >
                  {exercise.submission_status === 'pending' ? 'Xem chi tiết' : 'Xem lại'}
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

