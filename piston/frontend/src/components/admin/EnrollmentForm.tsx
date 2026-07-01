import { useState, FormEvent, useEffect } from 'react';
import api from '../../lib/api';

interface EnrollmentFormData {
  user_id: string;
  course_id: string;
  status: 'active' | 'completed' | 'dropped';
  progress: number;
  final_grade?: number | null;
  completion_date?: string | null;
}

interface EnrollmentFormProps {
  enrollmentId?: string;
  onSuccess?: () => void;
}

export default function EnrollmentForm({ enrollmentId: propEnrollmentId, onSuccess }: EnrollmentFormProps) {
  // Get enrollmentId from props or from URL
  const getEnrollmentId = (): string | undefined => {
    if (propEnrollmentId) return propEnrollmentId;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const match = path.match(/\/admin\/enrollments\/([^/]+)$/);
      if (match && match[1] !== 'new') {
        return match[1];
      }
    }
    return undefined;
  };

  const enrollmentId = getEnrollmentId();
  const [loading, setLoading] = useState(false);
  const [loadingEnrollment, setLoadingEnrollment] = useState(!!enrollmentId);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [formData, setFormData] = useState<EnrollmentFormData>({
    user_id: '',
    course_id: '',
    status: 'active',
    progress: 0,
    final_grade: null,
    completion_date: null,
  });

  useEffect(() => {
    fetchCourses();
    fetchUsers();
    if (enrollmentId) {
      loadEnrollment();
    }
  }, [enrollmentId]);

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

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const response = await api.get('/admin/users');
      setUsers(response.data.data || response.data || []);
    } catch (err: any) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadEnrollment = async () => {
    try {
      setLoadingEnrollment(true);
      const response = await api.get(`/admin/enrollments/${enrollmentId}`);
      const enrollment = response.data.data || response.data;
      setFormData({
        user_id: enrollment.user_id || '',
        course_id: enrollment.course_id || '',
        status: enrollment.status || 'active',
        progress: enrollment.progress || 0,
        final_grade: enrollment.final_grade !== undefined ? enrollment.final_grade : null,
        completion_date: enrollment.completion_date ? new Date(enrollment.completion_date).toISOString().slice(0, 16) : null,
      });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải thông tin đăng ký');
      console.error('Load enrollment error:', err);
    } finally {
      setLoadingEnrollment(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData: any = {
        ...formData,
        progress: parseInt(formData.progress.toString()) || 0,
        final_grade: formData.final_grade !== null && formData.final_grade !== undefined 
          ? parseFloat(formData.final_grade.toString()) 
          : null,
        completion_date: formData.completion_date ? new Date(formData.completion_date).toISOString() : null,
      };

      if (enrollmentId) {
        await api.put(`/admin/enrollments/${enrollmentId}`, submitData);
      } else {
        await api.post('/admin/enrollments', {
          user_id: submitData.user_id,
          course_id: submitData.course_id,
        });
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin/enrollments';
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message || 
                          err.response?.data?.message || 
                          err.message || 
                          enrollmentId ? 'Cập nhật đăng ký thất bại' : 'Tạo đăng ký thất bại';
      setError(errorMessage);
      console.error('Submit error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'progress'
        ? (value === '' ? 0 : parseInt(value, 10))
        : name === 'final_grade'
        ? (value === '' ? null : parseFloat(value))
        : name === 'completion_date'
        ? (value === '' ? null : value)
        : value,
    }));
  };

  if (loadingEnrollment || loadingCourses || loadingUsers) {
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
          {enrollmentId ? 'Chỉnh Sửa Đăng Ký' : 'Tạo Đăng Ký Mới'}
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* User & Course Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="user_id" className="block text-sm font-medium text-gray-700 mb-2">
                Người Dùng <span className="text-red-500">*</span>
              </label>
              <select
                id="user_id"
                name="user_id"
                value={formData.user_id}
                onChange={handleChange}
                required
                disabled={!!enrollmentId}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Chọn người dùng</option>
                {users.map((user) => {
                  const userId = (user as any).user_id || user.id;
                  return (
                    <option key={userId} value={userId}>
                      {user.full_name || user.username} ({user.email})
                    </option>
                  );
                })}
              </select>
            </div>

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
                disabled={!!enrollmentId}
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
          </div>

          {/* Status & Progress - only show when editing */}
          {enrollmentId && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div>
                  <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                    Trạng Thái <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  >
                    <option value="active">Đang Học</option>
                    <option value="completed">Hoàn Thành</option>
                    <option value="dropped">Đã Hủy</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="progress" className="block text-sm font-medium text-gray-700 mb-2">
                    Tiến Độ (%) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="progress"
                    name="progress"
                    value={formData.progress}
                    onChange={handleChange}
                    required
                    min="0"
                    max="100"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div>
                  <label htmlFor="final_grade" className="block text-sm font-medium text-gray-700 mb-2">
                    Điểm Cuối Kỳ (0-10)
                  </label>
                  <input
                    type="number"
                    id="final_grade"
                    name="final_grade"
                    value={formData.final_grade || ''}
                    onChange={handleChange}
                    min="0"
                    max="10"
                    step="0.1"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    placeholder="Để trống nếu chưa có điểm"
                  />
                </div>

                <div>
                  <label htmlFor="completion_date" className="block text-sm font-medium text-gray-700 mb-2">
                    Ngày Hoàn Thành
                  </label>
                  <input
                    type="datetime-local"
                    id="completion_date"
                    name="completion_date"
                    value={formData.completion_date || ''}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>
            </>
          )}

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => window.location.href = '/admin/enrollments'}
              className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? 'Đang xử lý...' : enrollmentId ? 'Cập Nhật' : 'Tạo Đăng Ký'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}













