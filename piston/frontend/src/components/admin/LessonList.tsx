import { useEffect, useState } from 'react';
import api from '../../lib/api';
import type { Lesson } from '../../types';
import Modal from '../ui/Modal';
import { useToast } from '../Toast';

export default function LessonList() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; lessonId: string | number | null }>({
    isOpen: false,
    lessonId: null,
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchCourses();
    fetchLessons();
  }, []);

  useEffect(() => {
    fetchLessons();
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
      setLoading(true);
      const params: any = {};
      if (selectedCourse) params.course_id = selectedCourse;
      
      const response = await api.get<{ data: Lesson[]; pagination?: any }>('/admin/lessons', { params });
      setLessons(response.data.data || response.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách bài học');
      console.error('Fetch lessons error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string | number) => {
    setDeleteModal({ isOpen: true, lessonId: id });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.lessonId) return;

    try {
      await api.delete(`/admin/lessons/${deleteModal.lessonId}`);
      setLessons(lessons.filter((l) => {
        const lessonId = (l as any).lesson_id || l.id;
        return lessonId !== deleteModal.lessonId;
      }));
      showToast('Xóa bài học thành công!', 'success');
      setDeleteModal({ isOpen: false, lessonId: null });
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể xóa bài học', 'error');
    }
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getCourseName = (courseId: string) => {
    const course = courses.find((c) => (c as any).course_id === courseId || c.id === courseId);
    return course?.course_name || 'Không xác định';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error && lessons.length === 0) {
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
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Quản Lý Bài Học</h1>
            <p className="text-blue-100 text-sm md:text-base">Xem và quản lý tất cả các bài học trong hệ thống</p>
          </div>
          <a
            href="/admin/lessons/new"
            className="bg-white text-primary-600 px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg flex items-center justify-center whitespace-nowrap"
          >
            <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm md:text-base">Tạo Bài Học Mới</span>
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
      {lessons.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">Chưa có bài học nào</p>
            <p className="text-gray-400 text-sm mb-4">Tạo bài học đầu tiên để bắt đầu</p>
            <a href="/admin/lessons/new" className="btn-primary text-sm">
              + Tạo Bài Học Mới
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-4">
            {lessons.map((lesson) => {
              const lessonId = (lesson as any).lesson_id || lesson.id;
              const courseId = (lesson as any).course_id || lesson.course_id;
              return (
                <div key={lessonId} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 mb-1 truncate">{lesson.title || (lesson as any).lesson_title}</h3>
                      <p className="text-xs text-gray-500 mb-2">{getCourseName(courseId)}</p>
                      {lesson.description && (
                        <p className="text-sm text-gray-500 line-clamp-2">{lesson.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                      Thứ tự: {(lesson as any).order_index || (lesson as any).lesson_order || 0}
                    </span>
                    {(lesson as any).video_duration && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                        {formatDuration((lesson as any).video_duration)}
                      </span>
                    )}
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      lesson.is_active !== false
                        ? 'bg-green-100 text-green-800 border border-green-200' 
                        : 'bg-gray-100 text-gray-800 border border-gray-200'
                    }`}>
                      {lesson.is_active !== false ? (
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
                    {(lesson as any).is_preview && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">
                        Xem trước
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
                    <a
                      href={`/admin/lessons/${lessonId}`}
                      className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Sửa
                    </a>
                    <button
                      onClick={() => handleDeleteClick(lessonId)}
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
                      Tên Bài Học
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Khóa Học
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Thứ Tự
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Thời Lượng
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
                  {lessons.map((lesson) => {
                    const lessonId = (lesson as any).lesson_id || lesson.id;
                    const courseId = (lesson as any).course_id || lesson.course_id;
                    return (
                      <tr key={lessonId} className="hover:bg-blue-50/50 transition-colors duration-150">
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-semibold text-gray-900">{lesson.title || (lesson as any).lesson_title}</div>
                          {lesson.description && (
                            <div className="text-sm text-gray-500 truncate max-w-md mt-1">{lesson.description}</div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <span className="text-sm text-gray-900">{getCourseName(courseId)}</span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                            {(lesson as any).order_index || (lesson as any).lesson_order || 0}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          {(lesson as any).video_duration ? (
                            <span className="text-sm text-gray-900">{formatDuration((lesson as any).video_duration)}</span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold ${
                            lesson.is_active !== false
                              ? 'bg-green-100 text-green-800 border border-green-200' 
                              : 'bg-gray-100 text-gray-800 border border-gray-200'
                          }`}>
                            {lesson.is_active !== false ? (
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
                          {(lesson as any).is_preview && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                              Xem trước
                            </span>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2 md:space-x-3">
                            <a
                              href={`/admin/lessons/${lessonId}`}
                              className="text-primary-600 hover:text-primary-800 font-semibold flex items-center"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Sửa
                            </a>
                            <button
                              onClick={() => handleDeleteClick(lessonId)}
                              className="text-red-600 hover:text-red-800 font-semibold flex items-center"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              Xóa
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
        onClose={() => setDeleteModal({ isOpen: false, lessonId: null })}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa bài học này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}


