import { useState, FormEvent, useEffect } from 'react';
import api from '../../lib/api';

interface TestCaseFormData {
  exercise_id: string;
  input_data: string;
  expected_output: string;
  is_hidden: boolean;
  points: number;
  description: string;
  order_index: number;
}

interface TestCaseFormProps {
  testCaseId?: string;
  onSuccess?: () => void;
}

export default function TestCaseForm({ testCaseId: propTestCaseId, onSuccess }: TestCaseFormProps) {
  const getTestCaseId = (): string | undefined => {
    if (propTestCaseId) return propTestCaseId;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const match = path.match(/\/admin\/testcases\/([^/]+)$/);
      if (match && match[1] !== 'new') {
        return match[1];
      }
    }
    return undefined;
  };

  const testCaseId = getTestCaseId();
  const [loading, setLoading] = useState(false);
  const [loadingTestCase, setLoadingTestCase] = useState(!!testCaseId);
  const [loadingExercises, setLoadingExercises] = useState(true);
  const [error, setError] = useState('');
  const [exercises, setExercises] = useState<any[]>([]);
  const [formData, setFormData] = useState<TestCaseFormData>({
    exercise_id: '',
    input_data: '',
    expected_output: '',
    is_hidden: false,
    points: 0,
    description: '',
    order_index: 0,
  });

  useEffect(() => {
    fetchExercises();
    if (testCaseId) {
      loadTestCase();
    }
  }, [testCaseId]);

  const fetchExercises = async () => {
    try {
      setLoadingExercises(true);
      const response = await api.get('/admin/exercises');
      setExercises(response.data.data || response.data || []);
    } catch (err: any) {
      console.error('Failed to fetch exercises:', err);
    } finally {
      setLoadingExercises(false);
    }
  };

  const loadTestCase = async () => {
    try {
      setLoadingTestCase(true);
      const response = await api.get(`/admin/testcases/${testCaseId}`);
      const data = response.data.data || response.data;
      setFormData({
        exercise_id: data.exercise_id || '',
        input_data: data.input_data || '',
        expected_output: data.expected_output || '',
        is_hidden: data.is_hidden || false,
        points: data.points || 0,
        description: data.description || '',
        order_index: data.order_index || 0,
      });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải thông tin test case');
      console.error('Load test case error:', err);
    } finally {
      setLoadingTestCase(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData: any = {
        ...formData,
        points: parseFloat(formData.points.toString()) || 0,
        order_index: parseInt(formData.order_index.toString()) || 0,
        description: formData.description || null,
      };

      if (testCaseId) {
        await api.put(`/admin/testcases/${testCaseId}`, submitData);
      } else {
        await api.post('/admin/testcases', submitData);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin/testcases';
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message || 
                          err.response?.data?.message || 
                          err.message || 
                          testCaseId ? 'Cập nhật test case thất bại' : 'Tạo test case thất bại';
      setError(errorMessage);
      console.error('Submit error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  if (loadingTestCase || loadingExercises) {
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
          {testCaseId ? 'Chỉnh Sửa Test Case' : 'Tạo Test Case Mới'}
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Exercise Selection */}
          <div>
            <label htmlFor="exercise_id" className="block text-sm font-medium text-gray-700 mb-2">
              Bài Tập <span className="text-red-500">*</span>
            </label>
            <select
              id="exercise_id"
              name="exercise_id"
              value={formData.exercise_id}
              onChange={handleChange}
              required
              disabled={!!testCaseId}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">Chọn bài tập</option>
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

          {/* Input Data & Expected Output */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="input_data" className="block text-sm font-medium text-gray-700 mb-2">
                Input Data <span className="text-red-500">*</span>
              </label>
              <textarea
                id="input_data"
                name="input_data"
                value={formData.input_data}
                onChange={handleChange}
                required
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
                placeholder="Nhập input cho test case..."
              />
            </div>

            <div>
              <label htmlFor="expected_output" className="block text-sm font-medium text-gray-700 mb-2">
                Expected Output <span className="text-red-500">*</span>
              </label>
              <textarea
                id="expected_output"
                name="expected_output"
                value={formData.expected_output}
                onChange={handleChange}
                required
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
                placeholder="Nhập output mong đợi..."
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Mô Tả
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Mô tả về test case này..."
            />
          </div>

          {/* Points, Order Index, Is Hidden */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <div>
              <label htmlFor="points" className="block text-sm font-medium text-gray-700 mb-2">
                Điểm
              </label>
              <input
                type="number"
                id="points"
                name="points"
                value={formData.points}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label htmlFor="order_index" className="block text-sm font-medium text-gray-700 mb-2">
                Thứ Tự
              </label>
              <input
                type="number"
                id="order_index"
                name="order_index"
                value={formData.order_index}
                onChange={handleChange}
                min="0"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>

            <div className="flex items-end">
              <div className="w-full">
                <label className="flex items-center h-12 px-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    id="is_hidden"
                    name="is_hidden"
                    checked={formData.is_hidden}
                    onChange={(e) => setFormData((prev) => ({ ...prev, is_hidden: e.target.checked }))}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 block text-sm text-gray-700">
                    Ẩn test case (hidden)
                  </span>
                </label>
                <p className="mt-1 text-xs text-gray-500">Ẩn test case khỏi học viên</p>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => window.location.href = '/admin/testcases'}
              className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? 'Đang xử lý...' : testCaseId ? 'Cập Nhật' : 'Tạo Test Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}













