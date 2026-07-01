import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import api from '../../lib/api';

interface Exercise {
  exercise_id: string;
  title: string;
  problem_description: string;
  sample_code?: string | null;
  sample_input?: string | null;
  sample_output?: string | null;
  expected_output?: string | null;
  difficulty: number | null;
  max_score: number;
}

interface Language {
  value: string;
  label: string;
  versions: string[];
  aliases: string[];
}

interface TestCaseResult {
  testCaseId: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  isPassed: boolean;
  executionTimeMs: number | null;
  memoryUsageMb: number | null;
  errorMessage: string | null;
  points?: number | null;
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
  error_message: string | null;
  execution_result?: TestCaseResult[];
}

interface ReviewResult {
  review: string;
  suggestions: string;
  qualityScore: number;
}

export default function ExerciseSubmit() {
  const getExerciseId = (): string | null => {
    if (typeof window === 'undefined') return null;
    const path = window.location.pathname;
    const match = path.match(/\/exercises\/([^/]+)\/submit/);
    return match ? match[1] : null;
  };

  const [exerciseId, setExerciseId] = useState<string | null>(getExerciseId());
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sourceCode, setSourceCode] = useState('');
  const [programmingLanguage, setProgrammingLanguage] = useState('python');
  const [programmingLanguages, setProgrammingLanguages] = useState<Language[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [latestSubmission, setLatestSubmission] = useState<Submission | null>(null);

  // AI Review state
  const [reviewLoadingId, setReviewLoadingId] = useState<string | null>(null);
  const [currentReview, setCurrentReview] = useState<ReviewResult | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedSubmissionForReview, setSelectedSubmissionForReview] = useState<Submission | null>(null);

  useEffect(() => {
    const id = getExerciseId();
    if (id) {
      setExerciseId(id);
      fetchLanguages();
      fetchExercise(id);
      fetchSubmissions(id);
    } else {
      setError('Không tìm thấy ID bài tập');
      setLoading(false);
    }
  }, []);

  const fetchLanguages = async () => {
    try {
      const response = await api.get('/languages');
      const languages = response.data.data || [];
      setProgrammingLanguages(languages);

      // Set default language if available
      if (languages.length > 0) {
        const pythonLang = languages.find((l: Language) => l.value === 'python');
        if (pythonLang) {
          setProgrammingLanguage('python');
        } else {
          setProgrammingLanguage(languages[0].value);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch languages:', err);
      // Fallback to hardcoded languages if API fails
      const fallbackLanguages: Language[] = [
        { value: 'python', label: 'Python', versions: [], aliases: [] },
        { value: 'javascript', label: 'JavaScript', versions: [], aliases: [] },
        { value: 'java', label: 'Java', versions: [], aliases: [] },
        { value: 'cpp', label: 'C++', versions: [], aliases: [] },
        { value: 'c', label: 'C', versions: [], aliases: [] },
        { value: 'csharp', label: 'C#', versions: [], aliases: [] },
      ];
      setProgrammingLanguages(fallbackLanguages);
    }
  };

  const fetchExercise = async (id: string) => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get(`/exercises/${id}`);
      const exerciseData = response.data.data || response.data;
      setExercise(exerciseData);

      // Pre-fill code editor with sample_code if available
      if (exerciseData.sample_code) {
        setSourceCode(exerciseData.sample_code);
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải bài tập';
      setError(errorMsg);
      console.error('Failed to fetch exercise:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async (id: string) => {
    try {
      setLoadingSubmissions(true);
      const response = await api.get(`/exercises/${id}/submissions`);
      setSubmissions(response.data.data || response.data || []);
    } catch (err: any) {
      console.error('Failed to fetch submissions:', err);
      setSubmissions([]);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleSubmit = async () => {
    if (!exerciseId || !sourceCode.trim()) {
      setSubmitError('Vui lòng nhập code trước khi nộp bài');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError('');

      console.log('[ExerciseSubmit] Submitting code', {
        exerciseId,
        programmingLanguage,
        sourceCodeLength: sourceCode.length,
        sourceCodePreview: sourceCode.substring(0, 100),
      });

      const response = await api.post(`/exercises/${exerciseId}/submit`, {
        source_code: sourceCode,
        programming_language: programmingLanguage,
      });

      console.log('[ExerciseSubmit] Submit response received', {
        status: response.status,
        data: response.data,
        submission: response.data.data,
        executionResult: response.data.data?.execution_result,
        executionResultLength: response.data.data?.execution_result?.length,
        executionResultDetails: response.data.data?.execution_result?.map((r: any, idx: number) => ({
          index: idx,
          testCaseId: r.testCaseId,
          isPassed: r.isPassed,
          hasError: !!r.errorMessage,
          errorMessage: r.errorMessage,
          actualOutput: r.actualOutput,
          expectedOutput: r.expectedOutput,
          input: r.input,
        })),
      });

      const submission = response.data.data;

      // Log full submission object
      console.log('[ExerciseSubmit] Full submission object:', JSON.stringify(submission, null, 2));

      setLatestSubmission(submission);

      // Refresh submissions list
      await fetchSubmissions(exerciseId);

      // Auto-trigger AI Code Review
      handleCodeReview(submission);

    } catch (err: any) {
      console.error('[ExerciseSubmit] Submission failed:', err);
      console.error('[ExerciseSubmit] Error response:', err.response?.data);
      console.error('[ExerciseSubmit] Error details:', {
        message: err.message,
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data,
      });
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || 'Có lỗi xảy ra khi nộp bài';
      setSubmitError(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCodeReview = async (submission: Submission) => {
    if (reviewLoadingId) return;

    setReviewLoadingId(submission.submission_id);
    setSelectedSubmissionForReview(submission);

    try {
      const res = await api.post('/ai/code-review', {
        code: submission.source_code,
        language: submission.programming_language,
        exercise_id: submission.exercise_id,
        submission_status: submission.status,
        error_message: submission.error_message,
        test_case_results: submission.execution_result
      });
      setCurrentReview(res.data.data);
      setShowReviewModal(true);
    } catch (err: any) {
      console.error('Code review failed', err);
      alert(err.response?.data?.error?.message || 'Không thể lấy đánh giá từ AI. Vui lòng thử lại sau.');
    } finally {
      setReviewLoadingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'passed':
        return (
          <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
            Passed
          </span>
        );
      case 'failed':
        return (
          <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
            Failed
          </span>
        );
      case 'error':
        return (
          <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
            Error
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-semibold">
            Pending
          </span>
        );
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  const truncateCode = (code: string, maxLength: number = 100) => {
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

  if (error || !exercise) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        {error || 'Không tìm thấy bài tập'}
      </div>
    );
  }

  return (
    <>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{exercise.title}</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                window.location.href = `/exercises/${exerciseId}`;
              }}
              className="text-primary-600 hover:text-primary-700 font-medium"
            >
              ← Quay lại chi tiết
            </button>
            <button
              onClick={() => {
                window.location.href = '/exercises';
              }}
              className="text-gray-600 hover:text-gray-700 font-medium"
            >
              Danh sách bài tập
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Code Editor */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Code Editor</h2>
                <select
                  value={programmingLanguage}
                  onChange={(e) => setProgrammingLanguage(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  {programmingLanguages.length > 0 ? (
                    programmingLanguages.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="python">Python</option>
                      <option value="javascript">JavaScript</option>
                      <option value="java">Java</option>
                      <option value="cpp">C++</option>
                      <option value="c">C</option>
                      <option value="csharp">C#</option>
                    </>
                  )}
                </select>
              </div>

              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <Editor
                  height="500px"
                  language={programmingLanguage}
                  value={sourceCode}
                  onChange={(value) => setSourceCode(value || '')}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </div>

              {/* Submit Button */}
              <div className="mt-4">
                {submitError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <p className="text-red-800 text-sm">{submitError}</p>
                  </div>
                )}

                {latestSubmission && latestSubmission.status === 'passed' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                    <p className="text-green-800 text-sm font-semibold">
                      ✓ Nộp bài thành công! Điểm: {latestSubmission.score}/{exercise.max_score}
                    </p>
                  </div>
                )}

                <button
                  onClick={handleSubmit}
                  disabled={submitting || !sourceCode.trim()}
                  className={`w-full px-6 py-3 rounded-lg font-semibold transition-colors ${submitting || !sourceCode.trim()
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                    }`}
                >
                  {submitting ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Đang chấm điểm...
                    </span>
                  ) : (
                    'Nộp bài'
                  )}
                </button>
              </div>

              {/* Latest Submission Results */}
              {latestSubmission && latestSubmission.execution_result && latestSubmission.execution_result.length > 0 && (
                <div className="mt-6 bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Kết quả chấm điểm</h3>
                    <button
                      onClick={() => handleCodeReview(latestSubmission)}
                      disabled={!!reviewLoadingId}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-md shadow-indigo-200 disabled:opacity-50"
                    >
                      {reviewLoadingId === latestSubmission.submission_id ? (
                        <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> Đang phân tích...</>
                      ) : (
                        <><span className="text-lg">🤖</span> AI Code Review</>
                      )}
                    </button>
                  </div>
                  <div className="space-y-3">
                    {latestSubmission.execution_result.map((result, index) => (
                      <div
                        key={result.testCaseId || index}
                        className={`border rounded-lg p-3 ${result.isPassed
                          ? 'bg-green-50 border-green-200'
                          : 'bg-red-50 border-red-200'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">
                              Test case {index + 1}
                            </span>
                            {result.points !== undefined && result.points !== null && Number(result.points) > 0 && (
                              <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs font-semibold">
                                {result.isPassed ? Number(result.points).toFixed(2) : '0.00'}/{Number(result.points).toFixed(2)} điểm
                              </span>
                            )}
                          </div>
                          {result.isPassed ? (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
                              ✓ Passed
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
                              ✗ Failed
                            </span>
                          )}
                        </div>

                        {result.input && result.input !== '[Hidden]' && (
                          <div className="mb-2">
                            <span className="text-xs font-semibold text-gray-600">Input:</span>
                            <pre className="mt-1 text-xs bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                              {result.input}
                            </pre>
                          </div>
                        )}

                        {result.expectedOutput && result.expectedOutput !== '[Hidden]' && (
                          <div className="mb-2">
                            <span className="text-xs font-semibold text-gray-600">Expected Output:</span>
                            <pre className="mt-1 text-xs bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                              {result.expectedOutput}
                            </pre>
                          </div>
                        )}

                        {result.actualOutput && (
                          <div className="mb-2">
                            <span className="text-xs font-semibold text-gray-600">Your Output:</span>
                            <pre className={`mt-1 text-xs bg-white p-2 rounded border overflow-x-auto ${result.isPassed ? 'border-green-200' : 'border-red-200'
                              }`}>
                              {result.actualOutput}
                            </pre>
                          </div>
                        )}

                        {result.errorMessage && (
                          <div className="mb-2">
                            <span className="text-xs font-semibold text-red-600">Error:</span>
                            <pre className="mt-1 text-xs bg-red-100 p-2 rounded border border-red-200 overflow-x-auto text-red-700">
                              {result.errorMessage}
                            </pre>
                          </div>
                        )}

                        <div className="flex gap-4 text-xs text-gray-600 mt-2">
                          {result.executionTimeMs !== null && (
                            <span>Thời gian: {result.executionTimeMs.toFixed(2)}ms</span>
                          )}
                          {result.memoryUsageMb !== null && (
                            <span>Bộ nhớ: {result.memoryUsageMb.toFixed(2)}MB</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Submission History */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Lịch sử nộp bài</h2>

              {loadingSubmissions ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              ) : submissions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>Chưa có lịch sử nộp bài</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {submissions.map((submission) => (
                    <div
                      key={submission.submission_id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-gray-700">
                          Lần {submission.attempt_number}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              handleCodeReview(submission);
                            }}
                            disabled={!!reviewLoadingId}
                            className="p-1.5 bg-indigo-50 text-indigo-600 rounded-md hover:bg-indigo-100 transition-colors flex items-center justify-center disabled:opacity-50"
                            title="Gợi ý từ AI"
                          >
                            {reviewLoadingId === submission.submission_id ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-indigo-600"></div>
                            ) : (
                              <span className="text-sm">🤖</span>
                            )}
                          </button>
                          {getStatusBadge(submission.status)}
                        </div>
                      </div>

                      <div className="text-xs text-gray-600 mb-2">
                        {formatDate(submission.submission_date)}
                      </div>

                      {submission.score !== null && submission.score !== undefined && (
                        <div className="text-sm mb-2">
                          <span className="text-gray-600">Điểm: </span>
                          <span className="font-semibold text-gray-900">
                            {submission.score}/{exercise.max_score}
                          </span>
                        </div>
                      )}

                      {submission.total_test_cases > 0 && (
                        <div className="text-sm mb-2">
                          <span className="text-gray-600">Test cases: </span>
                          <span className="font-semibold text-gray-900">
                            {submission.passed_test_cases}/{submission.total_test_cases}
                          </span>
                        </div>
                      )}

                      <div className="text-xs text-gray-500 mb-2">
                        {submission.programming_language}
                      </div>

                      {submission.error_message && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                          {submission.error_message}
                        </div>
                      )}

                      <details className="mt-2">
                        <summary className="text-xs text-primary-600 cursor-pointer hover:text-primary-700">
                          Xem code
                        </summary>
                        <pre className="mt-2 text-xs bg-gray-50 p-2 rounded border border-gray-200 overflow-x-auto max-h-32 overflow-y-auto">
                          <code>{truncateCode(submission.source_code, 200)}</code>
                        </pre>
                      </details>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* AI Review Modal */}
      {showReviewModal && currentReview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in shadow-2xl">
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col transform animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-indigo-50 to-blue-50 text-indigo-900 border-indigo-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-indigo-200">
                  🤖
                </div>
                <div>
                  <h3 className="text-xl font-bold">AI Code Review</h3>
                  <p className="text-xs text-indigo-500 uppercase tracking-wider font-semibold opacity-80">
                    {selectedSubmissionForReview?.programming_language} • {selectedSubmissionForReview && formatDate(selectedSubmissionForReview.submission_date)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowReviewModal(false)}
                className="p-2 hover:bg-white/50 rounded-full transition-colors text-indigo-400 hover:text-indigo-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto custom-scrollbar space-y-8 bg-white">
              {/* Score Card */}
              <div className="flex items-center justify-between p-6 bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl text-white shadow-xl shadow-indigo-100">
                <div>
                  <h4 className="text-indigo-100 font-medium mb-1">Điểm chất lượng mã nguồn</h4>
                  <div className="text-4xl font-black flex items-baseline gap-1">
                    {currentReview.qualityScore}
                    <span className="text-lg font-normal opacity-60">/10</span>
                  </div>
                </div>
                <div className="w-20 h-20 rounded-full border-4 border-white/20 flex items-center justify-center relative">
                  <svg className="w-full h-full -rotate-90">
                    <circle
                      cx="40" cy="40" r="34"
                      className="stroke-white/10 fill-none"
                      strokeWidth="6"
                    />
                    <circle
                      cx="40" cy="40" r="34"
                      className="stroke-white fill-none"
                      strokeWidth="6"
                      strokeDasharray={213.6}
                      strokeDashoffset={213.6 - (213.6 * Number(currentReview.qualityScore)) / 10}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-xl">✨</span>
                </div>
              </div>

              {/* Review Section */}
              <section>
                <div className="flex items-center gap-2 mb-3 text-gray-900">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-lg">Nhận xét chi tiết</h4>
                </div>
                <div className="bg-gray-50 rounded-2xl p-5 text-gray-700 leading-relaxed whitespace-pre-wrap border border-gray-100">
                  {currentReview.review}
                </div>
              </section>

              {/* Suggestions Section */}
              <section>
                <div className="flex items-center gap-2 mb-3 text-gray-900">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-500">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <h4 className="font-bold text-lg">Gợi ý cải thiện</h4>
                </div>
                <div className="bg-amber-50/30 rounded-2xl p-5 text-gray-700 leading-relaxed whitespace-pre-wrap border border-amber-100/50 italic font-medium">
                  {currentReview.suggestions}
                </div>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-100 flex justify-end bg-gray-50/50">
              <button
                onClick={() => setShowReviewModal(false)}
                className="px-8 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all active:scale-95 shadow-xl shadow-gray-200"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
