import { useState, FormEvent, useEffect } from 'react';
import api from '../../lib/api';
import { getImageUrl } from '../../env';
import { uploadImage } from '../../lib/upload';

interface LessonFormData {
  course_id: string;
  title: string;
  description: string;
  video_url: string;
  video_provider: 'youtube' | 'local';
  video_duration: number;
  thumbnail_url: string;
  order_index: number;
  is_preview: boolean;
  is_active?: boolean;
}

interface LessonFormProps {
  lessonId?: string;
  onSuccess?: () => void;
}

export default function LessonForm({ lessonId: propLessonId, onSuccess }: LessonFormProps) {
  // Get lessonId from props or from URL
  const getLessonId = (): string | undefined => {
    if (propLessonId) return propLessonId;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const match = path.match(/\/admin\/lessons\/([^/]+)$/);
      if (match && match[1] !== 'new') {
        return match[1];
      }
    }
    return undefined;
  };

  const lessonId = getLessonId();
  const [loading, setLoading] = useState(false);
  const [loadingLesson, setLoadingLesson] = useState(!!lessonId);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [formData, setFormData] = useState<LessonFormData>({
    course_id: '',
    title: '',
    description: '',
    video_url: '',
    video_provider: 'youtube',
    video_duration: 0,
    thumbnail_url: '',
    order_index: 0,
    is_preview: false,
    is_active: true,
  });

  useEffect(() => {
    fetchCourses();
    if (lessonId) {
      loadLesson();
    }
  }, [lessonId]);

  useEffect(() => {
    // Set initial preview URL if thumbnail_url exists
    if (formData.thumbnail_url) {
      setPreviewUrl(getImageUrl(formData.thumbnail_url));
    } else {
      setPreviewUrl(null);
    }
  }, [formData.thumbnail_url]);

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

  const loadLesson = async () => {
    try {
      setLoadingLesson(true);
      const response = await api.get(`/admin/lessons/${lessonId}`);
      const lesson = response.data.data || response.data;
      setFormData({
        course_id: lesson.course_id || '',
        title: lesson.title || lesson.lesson_title || '',
        description: lesson.description || '',
        video_url: lesson.video_url || '',
        video_provider: lesson.video_provider || 'youtube',
        video_duration: lesson.video_duration || 0,
        thumbnail_url: lesson.thumbnail_url || '',
        order_index: lesson.order_index || lesson.lesson_order || 0,
        is_preview: lesson.is_preview || false,
        is_active: lesson.is_active !== undefined ? lesson.is_active : true,
      });
      // Set preview URL when loading lesson
      if (lesson.thumbnail_url) {
        setPreviewUrl(getImageUrl(lesson.thumbnail_url));
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải thông tin bài học');
      console.error('Load lesson error:', err);
    } finally {
      setLoadingLesson(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('[LESSON_FORM] File input change detected');
    const file = e.target.files?.[0];
    if (!file) {
      console.log('[LESSON_FORM] No file selected');
      setPreviewUrl(null);
      setFormData(prev => ({ ...prev, thumbnail_url: '' }));
      return;
    }

    console.log('[LESSON_FORM] File selected:', { name: file.name, size: file.size, type: file.type });

    // Validate file type
    if (!file.type.startsWith('image/')) {
      const errorMsg = 'Vui lòng chọn file ảnh (jpeg, jpg, png, gif, webp)';
      setError(errorMsg);
      console.error('[LESSON_FORM] File type validation failed:', file.type);
      setPreviewUrl(null);
      setFormData(prev => ({ ...prev, thumbnail_url: '' }));
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      const errorMsg = 'File ảnh không được vượt quá 10MB';
      setError(errorMsg);
      console.error('[LESSON_FORM] File size validation failed:', file.size);
      setPreviewUrl(null);
      setFormData(prev => ({ ...prev, thumbnail_url: '' }));
      return;
    }

    // Preview ngay bằng FileReader
    const reader = new FileReader();
    reader.onloadstart = () => console.log('[LESSON_FORM] FileReader: Load start');
    reader.onprogress = (event) => console.log('[LESSON_FORM] FileReader: Progress', event.loaded, event.total);
    reader.onloadend = () => {
      console.log('[LESSON_FORM] FileReader: Load end, setting previewUrl from DataURL');
      setPreviewUrl(reader.result as string);
    };
    reader.onerror = (error) => {
      console.error('[LESSON_FORM] FileReader: Error', error);
      setError('Không thể đọc file ảnh để preview.');
      setPreviewUrl(null);
    };
    reader.readAsDataURL(file);

    // Upload file trong background
    try {
      setUploading(true);
      setError('');

      console.log('[LESSON_FORM] Starting upload via uploadImage service');
      const result = await uploadImage(file, 'lessons');

      console.log('[LESSON_FORM] Upload successful, result:', result);

      setFormData(prev => ({
        ...prev,
        thumbnail_url: result.path,
      }));

      const serverImageUrl = getImageUrl(result.path);
      console.log('[LESSON_FORM] Setting previewUrl from server URL:', serverImageUrl);
      setPreviewUrl(serverImageUrl); // Update preview with server URL
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Upload ảnh thất bại';
      setError(errorMsg);
      console.error('[LESSON_FORM] Upload error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        fullError: err,
      });
      // Keep FileReader preview if upload fails, or clear if it was also bad
      if (!previewUrl || previewUrl.startsWith('data:')) {
        // If current preview is from FileReader or empty, keep it.
        // If it was a broken server URL, it will be handled by onError on img tag.
      } else {
        setPreviewUrl(null); // Clear if it was a previously valid server URL
      }
    } finally {
      setUploading(false);
      console.log('[LESSON_FORM] Upload process finished, uploading state set to false');
    }
  };

  const handleRemoveImage = () => {
    console.log('[LESSON_FORM] Removing image');
    setFormData(prev => ({ ...prev, thumbnail_url: '' }));
    setPreviewUrl(null);
    const fileInput = document.getElementById('thumbnail_upload') as HTMLInputElement;
    if (fileInput) fileInput.value = ''; // Reset file input
    setError(''); // Clear any upload errors
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        video_duration: parseInt(formData.video_duration.toString()) || 0,
        order_index: parseInt(formData.order_index.toString()) || 0,
      };

      if (lessonId) {
        await api.put(`/admin/lessons/${lessonId}`, submitData);
      } else {
        await api.post('/admin/lessons', submitData);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin/lessons';
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        lessonId ? 'Cập nhật bài học thất bại' : 'Tạo bài học thất bại';
      setError(errorMessage);
      console.error('Submit error:', err);
    } finally {
      setLoading(false);
    }
  };

  const [fetchingDuration, setFetchingDuration] = useState(false);

  // Function to fetch YouTube video duration
  const fetchYouTubeVideoDuration = async (videoUrl: string) => {
    if (!videoUrl || formData.video_provider !== 'youtube') {
      return;
    }

    // Check if it's a YouTube URL
    const youtubePattern = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)/;
    if (!youtubePattern.test(videoUrl) && !/^[a-zA-Z0-9_-]{11}$/.test(videoUrl)) {
      return;
    }

    try {
      setFetchingDuration(true);
      console.log('[LESSON_FORM] Fetching YouTube video duration for URL:', videoUrl);

      const response = await api.get('/youtube/video-info', {
        params: { url: videoUrl },
      });

      if (response.data.success && response.data.data?.duration) {
        const duration = response.data.data.duration;
        console.log('[LESSON_FORM] YouTube video duration fetched:', duration, 'seconds');

        // Update video_duration in formData
        setFormData((prev) => ({
          ...prev,
          video_duration: duration,
          // Auto-update thumbnail if available from YouTube
          thumbnail_url: response.data.data.thumbnail || prev.thumbnail_url,
        }));

        // Optionally update video_url to just the video ID if it was a full URL
        if (response.data.data.videoId && videoUrl.includes('watch?v=')) {
          setFormData((prev) => ({
            ...prev,
            video_url: response.data.data.videoId,
          }));
        }
      }
    } catch (err: any) {
      // Don't show error to user, just log it (API key might not be configured)
      console.warn('[LESSON_FORM] Failed to fetch YouTube video duration:', err.response?.data?.error?.message || err.message);
    } finally {
      setFetchingDuration(false);
    }
  };

  // Auto-fetch YouTube video duration when video_url changes
  useEffect(() => {
    if (!formData.video_url || formData.video_provider !== 'youtube') {
      return;
    }

    const timeoutId = setTimeout(() => {
      fetchYouTubeVideoDuration(formData.video_url);
    }, 1500); // Wait 1.5 seconds after user stops typing

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.video_url, formData.video_provider]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'video_duration' || name === 'order_index'
        ? (value === '' ? 0 : parseInt(value, 10))
        : name === 'is_preview' || name === 'is_active'
          ? (e.target as HTMLInputElement).checked
          : value,
    }));
  };

  const formatDurationToSeconds = (hours: number, minutes: number, seconds: number) => {
    return hours * 3600 + minutes * 60 + seconds;
  };

  const parseDurationFromSeconds = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { hours, minutes, seconds };
  };

  const [durationHours, setDurationHours] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(0);

  useEffect(() => {
    if (formData.video_duration > 0) {
      const { hours, minutes, seconds } = parseDurationFromSeconds(formData.video_duration);
      setDurationHours(hours);
      setDurationMinutes(minutes);
      setDurationSeconds(seconds);
    }
  }, [formData.video_duration]);

  useEffect(() => {
    const totalSeconds = formatDurationToSeconds(durationHours, durationMinutes, durationSeconds);
    if (totalSeconds !== formData.video_duration) {
      setFormData((prev) => ({ ...prev, video_duration: totalSeconds }));
    }
  }, [durationHours, durationMinutes, durationSeconds]);

  if (loadingLesson || loadingCourses) {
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
          {lessonId ? 'Chỉnh Sửa Bài Học' : 'Tạo Bài Học Mới'}
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Course Selection */}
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
              disabled={!!lessonId}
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

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Tên Bài Học <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Ví dụ: Giới thiệu về Python"
            />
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
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Mô tả về bài học..."
            />
          </div>

          {/* Video URL & Provider */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <div className="md:col-span-2">
              <label htmlFor="video_url" className="block text-sm font-medium text-gray-700 mb-2">
                Video URL (YouTube Video ID hoặc URL đầy đủ) <span className="text-red-500">*</span>
                {fetchingDuration && (
                  <span className="ml-2 text-sm text-blue-600">
                    <svg className="inline-block animate-spin h-4 w-4 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Đang lấy thời lượng video...
                  </span>
                )}
              </label>
              <input
                type="text"
                id="video_url"
                name="video_url"
                value={formData.video_url}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ hoặc dQw4w9WgXcQ"
              />
              {formData.video_provider === 'youtube' && (
                <p className="mt-1 text-xs text-gray-500">
                  Dán URL YouTube hoặc Video ID, hệ thống sẽ tự động lấy thời lượng video
                </p>
              )}
            </div>
            <div>
              <label htmlFor="video_provider" className="block text-sm font-medium text-gray-700 mb-2">
                Video Provider <span className="text-red-500">*</span>
              </label>
              <select
                id="video_provider"
                name="video_provider"
                value={formData.video_provider}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              >
                <option value="youtube">YouTube</option>
                <option value="local">Local</option>
              </select>
            </div>
          </div>

          {/* Video Duration */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Thời Lượng Video (giây) <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label htmlFor="duration_hours" className="block text-xs text-gray-600 mb-1">Giờ</label>
                <input
                  type="number"
                  id="duration_hours"
                  min="0"
                  value={durationHours}
                  onChange={(e) => setDurationHours(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label htmlFor="duration_minutes" className="block text-xs text-gray-600 mb-1">Phút</label>
                <input
                  type="number"
                  id="duration_minutes"
                  min="0"
                  max="59"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label htmlFor="duration_seconds" className="block text-xs text-gray-600 mb-1">Giây</label>
                <input
                  type="number"
                  id="duration_seconds"
                  min="0"
                  max="59"
                  value={durationSeconds}
                  onChange={(e) => setDurationSeconds(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                />
              </div>
            </div>
            <p className="mt-2 text-sm text-gray-500">
              Tổng: {formatDurationToSeconds(durationHours, durationMinutes, durationSeconds)} giây
            </p>
          </div>

          {/* Order Index & Thumbnail */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="order_index" className="block text-sm font-medium text-gray-700 mb-2">
                Thứ Tự Trong Khóa Học <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                id="order_index"
                name="order_index"
                value={formData.order_index}
                onChange={handleChange}
                required
                min="0"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="0"
              />
            </div>

            <div>
              <label htmlFor="thumbnail_upload" className="block text-sm font-medium text-gray-700 mb-2">
                Hình Ảnh Thumbnail
              </label>
              <input
                type="file"
                id="thumbnail_upload"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploading}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {uploading && (
                <div className="mt-2 flex items-center text-blue-600">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-sm">Đang upload...</span>
                </div>
              )}
              {previewUrl && (
                <div className="mt-3">
                  <p className="text-sm text-gray-600 mb-2">Preview:</p>
                  <div className="relative inline-block">
                    <img
                      src={previewUrl}
                      alt="Thumbnail preview"
                      className="rounded-lg border border-gray-200 max-w-xs max-h-48 object-contain bg-gray-50"
                      onLoad={() => console.log('[LESSON_FORM] Image loaded successfully:', previewUrl)}
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        console.error('[LESSON_FORM] Image failed to load:', previewUrl, img.src);
                        img.src = ''; // Clear broken image
                        img.alt = 'Không thể tải ảnh';
                        img.className = 'rounded-lg border border-red-200 max-w-xs max-h-48 object-contain bg-red-50 flex items-center justify-center text-red-500 text-xs p-4';
                        img.textContent = 'Không thể tải ảnh';
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                      title="Xóa ảnh"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Checkboxes */}
          <div className="space-y-3">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_preview"
                name="is_preview"
                checked={formData.is_preview}
                onChange={handleChange}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="is_preview" className="ml-2 block text-sm text-gray-700">
                Cho phép xem trước (miễn phí)
              </label>
            </div>

            {lessonId && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                  Bài học đang hoạt động
                </label>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => window.location.href = '/admin/lessons'}
              className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? 'Đang xử lý...' : lessonId ? 'Cập Nhật' : 'Tạo Bài Học'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

