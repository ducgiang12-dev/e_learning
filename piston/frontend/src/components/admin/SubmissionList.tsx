import { useEffect, useState } from 'react';
import api from '../../lib/api';
import Modal from '../ui/Modal';
import { useToast } from '../Toast';

interface Submission {
  submission_id?: string;
  id?: string;
  user_id: string;
  exercise_id: string;
  source_code: string;
  programming_language: string;
  submission_date: string;
  attempt_number: number;
  score?: number | null;
  status: 'pending' | 'passed' | 'failed' | 'error';
  execution_time_ms?: number | null;
  memory_usage_mb?: number | null;
  passed_test_cases: number;
  total_test_cases: number;
  is_completed: boolean;
  execution_result?: any | null;
  error_message?: string | null;
  created_at: string;
  // Joined fields
  username?: string;
  full_name?: string;
  email?: string;
  exercise_title?: string;
}

export default function SubmissionList() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [exercises, setExercises] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; submissionId: string | null }>({
    isOpen: false,
    submissionId: null,
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchExercises();
    fetchUsers();
    fetchSubmissions();
  }, []);

  useEffect(() => {
    fetchSubmissions();
  }, [selectedExercise, selectedStatus, selectedLanguage]);

  const fetchExercises = async () => {
    try {
      const response = await api.get('/admin/exercises');
      setExercises(response.data.data || response.data || []);
    } catch (err) {
      console.error('Failed to fetch exercises:', err);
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

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (selectedExercise) params.exercise_id = selectedExercise;
      if (selectedStatus) params.status = selectedStatus;
      if (selectedLanguage) params.programming_language = selectedLanguage;

      const response = await api.get<{ data: Submission[]; pagination?: any }>('/admin/submissions', { params });
      setSubmissions(response.data.data || response.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách bài nộp');
      console.error('Fetch submissions error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteModal({ isOpen: true, submissionId: id });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.submissionId) return;

    try {
      await api.delete(`/admin/submissions/${deleteModal.submissionId}`);
      setSubmissions(submissions.filter((s) => {
        const submissionId = s.submission_id || s.id;
        return submissionId !== deleteModal.submissionId;
      }));
      showToast('Xóa bài nộp thành công!', 'success');
      setDeleteModal({ isOpen: false, submissionId: null });
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể xóa bài nộp', 'error');
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Đang Chờ';
      case 'passed': return 'Đạt';
      case 'failed': return 'Không Đạt';
      case 'error': return 'Lỗi';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'passed': return 'bg-green-100 text-green-800 border-green-200';
      case 'failed': return 'bg-red-100 text-red-800 border-red-200';
      case 'error': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getExerciseName = (submission: Submission) => {
    if (submission.exercise_title) return submission.exercise_title;
    const exercise = exercises.find((e) => (e as any).exercise_id === submission.exercise_id || e.id === submission.exercise_id);
    return exercise?.title || 'Không xác định';
  };

  const getUserName = (submission: Submission) => {
    if (submission.full_name) return submission.full_name;
    if (submission.username) return submission.username;

    const user = users.find((u) => (u as any).user_id === submission.user_id || u.id === submission.user_id);
    return user?.full_name || user?.username || 'Không xác định';
  };

  const getUserEmail = (submission: Submission) => {
    if (submission.email) return submission.email;

    const user = users.find((u) => (u as any).user_id === submission.user_id || u.id === submission.user_id);
    return user?.email || '';
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  const formatTime = (ms?: number | null) => {
    if (!ms) return '-';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatMemory = (mb: any) => {
    if (!mb) return '-';
    return `${Number(mb).toFixed(2)} MB`;
  };

  const truncateCode = (code: string, maxLength: number = 100) => {
    if (!code) return '-';
    if (code.length <= maxLength) return code;
    return code.substring(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="bg-gradient-primary rounded-xl md:rounded-2xl p-4 md:p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Quản Lý Bài Nộp</h1>
            <p className="text-blue-100 text-sm md:text-base">Xem và quản lý tất cả bài nộp code của học viên</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="exercise-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Lọc theo bài tập
            </label>
            <select
              id="exercise-filter"
              value={selectedExercise}
              onChange={(e) => setSelectedExercise(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Tất cả bài tập</option>
              {exercises.map((exercise) => {
                const exerciseId = (exercise as any).exercise_id || exercise.id;
                return (
                  <option key={exerciseId} value={exerciseId}>
                    {exercise.title}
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
              <option value="pending">Đang Chờ</option>
              <option value="passed">Đạt</option>
              <option value="failed">Không Đạt</option>
              <option value="error">Lỗi</option>
            </select>
          </div>
          <div>
            <label htmlFor="language-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Lọc theo ngôn ngữ
            </label>
            <select
              id="language-filter"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Tất cả ngôn ngữ</option>
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="c">C</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {submissions.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">Chưa có bài nộp nào</p>
            <p className="text-gray-400 text-sm">Các bài nộp sẽ hiển thị ở đây</p>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-4">
            {submissions.map((submission) => {
              const submissionId = submission.submission_id || submission.id;
              return (
                <div key={submissionId} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 mb-1">{getExerciseName(submission)}</h3>
                      <p className="text-sm text-gray-600 mb-1">{getUserName(submission)}</p>
                      <p className="text-xs text-gray-500">{getUserEmail(submission)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(submission.status)}`}>
                      {getStatusLabel(submission.status)}
                    </span>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                      {submission.programming_language}
                    </span>
                    {submission.score !== null && submission.score !== undefined && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                        Điểm: {submission.score}
                      </span>
                    )}
                    {submission.total_test_cases > 0 && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
                        {submission.passed_test_cases}/{submission.total_test_cases} test cases
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 mb-4 space-y-1">
                    <div>Lần nộp: {submission.attempt_number}</div>
                    <div>Ngày nộp: {formatDate(submission.submission_date)}</div>
                    {submission.execution_time_ms && (
                      <div>Thời gian: {formatTime(submission.execution_time_ms)}</div>
                    )}
                    {submission.memory_usage_mb && (
                      <div>Bộ nhớ: {Number(submission.memory_usage_mb).toFixed(2)} MB</div>
                    )}
                  </div>
                  {submission.error_message && (
                    <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                      {submission.error_message}
                    </div>
                  )}
                  <div className="mb-4">
                    <div className="text-xs font-semibold text-gray-700 mb-1">Mã nguồn:</div>
                    <pre className="text-xs bg-gray-50 p-2 rounded border border-gray-200 overflow-x-auto max-h-32">
                      {truncateCode(submission.source_code, 200)}
                    </pre>
                  </div>
                  <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
                    <a
                      href={`/admin/submissions/${submissionId}`}
                      className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Xem
                    </a>
                    <button
                      onClick={() => handleDeleteClick(submissionId!)}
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
                      Bài Tập
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Người Nộp
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Ngôn Ngữ
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Trạng Thái
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Điểm
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Ngày Nộp
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Thao Tác
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {submissions.map((submission) => {
                    const submissionId = submission.submission_id || submission.id;
                    return (
                      <tr key={submissionId} className="hover:bg-blue-50/50 transition-colors duration-150">
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-bold text-gray-900">{getExerciseName(submission)}</div>
                          <div className="text-xs text-gray-500">Lần {submission.attempt_number}</div>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-medium text-gray-900">{getUserName(submission)}</div>
                          <div className="text-xs text-gray-500">{getUserEmail(submission)}</div>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                            {submission.programming_language}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(submission.status)}`}>
                            {getStatusLabel(submission.status)}
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          {submission.score !== null && submission.score !== undefined ? (
                            <div className="text-sm font-bold text-gray-900">{submission.score}</div>
                          ) : (
                            <div className="text-sm text-gray-400">-</div>
                          )}
                          {submission.total_test_cases > 0 && (
                            <div className="text-xs text-gray-500">{submission.passed_test_cases}/{submission.total_test_cases} passed</div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{formatDate(submission.submission_date)}</div>
                          {submission.execution_time_ms && (
                            <div className="text-xs text-gray-500">{formatTime(submission.execution_time_ms)}</div>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2 md:space-x-3">
                            <a
                              href={`/admin/submissions/${submissionId}`}
                              className="text-primary-600 hover:text-primary-800 font-semibold flex items-center"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              Xem
                            </a>
                            <button
                              onClick={() => handleDeleteClick(submissionId!)}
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
        onClose={() => setDeleteModal({ isOpen: false, submissionId: null })}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa bài nộp này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}


