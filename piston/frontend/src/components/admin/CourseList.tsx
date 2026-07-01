import { useEffect, useState } from 'react';
import api from '../../lib/api';
import type { Course } from '../../types';
import Modal from '../ui/Modal';
import { useToast } from '../Toast';

export default function CourseList() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; courseId: string | number | null }>({
    isOpen: false,
    courseId: null,
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ data: Course[]; pagination?: any }>('/admin/courses');
      setCourses(response.data.data || response.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách khóa học');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string | number) => {
    setDeleteModal({ isOpen: true, courseId: id });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.courseId) return;

    try {
      await api.delete(`/admin/courses/${deleteModal.courseId}`);
      setCourses(courses.filter((c) => {
        const courseId = (c as any).course_id || c.id;
        return courseId !== deleteModal.courseId;
      }));
      showToast('Xóa khóa học thành công!', 'success');
      setDeleteModal({ isOpen: false, courseId: null });
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể xóa khóa học', 'error');
    }
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'basic':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'advanced':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getDifficultyLabel = (level: string) => {
    switch (level) {
      case 'basic':
        return 'Cơ Bản';
      case 'intermediate':
        return 'Trung Bình';
      case 'advanced':
        return 'Nâng Cao';
      default:
        return level;
    }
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
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Quản Lý Khóa Học</h1>
            <p className="text-blue-100 text-sm md:text-base">Xem và quản lý tất cả các khóa học trong hệ thống</p>
          </div>
          <a
            href="/admin/courses/new"
            className="bg-white text-primary-600 px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg flex items-center justify-center whitespace-nowrap"
          >
            <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm md:text-base">Tạo Khóa Học Mới</span>
          </a>
        </div>
      </div>

      {/* Empty State */}
      {courses.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">Chưa có khóa học nào</p>
            <p className="text-gray-400 text-sm mb-4">Tạo khóa học đầu tiên để bắt đầu</p>
            <a href="/admin/courses/new" className="btn-primary text-sm">
              + Tạo Khóa Học Mới
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-4">
            {courses.map((course) => {
              const courseId = (course as any).course_id || course.id;
              return (
                <div key={courseId} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-gray-900 mb-1 truncate">{course.course_name}</h3>
                    {course.description && (
                      <p className="text-sm text-gray-500 line-clamp-2">{course.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                    {course.programming_language}
                  </span>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getDifficultyColor(course.difficulty_level)}`}>
                    {getDifficultyLabel(course.difficulty_level)}
                  </span>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                    course.is_active 
                      ? 'bg-green-100 text-green-800 border border-green-200' 
                      : 'bg-gray-100 text-gray-800 border border-gray-200'
                  }`}>
                    {course.is_active ? (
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
                    href={`/admin/courses/${courseId}`}
                    className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Sửa
                  </a>
                  <button
                    onClick={() => handleDeleteClick(courseId as any)}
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
                      Tên Khóa Học
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Ngôn Ngữ
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Độ Khó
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
                  {courses.map((course) => {
                    const courseId = (course as any).course_id || course.id;
                    return (
                      <tr key={courseId} className="hover:bg-blue-50/50 transition-colors duration-150">
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-semibold text-gray-900">{course.course_name}</div>
                          {course.description && (
                            <div className="text-sm text-gray-500 truncate max-w-md mt-1">{course.description}</div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs md:text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200">
                            {course.programming_language}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold border ${getDifficultyColor(course.difficulty_level)}`}>
                            {getDifficultyLabel(course.difficulty_level)}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold ${
                            course.is_active 
                              ? 'bg-green-100 text-green-800 border border-green-200' 
                              : 'bg-gray-100 text-gray-800 border border-gray-200'
                          }`}>
                            {course.is_active ? (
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
                              href={`/admin/courses/${courseId}`}
                              className="text-primary-600 hover:text-primary-800 font-semibold flex items-center"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Sửa
                            </a>
                            <button
                              onClick={() => handleDeleteClick(courseId as any)}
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
        onClose={() => setDeleteModal({ isOpen: false, courseId: null })}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa khóa học này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}
