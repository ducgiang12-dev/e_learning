import { useState, FormEvent, useEffect } from 'react';
import api from '../../lib/api';
import { getImageUrl } from '../../env';
import { uploadImage } from '../../lib/upload';

interface CourseFormData {
  course_name: string;
  description: string;
  programming_language: string;
  difficulty_level: 'basic' | 'intermediate' | 'advanced';
  duration?: number;
  max_students?: number;
  prerequisites?: string;
  learning_outcomes?: string;
  thumbnail_url?: string;
  is_active?: boolean;
}

interface CourseFormProps {
  courseId?: string;
  onSuccess?: () => void;
}

export default function CourseForm({ courseId: propCourseId, onSuccess }: CourseFormProps) {
  // Get courseId from props or from URL
  const getCourseId = (): string | undefined => {
    if (propCourseId) return propCourseId;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const match = path.match(/\/admin\/courses\/([^/]+)$/);
      if (match && match[1] !== 'new') {
        return match[1];
      }
    }
    return undefined;
  };

  const courseId = getCourseId();
  const [loading, setLoading] = useState(false);
  const [loadingCourse, setLoadingCourse] = useState(!!courseId);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [formData, setFormData] = useState<CourseFormData>({
    course_name: '',
    description: '',
    programming_language: '',
    difficulty_level: 'basic',
    duration: undefined,
    max_students: undefined,
    prerequisites: '',
    learning_outcomes: '',
    thumbnail_url: '',
    is_active: true,
  });

  useEffect(() => {
    if (courseId) {
      loadCourse();
    }
  }, [courseId]);

  const loadCourse = async () => {
    try {
      setLoadingCourse(true);
      const response = await api.get(`/admin/courses/${courseId}`);
      const course = response.data.data || response.data;
      setFormData({
        course_name: course.course_name || '',
        description: course.description || '',
        programming_language: course.programming_language || '',
        difficulty_level: course.difficulty_level || 'basic',
        duration: course.duration || undefined,
        max_students: course.max_students || undefined,
        prerequisites: course.prerequisites || '',
        learning_outcomes: course.learning_outcomes || '',
        thumbnail_url: course.thumbnail_url || '',
        is_active: course.is_active !== undefined ? course.is_active : true,
      });
      // Set preview URL when loading course
      if (course.thumbnail_url) {
        setPreviewUrl(getImageUrl(course.thumbnail_url));
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải thông tin khóa học');
      console.error('Load course error:', err);
    } finally {
      setLoadingCourse(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('[COURSE_FORM] File input changed', {
      filesCount: e.target.files?.length || 0,
      files: Array.from(e.target.files || []).map(f => ({ name: f.name, size: f.size, type: f.type })),
      timestamp: new Date().toISOString(),
    });

    const file = e.target.files?.[0];
    if (!file) {
      console.log('[COURSE_FORM] No file selected');
      return;
    }

    console.log('[COURSE_FORM] File selected', {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: new Date(file.lastModified).toISOString(),
    });

    // Validate file type
    const isValidImageType = file.type.startsWith('image/');
    console.log('[COURSE_FORM] File type validation', {
      fileType: file.type,
      isValidImageType,
    });

    if (!isValidImageType) {
      const errorMsg = 'Vui lòng chọn file ảnh (jpeg, jpg, png, gif, webp)';
      console.error('[COURSE_FORM] Invalid file type', { fileType: file.type });
      setError(errorMsg);
      return;
    }

    // Validate file size (10MB)
    const maxSize = 10 * 1024 * 1024;
    const isValidSize = file.size <= maxSize;
    console.log('[COURSE_FORM] File size validation', {
      fileSize: file.size,
      maxSize,
      isValidSize,
      sizeInMB: (file.size / (1024 * 1024)).toFixed(2),
    });

    if (!isValidSize) {
      const errorMsg = 'File ảnh không được vượt quá 10MB';
      console.error('[COURSE_FORM] File too large', { fileSize: file.size, maxSize });
      setError(errorMsg);
      return;
    }

    // Preview ngay bằng FileReader
    console.log('[COURSE_FORM] Starting FileReader for preview');
    const reader = new FileReader();
    
    reader.onloadstart = () => {
      console.log('[COURSE_FORM] FileReader: load started');
    };

    reader.onprogress = (e) => {
      if (e.lengthComputable) {
        const percentLoaded = Math.round((e.loaded / e.total) * 100);
        console.log('[COURSE_FORM] FileReader: progress', { percentLoaded, loaded: e.loaded, total: e.total });
      }
    };

    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      console.log('[COURSE_FORM] FileReader: load ended', {
        resultLength: dataUrl?.length || 0,
        resultType: typeof reader.result,
        dataUrlPrefix: dataUrl?.substring(0, 50) || 'null',
      });
      setPreviewUrl(dataUrl);
      console.log('[COURSE_FORM] Preview URL set (FileReader data URL)', {
        previewUrlLength: dataUrl?.length || 0,
      });
    };

    reader.onerror = (error) => {
      console.error('[COURSE_FORM] FileReader error', {
        error,
        errorType: error.type,
        errorTarget: error.target,
      });
      setError('Không thể đọc file ảnh');
    };

    reader.readAsDataURL(file);
    console.log('[COURSE_FORM] FileReader.readAsDataURL called');

    // Upload file trong background
    try {
      console.log('[COURSE_FORM] Setting uploading state to true');
      setUploading(true);
      setError('');
      
      console.log('[COURSE_FORM] Starting upload process...');
      
      // Upload file
      const result = await uploadImage(file, 'courses');
      
      console.log('[COURSE_FORM] Upload completed successfully', {
        result,
        path: result.path,
        filename: result.filename,
      });
      
      // Update form data with relative path
      setFormData(prev => {
        const newData = {
          ...prev,
          thumbnail_url: result.path,
        };
        console.log('[COURSE_FORM] Form data updated', {
          oldThumbnailUrl: prev.thumbnail_url,
          newThumbnailUrl: result.path,
        });
        return newData;
      });

      // Update preview với URL từ server
      const serverImageUrl = getImageUrl(result.path);
      console.log('[COURSE_FORM] Generated server image URL', {
        relativePath: result.path,
        serverImageUrl,
        willUpdatePreview: true,
      });
      setPreviewUrl(serverImageUrl);
      console.log('[COURSE_FORM] Preview URL updated to server URL', { serverImageUrl });
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Upload ảnh thất bại';
      console.error('[COURSE_FORM] Upload failed, keeping FileReader preview', {
        errorMessage: errorMsg,
        errorDetails: {
          message: err.message,
          response: err.response?.data,
          status: err.response?.status,
          fullError: err,
        },
      });
      setError(errorMsg);
      // Giữ preview từ FileReader nếu upload fail
      console.log('[COURSE_FORM] Keeping FileReader preview due to upload failure');
    } finally {
      console.log('[COURSE_FORM] Setting uploading state to false');
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        duration: formData.duration || undefined,
        max_students: formData.max_students || undefined,
      };

      if (courseId) {
        await api.put(`/admin/courses/${courseId}`, submitData);
      } else {
        await api.post('/admin/courses', submitData);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin/courses';
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message || 
                          err.response?.data?.message || 
                          err.message || 
                          courseId ? 'Cập nhật khóa học thất bại' : 'Tạo khóa học thất bại';
      setError(errorMessage);
      console.error('Submit error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'duration' || name === 'max_students' 
        ? (value === '' ? undefined : parseInt(value, 10))
        : name === 'is_active'
        ? (e.target as HTMLInputElement).checked
        : value,
    }));
  };

  if (loadingCourse) {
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
          {courseId ? 'Chỉnh Sửa Khóa Học' : 'Tạo Khóa Học Mới'}
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Course Name */}
          <div>
            <label htmlFor="course_name" className="block text-sm font-medium text-gray-700 mb-2">
              Tên Khóa Học <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="course_name"
              name="course_name"
              value={formData.course_name}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Ví dụ: Lập trình Python cơ bản"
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
              placeholder="Mô tả về khóa học..."
            />
          </div>

          {/* Programming Language & Difficulty Level */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="programming_language" className="block text-sm font-medium text-gray-700 mb-2">
                Ngôn Ngữ Lập Trình <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="programming_language"
                name="programming_language"
                value={formData.programming_language}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="Ví dụ: Python, JavaScript, Java..."
              />
            </div>

            <div>
              <label htmlFor="difficulty_level" className="block text-sm font-medium text-gray-700 mb-2">
                Độ Khó <span className="text-red-500">*</span>
              </label>
              <select
                id="difficulty_level"
                name="difficulty_level"
                value={formData.difficulty_level}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              >
                <option value="basic">Cơ Bản</option>
                <option value="intermediate">Trung Bình</option>
                <option value="advanced">Nâng Cao</option>
              </select>
            </div>
          </div>

          {/* Duration & Max Students */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-2">
                Thời Lượng (giờ)
              </label>
              <input
                type="number"
                id="duration"
                name="duration"
                value={formData.duration || ''}
                onChange={handleChange}
                min="1"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="Ví dụ: 40"
              />
            </div>

            <div>
              <label htmlFor="max_students" className="block text-sm font-medium text-gray-700 mb-2">
                Số Học Viên Tối Đa
              </label>
              <input
                type="number"
                id="max_students"
                name="max_students"
                value={formData.max_students || ''}
                onChange={handleChange}
                min="1"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="Ví dụ: 100"
              />
            </div>
          </div>

          {/* Prerequisites */}
          <div>
            <label htmlFor="prerequisites" className="block text-sm font-medium text-gray-700 mb-2">
              Điều Kiện Tiên Quyết
            </label>
            <textarea
              id="prerequisites"
              name="prerequisites"
              value={formData.prerequisites}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Các yêu cầu trước khi học khóa học này..."
            />
          </div>

          {/* Learning Outcomes */}
          <div>
            <label htmlFor="learning_outcomes" className="block text-sm font-medium text-gray-700 mb-2">
              Kết Quả Học Tập
            </label>
            <textarea
              id="learning_outcomes"
              name="learning_outcomes"
              value={formData.learning_outcomes}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Những gì học viên sẽ đạt được sau khóa học..."
            />
          </div>

          {/* Thumbnail Upload */}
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
                    onError={(e) => {
                      const img = e.target as HTMLImageElement;
                      // Nếu là data URL (FileReader) thì không hiển thị lỗi
                      if (previewUrl && previewUrl.startsWith('data:')) {
                        console.log('Preview from FileReader, should not fail');
                        return;
                      }
                      console.error('Failed to load image from:', previewUrl);
                      img.src = ''; // Clear broken image
                      img.alt = 'Không thể tải ảnh';
                      img.className = 'rounded-lg border border-red-200 max-w-xs max-h-48 object-contain bg-red-50 flex items-center justify-center text-red-500 text-xs p-4';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({ ...prev, thumbnail_url: '' }));
                      setPreviewUrl(null);
                    }}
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

          {/* Is Active - only show when editing */}
          {courseId && (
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
                Khóa học đang hoạt động
              </label>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => window.location.href = '/admin/courses'}
              className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? 'Đang xử lý...' : courseId ? 'Cập Nhật' : 'Tạo Khóa Học'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

