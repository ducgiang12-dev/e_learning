import { useState, FormEvent, useEffect } from 'react';
import api from '../../lib/api';
import { getImageUrl } from '../../env';
import { uploadImage } from '../../lib/upload';

interface UserFormData {
  username: string;
  email: string;
  password: string;
  full_name: string;
  role: 'admin' | 'user';
  phone_number: string;
  programming_level: 'beginner' | 'intermediate' | 'advanced';
  date_of_birth: string;
  favorite_language: string;
  avatar_url: string;
  bio: string;
  is_active: boolean;
}

interface UserFormProps {
  userId?: string;
  onSuccess?: () => void;
}

export default function UserForm({ userId: propUserId, onSuccess }: UserFormProps) {
  // Get userId from props or from URL
  const getUserId = (): string | undefined => {
    if (propUserId) return propUserId;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const match = path.match(/\/admin\/users\/([^/]+)$/);
      if (match && match[1] !== 'new') {
        return match[1];
      }
    }
    return undefined;
  };

  const userId = getUserId();
  const [loading, setLoading] = useState(false);
  const [loadingUser, setLoadingUser] = useState(!!userId);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    username: '',
    email: '',
    password: '',
    full_name: '',
    role: 'user',
    phone_number: '',
    programming_level: 'beginner',
    date_of_birth: '',
    favorite_language: '',
    avatar_url: '',
    bio: '',
    is_active: true,
  });

  useEffect(() => {
    if (userId) {
      loadUser();
    }
  }, [userId]);

  const loadUser = async () => {
    try {
      setLoadingUser(true);
      const response = await api.get(`/admin/users/${userId}`);
      const user = response.data.data || response.data;
      setFormData({
        username: user.username || '',
        email: user.email || '',
        password: '', // Don't load password
        full_name: user.full_name || '',
        role: user.role || 'user',
        phone_number: user.phone_number || '',
        programming_level: user.programming_level || 'beginner',
        date_of_birth: user.date_of_birth ? new Date(user.date_of_birth).toISOString().split('T')[0] : '',
        favorite_language: user.favorite_language || '',
        avatar_url: user.avatar_url || '',
        bio: user.bio || '',
        is_active: user.is_active !== undefined ? user.is_active : true,
      });
      // Set preview URL when loading user
      if (user.avatar_url) {
        setPreviewUrl(getImageUrl(user.avatar_url));
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải thông tin người dùng');
      console.error('Load user error:', err);
    } finally {
      setLoadingUser(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file ảnh (jpeg, jpg, png, gif, webp)');
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File ảnh không được vượt quá 10MB');
      return;
    }

    // Preview ngay bằng FileReader
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload file trong background
    try {
      setUploading(true);
      setError('');
      
      // Upload file
      const result = await uploadImage(file, 'avatars');
      
      // Update form data with relative path
      setFormData(prev => ({
        ...prev,
        avatar_url: result.path,
      }));

      // Update preview với URL từ server
      setPreviewUrl(getImageUrl(result.path));
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || 'Upload ảnh thất bại';
      setError(errorMsg);
      console.error('Upload error:', err);
      // Giữ preview từ FileReader nếu upload fail
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData: any = {
        ...formData,
        password: formData.password || undefined, // Only send password if provided
      };

      // Clean up empty strings
      Object.keys(submitData).forEach((key) => {
        if (submitData[key] === '') {
          submitData[key] = undefined;
        }
      });

      // Remove password if empty (for update)
      if (userId && !submitData.password) {
        delete submitData.password;
      }

      if (userId) {
        await api.put(`/admin/users/${userId}`, submitData);
      } else {
        // Password is required for new user
        if (!submitData.password) {
          setError('Mật khẩu là bắt buộc');
          setLoading(false);
          return;
        }
        await api.post('/admin/users', submitData);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin/users';
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message || 
                          err.response?.data?.message || 
                          err.message || 
                          userId ? 'Cập nhật người dùng thất bại' : 'Tạo người dùng thất bại';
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
      [name]: name === 'is_active' || name === 'role'
        ? (e.target as HTMLInputElement).checked || value
        : value,
    }));
  };

  if (loadingUser) {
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
          {userId ? 'Chỉnh Sửa Người Dùng' : 'Tạo Người Dùng Mới'}
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username & Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                Tên Đăng Nhập <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="username"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="user@example.com"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Mật Khẩu {!userId && <span className="text-red-500">*</span>}
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required={!userId}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder={userId ? "Để trống nếu không đổi mật khẩu" : "Mật khẩu"}
            />
            {userId && (
              <p className="mt-1 text-sm text-gray-500">Để trống nếu không muốn thay đổi mật khẩu</p>
            )}
          </div>

          {/* Full Name & Role */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-2">
                Họ và Tên
              </label>
              <input
                type="text"
                id="full_name"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="Nguyễn Văn A"
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
                Vai Trò <span className="text-red-500">*</span>
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          {/* Phone & Programming Level */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="phone_number" className="block text-sm font-medium text-gray-700 mb-2">
                Số Điện Thoại
              </label>
              <input
                type="tel"
                id="phone_number"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="0123456789"
              />
            </div>

            <div>
              <label htmlFor="programming_level" className="block text-sm font-medium text-gray-700 mb-2">
                Trình Độ Lập Trình
              </label>
              <select
                id="programming_level"
                name="programming_level"
                value={formData.programming_level}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              >
                <option value="beginner">Cơ Bản</option>
                <option value="intermediate">Trung Bình</option>
                <option value="advanced">Nâng Cao</option>
              </select>
            </div>
          </div>

          {/* Date of Birth & Favorite Language */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700 mb-2">
                Ngày Sinh
              </label>
              <input
                type="date"
                id="date_of_birth"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label htmlFor="favorite_language" className="block text-sm font-medium text-gray-700 mb-2">
                Ngôn Ngữ Yêu Thích
              </label>
              <input
                type="text"
                id="favorite_language"
                name="favorite_language"
                value={formData.favorite_language}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="Python, JavaScript, Java..."
              />
            </div>
          </div>

          {/* Avatar Upload */}
          <div>
            <label htmlFor="avatar_upload" className="block text-sm font-medium text-gray-700 mb-2">
              Avatar
            </label>
            <input
              type="file"
              id="avatar_upload"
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
                    alt="Avatar preview"
                    className="rounded-full border border-gray-200 w-24 h-24 object-cover bg-gray-50"
                    onError={(e) => {
                      const img = e.target as HTMLImageElement;
                      img.src = ''; // Clear broken image
                      img.alt = 'Không thể tải ảnh';
                      img.className = 'rounded-full border border-red-200 w-24 h-24 object-cover bg-red-50 flex items-center justify-center text-red-500 text-xs';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({ ...prev, avatar_url: '' }));
                      setPreviewUrl(null);
                      // Reset file input
                      const fileInput = document.getElementById('avatar_upload') as HTMLInputElement;
                      if (fileInput) fileInput.value = '';
                    }}
                    className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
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

          {/* Bio */}
          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-2">
              Giới Thiệu
            </label>
            <textarea
              id="bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Giới thiệu về bản thân..."
            />
          </div>

          {/* Is Active - only show when editing */}
          {userId && (
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_active"
                name="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData((prev) => ({ ...prev, is_active: e.target.checked }))}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                Tài khoản đang hoạt động
              </label>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => window.location.href = '/admin/users'}
              className="w-full sm:w-auto px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg font-semibold hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? 'Đang xử lý...' : userId ? 'Cập Nhật' : 'Tạo Người Dùng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

