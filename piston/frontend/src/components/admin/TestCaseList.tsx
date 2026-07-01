import { useEffect, useState } from 'react';
import api from '../../lib/api';
import Modal from '../ui/Modal';
import { useToast } from '../Toast';

interface TestCase {
  test_case_id?: string;
  id?: string;
  exercise_id: string;
  input_data: string;
  expected_output: string;
  is_hidden: boolean;
  points: number;
  description?: string | null;
  order_index: number;
  created_at: string;
}

export default function TestCaseList() {
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [selectedVisibility, setSelectedVisibility] = useState<string>('');
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; testCaseId: string | null }>({
    isOpen: false,
    testCaseId: null,
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchExercises();
    fetchTestCases();
  }, []);

  useEffect(() => {
    fetchTestCases();
  }, [selectedExercise, selectedVisibility]);

  const fetchExercises = async () => {
    try {
      const response = await api.get('/admin/exercises');
      setExercises(response.data.data || response.data || []);
    } catch (err) {
      console.error('Failed to fetch exercises:', err);
    }
  };

  const fetchTestCases = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (selectedExercise) params.exercise_id = selectedExercise;
      if (selectedVisibility !== '') params.is_hidden = selectedVisibility === 'hidden';
      
      const response = await api.get<{ data: TestCase[]; pagination?: any }>('/admin/testcases', { params });
      setTestCases(response.data.data || response.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách test cases');
      console.error('Fetch test cases error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteModal({ isOpen: true, testCaseId: id });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.testCaseId) return;

    try {
      await api.delete(`/admin/testcases/${deleteModal.testCaseId}`);
      setTestCases(testCases.filter((t) => {
        const testCaseId = t.test_case_id || t.id;
        return testCaseId !== deleteModal.testCaseId;
      }));
      showToast('Xóa test case thành công!', 'success');
      setDeleteModal({ isOpen: false, testCaseId: null });
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể xóa test case', 'error');
    }
  };

  const getExerciseName = (exerciseId: string) => {
    const exercise = exercises.find((e) => (e as any).exercise_id === exerciseId || e.id === exerciseId);
    return exercise?.title || 'Không xác định';
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  };

  const truncateText = (text: string, maxLength: number = 50) => {
    if (!text) return '-';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error && testCases.length === 0) {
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
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Quản Lý Test Cases</h1>
            <p className="text-blue-100 text-sm md:text-base">Xem và quản lý tất cả test cases cho các bài tập</p>
          </div>
          <a
            href="/admin/testcases/new"
            className="bg-white text-primary-600 px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg flex items-center justify-center whitespace-nowrap"
          >
            <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm md:text-base">Tạo Test Case Mới</span>
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            <label htmlFor="visibility-filter" className="block text-sm font-medium text-gray-700 mb-2">
              Lọc theo hiển thị
            </label>
            <select
              id="visibility-filter"
              value={selectedVisibility}
              onChange={(e) => setSelectedVisibility(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Tất cả</option>
              <option value="visible">Hiển thị</option>
              <option value="hidden">Ẩn</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {testCases.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">Chưa có test case nào</p>
            <p className="text-gray-400 text-sm mb-4">Tạo test case đầu tiên để bắt đầu</p>
            <a href="/admin/testcases/new" className="btn-primary text-sm">
              + Tạo Test Case Mới
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="block md:hidden space-y-4">
            {testCases.map((testCase) => {
              const testCaseId = testCase.test_case_id || testCase.id;
              return (
                <div key={testCaseId} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 mb-1">{getExerciseName(testCase.exercise_id)}</h3>
                      {testCase.description && (
                        <p className="text-sm text-gray-600 mb-2">{testCase.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {testCase.is_hidden ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                        Ẩn
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Hiển thị
                      </span>
                    )}
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                      {testCase.points} điểm
                    </span>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                      Thứ tự: {testCase.order_index}
                    </span>
                  </div>
                  <div className="mb-4 space-y-2">
                    <div>
                      <div className="text-xs font-semibold text-gray-700 mb-1">Input:</div>
                      <pre className="text-xs bg-gray-50 p-2 rounded border border-gray-200 overflow-x-auto whitespace-pre-wrap">
                        {truncateText(testCase.input_data, 100)}
                      </pre>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-700 mb-1">Expected Output:</div>
                      <pre className="text-xs bg-gray-50 p-2 rounded border border-gray-200 overflow-x-auto whitespace-pre-wrap">
                        {truncateText(testCase.expected_output, 100)}
                      </pre>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mb-4">
                    Ngày tạo: {formatDate(testCase.created_at)}
                  </div>
                  <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
                    <a
                      href={`/admin/testcases/${testCaseId}`}
                      className="text-primary-600 hover:text-primary-800 font-semibold text-sm flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Sửa
                    </a>
                    <button
                      onClick={() => handleDeleteClick(testCaseId!)}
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
                      Input
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Expected Output
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Điểm
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Hiển Thị
                    </th>
                    <th className="px-4 lg:px-6 py-3 md:py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Thao Tác
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {testCases.map((testCase) => {
                    const testCaseId = testCase.test_case_id || testCase.id;
                    return (
                      <tr key={testCaseId} className="hover:bg-blue-50/50 transition-colors duration-150">
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <div className="text-sm font-semibold text-gray-900">{getExerciseName(testCase.exercise_id)}</div>
                          {testCase.description && (
                            <div className="text-xs text-gray-500 mt-1">{truncateText(testCase.description, 50)}</div>
                          )}
                          <div className="text-xs text-gray-400 mt-1">Thứ tự: {testCase.order_index}</div>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <pre className="text-xs bg-gray-50 p-2 rounded border border-gray-200 max-w-xs overflow-x-auto whitespace-pre-wrap">
                            {truncateText(testCase.input_data, 80)}
                          </pre>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4">
                          <pre className="text-xs bg-gray-50 p-2 rounded border border-gray-200 max-w-xs overflow-x-auto whitespace-pre-wrap">
                            {truncateText(testCase.expected_output, 80)}
                          </pre>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                            {testCase.points} điểm
                          </span>
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap">
                          {testCase.is_hidden ? (
                            <span className="inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                              </svg>
                              Ẩn
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 md:px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              Hiển thị
                            </span>
                          )}
                        </td>
                        <td className="px-4 lg:px-6 py-3 md:py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2 md:space-x-3">
                            <a
                              href={`/admin/testcases/${testCaseId}`}
                              className="text-primary-600 hover:text-primary-800 font-semibold flex items-center"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Sửa
                            </a>
                            <button
                              onClick={() => handleDeleteClick(testCaseId!)}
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
        onClose={() => setDeleteModal({ isOpen: false, testCaseId: null })}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa test case này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}


