import { useEffect, useState } from 'react';
import api from '../../lib/api';
import type { Exercise } from '../../types';
import Modal from '../ui/Modal';
import { useToast } from '../Toast';

export default function ExerciseList() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; exerciseId: string | number | null }>({
    isOpen: false,
    exerciseId: null,
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchCourses();
    fetchLessons();
    fetchExercises();
  }, []);

  useEffect(() => {
    fetchExercises();
  }, [selectedCourse]);

  const fetchCourses = async () => {
    try {
      const response = await api.get('/admin/courses');
      setCourses(response.data.data || response.data || []);
    } catch (err) {
      console.error('Failed to fetch courses:', err);
    }
  };

  const fetchLessons = async () => {
    try {
      const response = await api.get('/admin/lessons');
      setLessons(response.data.data || response.data || []);
    } catch (err) {
      console.error('Failed to fetch lessons:', err);
    }
  };

  const fetchExercises = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (selectedCourse) params.course_id = selectedCourse;
      
      const response = await api.get<{ data: Exercise[]; pagination?: any }>('/admin/exercises', { params });
      setExercises(response.data.data || response.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách bài tập');
      console.error('Fetch exercises error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string | number) => {
    setDeleteModal({ isOpen: true, exerciseId: id });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.exerciseId) return;

    try {
      await api.delete(`/admin/exercises/${deleteModal.exerciseId}`);
      setExercises(exercises.filter((e) => {
        const exerciseId = (e as any).exercise_id || e.id;
        return exerciseId !== deleteModal.exerciseId;
      }));
      showToast('Xóa bài tập thành công!', 'success');
      setDeleteModal({ isOpen: false, exerciseId: null });
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể xóa bài tập', 'error');
    }
  };

  const getDifficultyLabel = (difficulty: number) => {
    switch (difficulty) {
      case 1: return 'Rất Dễ';
      case 2: return 'Dễ';
      case 3: return 'Trung Bình';
      case 4: return 'Khó';
      case 5: return 'Rất Khó';
      default: return 'Không xác định';
    }
  };

  const getDifficultyColor = (difficulty: number) => {
    switch (difficulty) {
      case 1: return 'bg-green-100 text-green-800 border-green-200';
      case 2: return 'bg-blue-100 text-blue-800 border-blue-200';
      case 3: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 4: return 'bg-orange-100 text-orange-800 border-orange-200';
      case 5: return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCourseName = (courseId: string) => {
    const course = courses.find((c) => (c as any).course_id === courseId || c.id === courseId);
    return course?.course_name || 'Không xác định';
  };

  const getLessonName = (lessonId: string | null) => {
    if (!lessonId) return 'Bài tập khóa học';
    const lesson = lessons.find((l) => (l as any).lesson_id === lessonId || l.id === lessonId);
    return lesson?.title || lesson?.lesson_title || 'Không xác định';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error && exercises.length === 0) {
    return (
      <div className="bg-red-50 border-2 border-red-200 text-red-700 px-6 py-4 rounded-xl">
        <div className="flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="bg-gradient-primary rounded-xl md:rounded-2xl p-4 md:p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Quản Lý Bài Tập</h1>
            <p className="text-blue-100 text-sm md:text-base">Xem và quản lý tất cả các bài tập trong hệ thống</p>
          </div>
          <a
            href="/admin/exercises/new"
            className="bg-white text-primary-600 px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg flex items-center justify-center whitespace-nowrap"
          >
            <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm md:text-base">Tạo Bài Tập Mới</span>
          </a>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
        <label htmlFor="course-filter" className="block text-sm font-medium text-gray-700 mb-2">
          Lọc theo khóa học
        </label>
        <select
          id="course-filter"
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="">Tất cả khóa học</option>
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

      {/* Empty State */}
      {exercises.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">Chưa có bài tập nào</p>
            <p className="text-gray-400 text-sm mb-4">Tạo bài tập đầu tiên để bắt đầu</p>
            <a href="/admin/exercises/new" className="btn-primary text-sm">
              + Tạo Bài Tập Mới
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-4">
            {exercises.map((exercise) => {
              const exerciseId = (exercise as any).exercise_id || exercise.id;
              const courseId = (exercise as any).course_id || exercise.course_id;
              const lessonId = (exercise as any).lesson_id || null;
              const difficulty = (exercise as any).difficulty || 3;
              return (
                <div key={exerciseId} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 mb-1 truncate">{exercise.exercise_title || (exercise as any).title}</h3>
                      <p className="text-xs text-gray-500 mb-1">{getCourseName(courseId)}</p>
                      {lessonId && (
                        <p className="text-xs text-gray-400">{getLessonName(lessonId)}</p>
                      )}
                      {exercise.exercise_description && (
                        <p className="text-sm text-gray-500 line-clamp-2 mt-2">{exercise.exercise_description || (exercise as any).problem_description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getDifficultyColor(difficulty)}`}>
                      {getDifficultyLabel(difficulty)}
                    </span>
                    {(exercise as any).max_score && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                        {(exercise as any).max_score} điểm
                      </span>
                    )}
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      exercise.is_active !== false
                        ? 'bg-green-100 text-green-800 border border-green-200' 
                        : 'bg-gray-100 text-gray-800 border border-gray-200'
                    }`}>
                      {exercise.is_active !== false ? (
                        <>
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5"></div>
                          Hoạt Động
                        </>
                      ) : (
                        <>
                          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-1.5"></div>
                          Tạm Dừng
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
                    <a
                      href={`/admin/exercises/${exerciseId}/view`}
                      className="text-blue-600 hover:text-blue-800 font-semibold text-sm flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Xem chi tiết
                    </a>
                    <a
                      href={`/admin/exercises/${exerciseId}`}
                      className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Sửa
                    </a>
                    <button
                      onClick={() => handleDeleteClick(exerciseId)}
                      className="text-red-600 hover:text-red-800 font-semibold text-sm flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop/Tablet Table View */}
          <div className="hidden md:block bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Tên Bài Tập
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Khóa Học / Bài Học
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Độ Khó
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Điểm
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Trạng Thái
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Thao Tác
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {exercises.map((exercise) => {
                    const exerciseId = (exercise as any).exercise_id || exercise.id;
                    const courseId = (exercise as any).course_id || exercise.course_id;
                    const lessonId = (exercise as any).lesson_id || null;
                    const difficulty = (exercise as any).difficulty || 3;
                    return (
                      <tr key={exerciseId} className="hover:bg-blue-50/50 transition-colors duration-150">
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-semibold text-gray-900">{exercise.exercise_title || (exercise as any).title}</div>
                          {exercise.exercise_description && (
                            <div className="text-sm text-gray-500 truncate max-w-md mt-1">{exercise.exercise_description || (exercise as any).problem_description}</div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm text-gray-900">{getCourseName(courseId)}</div>
                          {lessonId && (
                            <div className="text-xs text-gray-500">{getLessonName(lessonId)}</div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold border ${getDifficultyColor(difficulty)}`}>
                            {getDifficultyLabel(difficulty)}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-900 font-medium">{(exercise as any).max_score || 10}</span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold ${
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
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2 md:space-x-3">
                            <a
                              href={`/admin/exercises/${exerciseId}/view`}
                              className="text-blue-600 hover:text-blue-800 font-semibold flex items-center"
                              title="Xem chi tiết"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              <span className="hidden md:inline">Xem chi tiết</span>
                            </a>
                            <a
                              href={`/admin/exercises/${exerciseId}`}
                              className="text-primary-600 hover:text-primary-800 font-semibold flex items-center"
                              title="Sửa"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              <span className="hidden md:inline">Sửa</span>
                            </a>
                            <button
                              onClick={() => handleDeleteClick(exerciseId)}
                              className="text-red-600 hover:text-red-800 font-semibold flex items-center"
                              title="Xóa"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              <span className="hidden md:inline">Xóa</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, exerciseId: null })}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa bài tập này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}


