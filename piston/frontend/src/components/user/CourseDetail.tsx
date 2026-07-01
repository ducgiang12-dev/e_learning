import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { getImageUrl } from '../../env';
import type { Course } from '../../types';

interface Enrollment {
  enrollment_id: string;
  user_id: string;
  course_id: string;
  enrollment_date: string;
  status: string;
  progress: number;
}

interface CourseWithEnrollment extends Course {
  isEnrolled?: boolean;
  enrollment?: Enrollment | null;
}

interface Lesson {
  lesson_id: string;
  course_id: string;
  title: string;
  description?: string;
  video_url: string;
  video_provider: string;
  video_duration: number;
  thumbnail_url?: string;
  order_index: number;
  is_preview: boolean;
  is_active: boolean;
}

export default function CourseDetail() {
  const getCourseId = (): string | null => {
    if (typeof window === 'undefined') return null;
    const path = window.location.pathname;
    const match = path.match(/\/courses\/([^/]+)/);
    return match ? match[1] : null;
  };

  const [courseId, setCourseId] = useState<string | null>(getCourseId());

  const [course, setCourse] = useState<CourseWithEnrollment | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonsProgress, setLessonsProgress] = useState<Record<string, { is_completed: boolean; watch_progress: number }>>({});
  const [loading, setLoading] = useState(true);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [error, setError] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    const id = getCourseId();
    if (id) {
      setCourseId(id);
    }
  }, []);

  useEffect(() => {
    if (courseId) {
      fetchCourse();
      fetchLessons();
    }
  }, [courseId]);

  const fetchCourse = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ success: boolean; data: CourseWithEnrollment }>(`/courses/${courseId}`);
      setCourse(response.data.data || response.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải thông tin khóa học');
    } finally {
      setLoading(false);
    }
  };

  const fetchLessons = async () => {
    try {
      setLoadingLessons(true);
      const response = await api.get<{ success: boolean; data: Lesson[] }>(`/courses/${courseId}/lessons`);
      setLessons(response.data.data || response.data);
    } catch (err: any) {
      console.error('Failed to fetch lessons:', err);
    } finally {
      setLoadingLessons(false);
    }
  };

  const fetchLessonsProgress = async () => {
    console.log('[CourseDetail] fetchLessonsProgress called for courseId:', courseId);
    try {
      const response = await api.get(`/courses/${courseId}/lessons/progress`);
      console.log('[CourseDetail] API Response:', response.data);
      console.log('[CourseDetail] Progress data:', response.data.data);
      setLessonsProgress(response.data.data || {});
    } catch (err: any) {
      console.error('[CourseDetail] Error fetching lessons progress:', err.response?.status, err.response?.data || err.message);
    }
  };

  // Fetch progress when course is loaded and user is enrolled
  useEffect(() => {
    console.log('[CourseDetail] useEffect - courseId:', courseId, 'isEnrolled:', course?.isEnrolled);
    if (courseId && course?.isEnrolled) {
      fetchLessonsProgress();
    }
  }, [courseId, course?.isEnrolled]);

  const handleEnroll = async () => {
    try {
      setEnrolling(true);
      setError('');
      await api.post(`/courses/${courseId}/enroll`);
      // Refresh course data to get enrollment status
      await fetchCourse();
      alert('Đăng ký khóa học thành công!');
    } catch (err: any) {
      if (err.response?.status === 401) {
        if (confirm('Bạn cần đăng nhập để đăng ký khóa học. Đi đến trang đăng nhập?')) {
          window.location.href = '/login';
        }
        return;
      }
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể đăng ký khóa học');
    } finally {
      setEnrolling(false);
    }
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'basic':
        return 'bg-green-100 text-green-800';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800';
      case 'advanced':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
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

  if (error && !course) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-12 text-gray-500">
        Không tìm thấy khóa học
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Course Header */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-6">
        {course.thumbnail_url && (
          <div className="h-64 bg-gradient-primary overflow-hidden">
            <img
              src={getImageUrl(course.thumbnail_url)}
              alt={course.course_name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getDifficultyColor(course.difficulty_level)}`}>
                  {getDifficultyLabel(course.difficulty_level)}
                </span>
                <span className="text-sm text-gray-500">{course.programming_language}</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">{course.course_name}</h1>
            </div>
            {!course.isEnrolled && (
              <button
                onClick={handleEnroll}
                disabled={enrolling}
                className="mt-4 md:mt-0 px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                {enrolling ? 'Đang đăng ký...' : 'Đăng Ký Khóa Học'}
              </button>
            )}
            {course.isEnrolled && (
              <div className="mt-4 md:mt-0 px-6 py-3 bg-green-100 text-green-800 rounded-lg font-semibold">
                ✓ Đã Đăng Ký
              </div>
            )}
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {course.description && (
            <p className="text-gray-600 text-lg mb-4">{course.description}</p>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-200">
            <div>
              <div className="text-sm text-gray-500">Số Bài Học</div>
              <div className="text-xl font-bold text-gray-900">{lessons.length}</div>
            </div>
            {course.duration && (
              <div>
                <div className="text-sm text-gray-500">Thời Lượng</div>
                <div className="text-xl font-bold text-gray-900">{course.duration} giờ</div>
              </div>
            )}
            {course.max_students && (
              <div>
                <div className="text-sm text-gray-500">Học Viên Tối Đa</div>
                <div className="text-xl font-bold text-gray-900">{course.max_students}</div>
              </div>
            )}
            {course.enrollment && (
              <div>
                <div className="text-sm text-gray-500">Tiến Độ</div>
                <div className="text-xl font-bold text-gray-900">{Math.round(course.enrollment.progress || 0)}%</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Course Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Lessons List */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Nội Dung Khóa Học</h2>

            {loadingLessons ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : lessons.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Chưa có bài học nào trong khóa học này
              </div>
            ) : (
              <div className="space-y-3">
                {lessons
                  .sort((a, b) => a.order_index - b.order_index)
                  .map((lesson, index) => (
                    <LessonItem
                      key={lesson.lesson_id}
                      lesson={lesson}
                      index={index + 1}
                      isEnrolled={course.isEnrolled || false}
                      courseId={courseId || ''}
                      isCompleted={lessonsProgress[lesson.lesson_id]?.is_completed || false}
                    />
                  ))}
              </div>
            )}
          </div>

          {/* Learning Outcomes */}
          {course.learning_outcomes && (
            <div className="bg-white rounded-xl shadow-lg p-6 mt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Bạn Sẽ Học Được</h2>
              <div className="prose max-w-none">
                <p className="text-gray-600 whitespace-pre-line">{course.learning_outcomes}</p>
              </div>
            </div>
          )}

          {/* Prerequisites */}
          {course.prerequisites && (
            <div className="bg-white rounded-xl shadow-lg p-6 mt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Yêu Cầu Tiên Quyết</h2>
              <div className="prose max-w-none">
                <p className="text-gray-600 whitespace-pre-line">{course.prerequisites}</p>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-lg p-6 sticky top-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Thông Tin Khóa Học</h3>
            <div className="space-y-4">
              <div>
                <div className="text-sm text-gray-500 mb-1">Ngôn Ngữ</div>
                <div className="font-semibold text-gray-900">{course.programming_language}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500 mb-1">Độ Khó</div>
                <div className="font-semibold text-gray-900">{getDifficultyLabel(course.difficulty_level)}</div>
              </div>
              {course.duration && (
                <div>
                  <div className="text-sm text-gray-500 mb-1">Thời Lượng</div>
                  <div className="font-semibold text-gray-900">{course.duration} giờ</div>
                </div>
              )}
              <div>
                <div className="text-sm text-gray-500 mb-1">Số Bài Học</div>
                <div className="font-semibold text-gray-900">{lessons.length} bài học</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LessonItemProps {
  lesson: Lesson;
  index: number;
  isEnrolled: boolean;
  courseId: string;
  isCompleted: boolean;
}

function LessonItem({ lesson, index, isEnrolled, courseId, isCompleted }: LessonItemProps) {
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
  };

  const canWatch = isEnrolled || lesson.is_preview;

  const handleClick = (e: React.MouseEvent) => {
    if (!canWatch) {
      e.preventDefault();
      if (!isEnrolled) {
        if (confirm('Bạn cần đăng ký khóa học để xem bài học này. Đăng ký ngay?')) {
          // Scroll to top or trigger enroll logic if possible. 
          // Since we can't easily trigger the parent's handleEnroll, just scroll to top
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    }
  };

  return (
    <div
      className={`border rounded-lg p-4 transition-colors ${canWatch ? 'hover:bg-gray-50' : 'bg-gray-50 opacity-75'}`}
    >
      <div className="flex items-start gap-4">
        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold ${canWatch ? 'bg-primary-100 text-primary-600' : 'bg-gray-200 text-gray-500'}`}>
          {index}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-gray-900">{lesson.title}</h3>
            {lesson.is_preview && (
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded">Xem Trước</span>
            )}
            {isCompleted && (
              <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded flex items-center gap-1">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Hoàn thành
              </span>
            )}
            {!canWatch && (
              <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-xs rounded flex items-center gap-1">
                🔒 Khóa
              </span>
            )}
          </div>
          {lesson.description && (
            <p className="text-sm text-gray-600 mb-2 line-clamp-2">{lesson.description}</p>
          )}
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>{formatDuration(lesson.video_duration)}</span>
            {!canWatch && <span className="text-red-500 text-xs">Đăng ký để mở khóa</span>}
          </div>
        </div>

        {canWatch ? (
          <a
            href={`/courses/${courseId}/lessons/${lesson.lesson_id}`}
            className="flex-shrink-0 text-primary-600 hover:text-primary-700 font-semibold px-3 py-1 border border-primary-200 rounded hover:bg-primary-50"
          >
            Học Ngay
          </a>
        ) : (
          <button
            onClick={handleClick}
            className="flex-shrink-0 text-gray-400 font-semibold px-3 py-1 border border-gray-200 rounded cursor-not-allowed"
          >
            🔒
          </button>
        )}
      </div>
    </div>
  );
}
