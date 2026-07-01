import { useState, FormEvent, useEffect } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { authService } from '../../lib/auth';
import api from '../../lib/api';
import { ToastContainer, useToast } from '../Toast';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isAccountNotFound, setIsAccountNotFound] = useState(false);
  const [loading, setLoading] = useState(false);
  const { setUser, initialize } = useAuthStore();
  const { toasts, showToast, removeToast } = useToast();

  // Load saved email and check if already logged in
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Initialize auth store first
      initialize();

      // Load saved email
      const savedEmail = localStorage.getItem('rememberedEmail');
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }

      // Check if user is already logged in
      setTimeout(() => {
        const { user, isAuthenticated } = useAuthStore.getState();
        if (isAuthenticated && user) {
          // Already logged in, redirect
          window.location.href = user.role === 'admin' ? '/admin/dashboard' : '/courses';
        }
      }, 100);
    }
  }, [initialize]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.login(email, password, rememberMe);
      setUser(response.user);

      // Save email if remember me is checked
      if (rememberMe && typeof window !== 'undefined') {
        localStorage.setItem('rememberedEmail', email);
      } else if (typeof window !== 'undefined') {
        localStorage.removeItem('rememberedEmail');
      }

      // Show success toast
      showToast('Chào mừng bạn trở lại!', 'success', 2000);

      // Redirect after a short delay to let user see the toast
      setTimeout(() => {
        window.location.href = response.user.role === 'admin' ? '/admin/dashboard' : '/courses';
      }, 1500);
    } catch (err: any) {
      console.error('Login error full:', err);
      console.error('Login error response:', err.response);
      console.error('Login error data:', err.response?.data);

      // Try different error response formats
      let errorMessage = 'Đăng nhập thất bại. Vui lòng thử lại.';

      if (err.response?.data) {
        // Try error.message format
        if (err.response.data.error?.message) {
          errorMessage = err.response.data.error.message;
        }
        // Try data.message format
        else if (err.response.data.message) {
          errorMessage = err.response.data.message;
        }
        // Try direct error format
        else if (err.response.data.error) {
          errorMessage = typeof err.response.data.error === 'string'
            ? err.response.data.error
            : err.response.data.error.message || errorMessage;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }

      console.log('Extracted error message:', errorMessage);

      // Check if error indicates account doesn't exist
      const accountNotFound = errorMessage.includes('không tồn tại') ||
        errorMessage.includes('Tài khoản không tồn tại') ||
        errorMessage.toLowerCase().includes('account does not exist') ||
        errorMessage.toLowerCase().includes('invalid email or password');

      setIsAccountNotFound(accountNotFound);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <div className="max-w-md w-full mx-auto">
        <div className="card p-8">
          <h2 className="text-3xl font-bold text-center mb-2 text-gradient">
            Chào Mừng Trở Lại
          </h2>
          <p className="text-center text-gray-600 mb-8">
            Đăng nhập để tiếp tục học tập
          </p>

          {error && (
            <div className="mb-4 p-4 bg-gradient-to-r from-rose-50 to-red-50 border-l-4 border-rose-500 text-red-800 rounded-xl shadow-lg animate-fade-in">
              <div className="flex items-start">
                <div className="flex-shrink-0 w-10 h-10 bg-rose-100 rounded-full flex items-center justify-center mr-3 mt-0.5">
                  <svg className="w-5 h-5 text-rose-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-red-900 mb-1">{error}</p>
                  {isAccountNotFound && (
                    <div className="mt-3 p-3 bg-white/60 backdrop-blur-sm rounded-lg border border-rose-200/50 shadow-sm">
                      <p className="text-sm text-rose-700">
                        Bạn chưa có tài khoản?{' '}
                        <a href="/register" className="inline-flex items-center text-primary-600 hover:text-primary-700 font-bold underline transition-colors">
                          Đăng ký ngay
                          <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                        </a>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Địa Chỉ Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(''); // Clear error when user starts typing
                }}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                placeholder="ban@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Mật Khẩu
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  required
                  className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 cursor-pointer">
                Ghi nhớ đăng nhập
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Đang đăng nhập...' : 'Đăng Nhập'}
            </button>
          </form>

          <p className="mt-6 text-center text-gray-600">
            Chưa có tài khoản?{' '}
            <a href="/register" className="text-primary-600 hover:text-primary-700 font-medium">
              Đăng ký ngay
            </a>
          </p>
        </div>
      </div>
    </>
  );
}
