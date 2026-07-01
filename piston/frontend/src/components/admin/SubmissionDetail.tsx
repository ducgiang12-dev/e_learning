import { useEffect, useState } from 'react';
import api from '../../lib/api';

interface SubmissionDetailProps {
  submissionId?: string;
}

interface Submission {
  submission_id: string;
  user_id: string;
  exercise_id: string;
  source_code: string;
  programming_language: string;
  submission_date: string;
  attempt_number: number;
  score: number | null;
  status: 'pending' | 'passed' | 'failed' | 'error';
  execution_time_ms: number | null;
  memory_usage_mb: number | null;
  passed_test_cases: number;
  total_test_cases: number;
  is_completed: boolean;
  execution_result: any | null;
  error_message: string | null;
  created_at: string;
}

export default function SubmissionDetail({ submissionId: propSubmissionId }: SubmissionDetailProps) {
  const getSubmissionId = (): string | undefined => {
    if (propSubmissionId) return propSubmissionId;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const match = path.match(/\/admin\/submissions\/([^/]+)$/);
      if (match) {
        return match[1];
      }
    }
    return undefined;
  };

  const submissionId = getSubmissionId();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [exercise, setExercise] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (submissionId) {
      loadSubmission();
    }
  }, [submissionId]);

  const loadSubmission = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/admin/submissions/${submissionId}`);
      const data = response.data.data || response.data;
      setSubmission(data);

      // Load exercise and user
      if (data.exercise_id) {
        try {
          const exerciseResponse = await api.get(`/admin/exercises/${data.exercise_id}`);
          setExercise(exerciseResponse.data.data || exerciseResponse.data);
        } catch (err) {
          console.error('Failed to load exercise:', err);
        }
      }

      if (data.user_id) {
        try {
          const userResponse = await api.get(`/admin/users/${data.user_id}`);
          setUser(userResponse.data.data || userResponse.data);
        } catch (err) {
          console.error('Failed to load user:', err);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải chi tiết bài nộp');
      console.error('Load submission error:', err);
    } finally {
      setLoading(false);
    }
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

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="bg-red-50 border-2 border-red-200 text-red-700 px-6 py-4 rounded-xl">
        <div className="flex items-center">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error || 'Không tìm thấy bài nộp'}
        </div>
        <button
          onClick={() => window.history.back()}
          className="mt-4 px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Quay lại
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="bg-gradient-primary rounded-xl md:rounded-2xl p-4 md:p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Chi Tiết Bài Nộp</h1>
            <div className="flex flex-wrap gap-2 text-blue-100 text-sm md:text-base">
              <span className="font-semibold">{exercise?.title || 'Bài tập'}</span>
              <span>•</span>
              <span>Lần nộp {submission.attempt_number}</span>
            </div>
          </div>
          <a
            href="/admin/submissions"
            className="bg-white/10 hover:bg-white/20 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold transition-all duration-200 backdrop-blur-sm flex items-center justify-center whitespace-nowrap border border-white/20"
          >
            <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="text-sm md:text-base">Quay Lại</span>
          </a>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
          <div className="text-sm text-gray-500 font-medium mb-1">Người Nộp</div>
          <div className="text-lg font-bold text-gray-900">{user?.full_name || user?.username || 'Không xác định'}</div>
          <div className="text-sm text-gray-500 truncate">{user?.email || ''}</div>
        </div>
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
          <div className="text-sm text-gray-500 font-medium mb-1">Trạng Thái</div>
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(submission.status)}`}>
            {getStatusLabel(submission.status)}
          </span>
        </div>
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
          <div className="text-sm text-gray-500 font-medium mb-1">Điểm Số</div>
          <div className="text-lg font-bold text-gray-900">
            {submission.score !== null && submission.score !== undefined ? submission.score : 'Chưa chấm'}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
          <div className="text-sm text-gray-500 font-medium mb-1">Test Cases</div>
          <div className="text-lg font-bold text-gray-900">
            {submission.total_test_cases > 0
              ? `${submission.passed_test_cases}/${submission.total_test_cases}`
              : 'N/A'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column: Code & Details */}
        <div className="xl:col-span-2 space-y-6">
          {/* Code */}
          <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">Mã Nguồn</h2>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200 uppercase">
                {submission.programming_language}
              </span>
            </div>
            <div className="relative bg-gray-900">
              <pre className="p-4 text-sm text-gray-300 font-mono overflow-auto max-h-[600px] whitespace-pre-wrap">
                {submission.source_code}
              </pre>
            </div>
          </div>

          {/* Error Message */}
          {submission.error_message && (
            <div className="bg-white rounded-xl shadow-md border border-red-200 overflow-hidden">
              <div className="bg-red-50 px-6 py-3 border-b border-red-100">
                <h2 className="text-lg font-bold text-red-800 flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Lỗi Thực Thi
                </h2>
              </div>
              <pre className="p-6 text-red-700 font-mono text-sm whitespace-pre-wrap bg-white">
                {submission.error_message}
              </pre>
            </div>
          )}
        </div>

        {/* Right Column: Execution Results */}
        <div className="space-y-6">
          {/* Execution Stats */}
          <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-bold text-gray-900">Thông Tin Thực Thi</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <span className="text-gray-600">Thời gian</span>
                <span className="font-mono font-semibold text-gray-900">{formatTime(submission.execution_time_ms)}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <span className="text-gray-600">Bộ nhớ</span>
                <span className="font-mono font-semibold text-gray-900">
                  {submission.memory_usage_mb ? `${Number(submission.memory_usage_mb).toFixed(2)} MB` : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <span className="text-gray-600">Ngày nộp</span>
                <span className="font-semibold text-gray-900 text-right">{formatDate(submission.submission_date)}</span>
              </div>
            </div>
          </div>

          {/* Test Cases List */}
          {submission.execution_result && Array.isArray(submission.execution_result) && submission.execution_result.length > 0 && (
            <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">Chi Tiết Test Cases</h2>
              </div>
              <div className="p-4 space-y-3 max-h-[600px] overflow-y-auto">
                {submission.execution_result.map((test: any, index: number) => (
                  <div key={index} className={`border rounded-lg p-3 transition-colors ${test.passed ? 'border-green-200 bg-green-50/50' : 'border-red-200 bg-red-50/50'}`}>
                    <div className="flex justify-between items-center mb-2">
                      <span className={`font-bold text-sm ${test.passed ? 'text-green-700' : 'text-red-700'}`}>
                        Test Case #{index + 1}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${test.passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {test.passed ? 'Passed' : 'Failed'}
                      </span>
                    </div>

                    {!test.is_hidden ? (
                      <div className="text-xs space-y-1.5 mt-2 bg-white/50 p-2 rounded border border-gray-100">
                        <div><span className="font-semibold text-gray-600">In:</span> <code className="font-mono text-gray-800">{test.input}</code></div>
                        <div><span className="font-semibold text-gray-600">Exp:</span> <code className="font-mono text-gray-800">{test.expected_output}</code></div>
                        <div><span className="font-semibold text-gray-600">Act:</span> <code className="font-mono text-gray-800">{test.actual_output}</code></div>
                      </div>
                    ) : (
                      <div className="text-xs text-gray-500 italic mt-1">Hidden test case</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
