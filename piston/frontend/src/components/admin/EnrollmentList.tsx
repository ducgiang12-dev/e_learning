import { useEffect, useState } from 'react';
import api from '../../lib/api';
import Modal from '../ui/Modal';
import { useToast } from '../Toast';

interface Enrollment {
  enrollment_id?: string;
  id?: string;
  user_id: string;
  course_id: string;
  enrollment_date: string;
  completion_date?: string | null;
  status: 'active' | 'completed' | 'dropped';
  final_grade?: number | null;
  progress: number;
}

export default function EnrollmentList() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; enrollmentId: string | null }>({
    isOpen: false,
    enrollmentId: null,
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchCourses();
    fetchUsers();
    fetchEnrollments();
  }, []);

  useEffect(() => {
    fetchEnrollments();
  }, [selectedCourse, selectedStatus]);

  const fetchCourses = async () => {
    try {
      const response = await api.get('/admin/courses');
      setCourses(response.data.data || response.data || []);
    } catch (err) {
      console.error('Failed to fetch courses:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/admin/users');
      setUsers(response.data.data || response.data || []);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const fetchEnrollments = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (selectedCourse) params.course_id = selectedCourse;
      if (selectedStatus) params.status = selectedStatus;
      
      const response = await api.get<{ data: Enrollment[]; pagination?: any }>('/admin/enrollments', { params });
      setEnrollments(response.data.data || response.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách đăng ký');
      console.error('Fetch enrollments error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteModal({ isOpen: true, enrollmentId: id });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.enrollmentId) return;

    try {
      await api.delete(`/admin/enrollments/${deleteModal.enrollmentId}`);
      setEnrollments(enrollments.filter((e) => {
        const enrollmentId = e.enrollment_id || e.id;
        return enrollmentId !== deleteModal.enrollmentId;
      }));
      showToast('Xóa đăng ký thành công!', 'success');
      setDeleteModal({ isOpen: false, enrollmentId: null });
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể xóa đăng ký', 'error');
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active': return 'Đang Học';
      case 'completed': return 'Hoàn Thành';
      case 'dropped': return 'Đã Hủy';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'dropped': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCourseName = (courseId: string) => {
    const course = courses.find((c) => (c as any).course_id === courseId || c.id === courseId);
    return course?.course_name || 'Không xác định';
  };

  const getUserName = (userId: string) => {
    const user = users.find((u) => (u as any).user_id === userId || u.id === userId);
    return user?.full_name || user?.username || 'Không xác định';
  };

  const getUserEmail = (userId: string) => {
    const user = users.find((u) => (u as any).user_id === userId || u.id === userId);
    return user?.email || '';
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error && enrollments.length === 0) {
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
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Quản Lý Đăng Ký</h1>
            <p className="text-blue-100 text-sm md:text-base">Xem và quản lý tất cả đăng ký khóa học trong hệ thống</p>
          </div>
          <a
            href="/admin/enrollments/new"
            className="bg-white text-primary-600 px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg flex items-center justify-center whitespace-nowrap"
          >
            <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm md:text-base">Tạo Đăng Ký Mới</span>
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="course-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Lọc theo khóa học
            </label>
            <select
              id="course-filter"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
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
          <div>
            <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Lọc theo trạng thái
            </label>
            <select
              id="status-filter"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="active">Đang Học</option>
              <option value="completed">Hoàn Thành</option>
              <option value="dropped">Đã Hủy</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {enrollments.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">Chưa có đăng ký nào</p>
            <p className="text-gray-400 text-sm mb-4">Tạo đăng ký đầu tiên để bắt đầu</p>
            <a href="/admin/enrollments/new" className="btn-primary text-sm">
              + Tạo Đăng Ký Mới
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-4">
            {enrollments.map((enrollment) => {
              const enrollmentId = enrollment.enrollment_id || enrollment.id;
              return (
                <div key={enrollmentId} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 mb-1">{getCourseName(enrollment.course_id)}</h3>
                      <p className="text-sm text-gray-600 mb-1">{getUserName(enrollment.user_id)}</p>
                      <p className="text-xs text-gray-500">{getUserEmail(enrollment.user_id)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(enrollment.status)}`}>
                      {getStatusLabel(enrollment.status)}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                      {enrollment.progress}%
                    </span>
                    {enrollment.final_grade !== null && enrollment.final_grade !== undefined && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
                        Điểm: {enrollment.final_grade}/10
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mb-4 space-y-1">
                    <div>Ngày đăng ký: {formatDate(enrollment.enrollment_date)}</div>
                    {enrollment.completion_date && (
                      <div>Ngày hoàn thành: {formatDate(enrollment.completion_date)}</div>
                    )}
                  </div>
                  <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
                    <a
                      href={`/admin/enrollments/${enrollmentId}`}
                      className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Sửa
                    </a>
                    <button
                      onClick={() => handleDeleteClick(enrollmentId!)}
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
                      Khóa Học
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Người Dùng
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Tiến Độ
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Điểm
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Trạng Thái
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Ngày Đăng Ký
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Thao Tác
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {enrollments.map((enrollment) => {
                    const enrollmentId = enrollment.enrollment_id || enrollment.id;
                    return (
                      <tr key={enrollmentId} className="hover:bg-blue-50/50 transition-colors duration-150">
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-semibold text-gray-900">{getCourseName(enrollment.course_id)}</div>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-medium text-gray-900">{getUserName(enrollment.user_id)}</div>
                          <div className="text-xs text-gray-500">{getUserEmail(enrollment.user_id)}</div>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="flex items-center">
                            <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                              <div
                                className="bg-primary-600 h-2 rounded-full"
                                style={{ width: `${enrollment.progress}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-900 font-medium">{enrollment.progress}%</span>
                          </div>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          {enrollment.final_grade !== null && enrollment.final_grade !== undefined ? (
                            <span className="text-sm font-semibold text-gray-900">{enrollment.final_grade}/10</span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(enrollment.status)}`}>
                            {getStatusLabel(enrollment.status)}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{formatDate(enrollment.enrollment_date)}</div>
                          {enrollment.completion_date && (
                            <div className="text-xs text-gray-500">Hoàn thành: {formatDate(enrollment.completion_date)}</div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2 md:space-x-3">
                            <a
                              href={`/admin/enrollments/${enrollmentId}`}
                              className="text-primary-600 hover:text-primary-800 font-semibold flex items-center"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Sửa
                            </a>
                            <button
                              onClick={() => handleDeleteClick(enrollmentId!)}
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
        onClose={() => setDeleteModal({ isOpen: false, enrollmentId: null })}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa đăng ký này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}


