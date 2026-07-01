import { useEffect, useState, useRef } from 'react';
import api from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';

interface UserStatistics {
    enrolled_courses: number;
    completed_courses: number;
    completed_lessons: number;
    total_lessons_in_enrolled: number;
    total_exercises_attempted: number;
    passed_exercises: number;
    average_score: number;
    total_learning_time_minutes: number;
}

interface UserProfile {
    user_id: string;
    username: string;
    email: string;
    full_name?: string;
    avatar_url?: string;
    programming_level?: string;
    favorite_language?: string;
    phone_number?: string;
    bio?: string;
    created_at: string;
}

interface Submission {
    submission_id: string;
    exercise_id: string;
    source_code: string;
    programming_language: string;
    status: string;
    score: number;
    passed_test_cases?: number;
    total_test_cases?: number;
    error_message?: string;
    created_at: string;
}

interface ReviewResult {
    review: string;
    suggestions: string;
    qualityScore: number;
}

type TabType = 'overview' | 'edit' | 'password' | 'submissions';

export default function UserProfile() {
    const { user: authUser, setUser } = useAuthStore();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [statistics, setStatistics] = useState<UserStatistics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState<TabType>('overview');

    // Submissions state
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [submissionsLoading, setSubmissionsLoading] = useState(false);

    // Avatar upload state
    const [avatarPreview, setAvatarPreview] = useState<string>('');
    const [avatarUploading, setAvatarUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Edit form state
    const [editForm, setEditForm] = useState({
        full_name: '',
        phone_number: '',
        programming_level: '',
        favorite_language: '',
        bio: '',
        avatar_url: '',
    });
    const [editLoading, setEditLoading] = useState(false);
    const [editSuccess, setEditSuccess] = useState('');
    const [editError, setEditError] = useState('');

    // Password form state
    const [passwordForm, setPasswordForm] = useState({
        current_password: '',
        new_password: '',
        confirm_password: '',
    });
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [showPassword, setShowPassword] = useState({
        current: false,
        new: false,
        confirm: false,
    });

    // Code Review state
    const [reviewLoadingId, setReviewLoadingId] = useState<string | null>(null);
    const [currentReview, setCurrentReview] = useState<ReviewResult | null>(null);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

    useEffect(() => {
        fetchData();
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab') as TabType;
        if (tab && ['overview', 'edit', 'password', 'submissions'].includes(tab)) {
            setActiveTab(tab);
            if (tab === 'submissions') fetchSubmissions();
        }
    }, []);

    useEffect(() => {
        if (profile) {
            setEditForm({
                full_name: profile.full_name || '',
                phone_number: profile.phone_number || '',
                programming_level: profile.programming_level || '',
                favorite_language: profile.favorite_language || '',
                bio: profile.bio || '',
                avatar_url: profile.avatar_url || '',
            });
            setAvatarPreview(profile.avatar_url || '');
        }
    }, [profile]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [profileRes, statsRes] = await Promise.all([
                api.get('/users/me'),
                api.get('/users/me/statistics'),
            ]);
            setProfile(profileRes.data.data);
            setStatistics(statsRes.data.data);

            // Sync with global auth store to update Header avatar, etc.
            if (profileRes.data.data) {
                const transformedUser = {
                    ...profileRes.data.data,
                    id: profileRes.data.data.user_id || profileRes.data.data.id
                };
                setUser(transformedUser);
                localStorage.setItem('user', JSON.stringify(transformedUser));
            }
        } catch (err: any) {
            if (err.response?.status === 401) {
                window.location.href = '/login';
                return;
            }
            setError('Không thể tải thông tin. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    const fetchSubmissions = async () => {
        setSubmissionsLoading(true);
        try {
            const res = await api.get('/exercises/submissions/me');
            setSubmissions(res.data.data || []);
        } catch (err) {
            console.error('Failed to fetch submissions', err);
        } finally {
            setSubmissionsLoading(false);
        }
    };

    const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => setAvatarPreview(ev.target?.result as string);
        reader.readAsDataURL(file);
        setAvatarUploading(true);
        try {
            const formData = new FormData();
            formData.append('image', file);
            const uploadRes = await api.post('/upload/image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const url = uploadRes.data.data?.path || uploadRes.data.path || '';
            if (url) {
                setEditForm(prev => ({ ...prev, avatar_url: url }));
                // Don't set preview immediately here, reader already did it.
                // But ensure if user didn't use file input (URL input), it works.
            }
        } catch (err) {
            console.error('Upload error', err);
            setEditError('Tải ảnh lên thất bại. Bạn có thể nhập URL ảnh thủ công.');
        } finally {
            setAvatarUploading(false);
        }
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setEditLoading(true);
        setEditError('');
        setEditSuccess('');
        try {
            const res = await api.put('/users/me', editForm);
            const updatedProfile = res.data.data;
            setProfile(updatedProfile);

            // Sync with authStore and localStorage
            if (authUser) {
                const newUser = {
                    ...authUser,
                    full_name: updatedProfile.full_name,
                    avatar_url: updatedProfile.avatar_url,
                };
                setUser(newUser);
                localStorage.setItem('user', JSON.stringify(newUser));
            }

            setEditSuccess('Cập nhật thông tin thành công!');
            setTimeout(() => setEditSuccess(''), 3000);
        } catch (err: any) {
            setEditError(err.response?.data?.error?.message || 'Cập nhật thất bại');
        } finally {
            setEditLoading(false);
        }
    };

    const handlePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordLoading(true);
        setPasswordError('');
        setPasswordSuccess('');
        if (passwordForm.new_password !== passwordForm.confirm_password) {
            setPasswordError('Mật khẩu xác nhận không khớp');
            setPasswordLoading(false);
            return;
        }
        if (passwordForm.new_password.length < 6) {
            setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự');
            setPasswordLoading(false);
            return;
        }
        try {
            await api.put('/users/me/password', {
                current_password: passwordForm.current_password,
                new_password: passwordForm.new_password,
            });
            setPasswordSuccess('Đổi mật khẩu thành công!');
            setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
            setTimeout(() => setPasswordSuccess(''), 3000);
        } catch (err: any) {
            setPasswordError(err.response?.data?.error?.message || 'Đổi mật khẩu thất bại');
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleCodeReview = async (submission: Submission) => {
        if (reviewLoadingId) return;

        setReviewLoadingId(submission.submission_id);
        setSelectedSubmission(submission);

        try {
            const res = await api.post('/ai/code-review', {
                code: submission.source_code,
                language: submission.programming_language,
                exercise_id: submission.exercise_id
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

    const formatTime = (minutes: number) => {
        if (minutes < 60) return `${minutes} phút`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours} giờ ${mins} phút`;
    };

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleString('vi-VN');
    };

    const statusConfig: Record<string, { label: string; color: string }> = {
        passed: { label: '✅ Đạt', color: 'bg-green-100 text-green-700' },
        failed: { label: '❌ Không đạt', color: 'bg-red-100 text-red-700' },
        error: { label: '⚠️ Lỗi khi chạy', color: 'bg-yellow-100 text-yellow-700' },
        pending: { label: '⏳ Đang chờ', color: 'bg-gray-100 text-gray-600' },
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-4xl mx-auto px-4 py-8">
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    {error}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto px-4 py-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-8 mb-8 text-white">
                <div className="flex items-center gap-6">
                    <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center text-4xl font-bold overflow-hidden border-2 border-white/20">
                        {profile?.avatar_url ? (
                            <img
                                src={profile.avatar_url}
                                alt="Avatar"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                    (e.target as HTMLImageElement).src = '';
                                    (e.target as HTMLImageElement).className = 'hidden';
                                }}
                            />
                        ) : null}
                        <span className={profile?.avatar_url ? 'hidden' : ''}>
                            {profile?.username?.charAt(0).toUpperCase() || 'U'}
                        </span>
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold">{profile?.full_name || profile?.username}</h1>
                        <p className="text-white/80">{profile?.email}</p>
                        {profile?.programming_level && (
                            <span className="inline-block mt-2 px-3 py-1 bg-white/20 rounded-full text-sm">
                                {profile.programming_level === 'beginner' && '🌱 Người mới'}
                                {profile.programming_level === 'intermediate' && '🌿 Trung cấp'}
                                {profile.programming_level === 'advanced' && '🌳 Nâng cao'}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex flex-wrap gap-1 mb-6 border-b border-gray-200">
                {([
                    { id: 'overview', label: '📊 Tổng quan' },
                    { id: 'edit', label: '✏️ Chỉnh sửa' },
                    { id: 'password', label: '🔐 Đổi mật khẩu' },
                    { id: 'submissions', label: '📝 Lịch sử nộp bài' },
                ] as { id: TabType; label: string }[]).map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => {
                            setActiveTab(tab.id);
                            if (tab.id === 'submissions') fetchSubmissions();
                        }}
                        className={`px-5 py-3 font-medium transition-colors border-b-2 -mb-px ${activeTab === tab.id
                            ? 'text-primary-600 border-primary-600'
                            : 'text-gray-500 border-transparent hover:text-gray-700'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* ========== TAB: OVERVIEW ========== */}
            {activeTab === 'overview' && (
                <>
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">📊 Thống kê học tập</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                        <StatCard icon="📚" label="Khóa học đã đăng ký" value={statistics?.enrolled_courses || 0} color="blue" />
                        <StatCard icon="🎓" label="Khóa học hoàn thành" value={statistics?.completed_courses || 0} color="green" />
                        <StatCard icon="📖" label="Bài học hoàn thành" value={`${statistics?.completed_lessons || 0}/${statistics?.total_lessons_in_enrolled || 0}`} color="purple" />
                        <StatCard icon="⏱️" label="Thời gian học" value={formatTime(statistics?.total_learning_time_minutes || 0)} color="orange" />
                        <StatCard icon="✏️" label="Bài tập đã làm" value={statistics?.total_exercises_attempted || 0} color="indigo" />
                        <StatCard icon="✅" label="Bài tập đạt" value={statistics?.passed_exercises || 0} color="emerald" />
                        <StatCard icon="🎯" label="Điểm trung bình" value={statistics?.average_score?.toFixed(1) || '0'} color="rose" />
                        <StatCard icon="📈" label="Tỷ lệ đạt" value={statistics?.total_exercises_attempted ? `${Math.round((statistics.passed_exercises / statistics.total_exercises_attempted) * 100)}%` : '0%'} color="cyan" />
                    </div>

                    <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Tiến độ tổng quan</h3>
                        <div className="space-y-4">
                            <ProgressBar label="Hoàn thành khóa học" current={statistics?.completed_courses || 0} total={statistics?.enrolled_courses || 0} color="green" />
                            <ProgressBar label="Hoàn thành bài học" current={statistics?.completed_lessons || 0} total={statistics?.total_lessons_in_enrolled || 0} color="blue" />
                            <ProgressBar label="Bài tập đạt" current={statistics?.passed_exercises || 0} total={statistics?.total_exercises_attempted || 0} color="purple" />
                        </div>
                    </div>

                    <div className="flex gap-4">
                        <a href="/courses" className="flex-1 bg-primary-600 hover:bg-primary-700 text-white py-3 px-6 rounded-lg text-center font-medium transition-colors">
                            Khám phá khóa học
                        </a>
                        <a href="/exercises" className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 py-3 px-6 rounded-lg text-center font-medium transition-colors">
                            Làm bài tập
                        </a>
                    </div>
                </>
            )}

            {/* ========== TAB: EDIT PROFILE ========== */}
            {activeTab === 'edit' && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Chỉnh sửa thông tin cá nhân</h2>

                    {editSuccess && (
                        <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            {editSuccess}
                        </div>
                    )}
                    {editError && (
                        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
                            {editError}
                        </div>
                    )}

                    {/* Avatar Upload */}
                    <div className="mb-6 p-5 border border-dashed border-gray-300 rounded-xl bg-gray-50">
                        <h3 className="text-sm font-semibold text-gray-700 mb-4">🖼️ Ảnh đại diện (Avatar)</h3>
                        <div className="flex items-center gap-6">
                            <div className="w-24 h-24 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 flex items-center justify-center text-3xl font-bold text-gray-400 border-2 border-gray-300">
                                {avatarPreview ? (
                                    <img
                                        src={avatarPreview}
                                        alt="Avatar preview"
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).src = '';
                                            (e.target as HTMLImageElement).className = 'hidden';
                                        }}
                                    />
                                ) : null}
                                <span className={avatarPreview ? 'hidden' : ''}>
                                    {profile?.username?.charAt(0).toUpperCase() || 'U'}
                                </span>
                            </div>
                            <div className="flex-1 space-y-3">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={avatarUploading}
                                    className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {avatarUploading ? (
                                        <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> Đang tải...</>
                                    ) : (
                                        <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> Tải ảnh lên</>
                                    )}
                                </button>
                                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarFileChange} />
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">Hoặc nhập URL ảnh trực tiếp:</label>
                                    <input
                                        type="url"
                                        value={editForm.avatar_url}
                                        onChange={(e) => {
                                            setEditForm({ ...editForm, avatar_url: e.target.value });
                                            setAvatarPreview(e.target.value);
                                        }}
                                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                        placeholder="https://example.com/avatar.jpg"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleEditSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Họ và tên</label>
                                <input
                                    type="text"
                                    value={editForm.full_name}
                                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                    placeholder="Nhập họ và tên"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Số điện thoại</label>
                                <input
                                    type="tel"
                                    value={editForm.phone_number}
                                    onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                    placeholder="Nhập số điện thoại"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Trình độ lập trình</label>
                                <select
                                    value={editForm.programming_level}
                                    onChange={(e) => setEditForm({ ...editForm, programming_level: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                >
                                    <option value="">Chọn trình độ</option>
                                    <option value="beginner">🌱 Người mới bắt đầu</option>
                                    <option value="intermediate">🌿 Trung cấp</option>
                                    <option value="advanced">🌳 Nâng cao</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Ngôn ngữ yêu thích</label>
                                <select
                                    value={editForm.favorite_language}
                                    onChange={(e) => setEditForm({ ...editForm, favorite_language: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                >
                                    <option value="">Chọn ngôn ngữ</option>
                                    <option value="python">🐍 Python</option>
                                    <option value="javascript">💛 JavaScript</option>
                                    <option value="java">☕ Java</option>
                                    <option value="cpp">⚡ C++</option>
                                    <option value="c">🔧 C</option>
                                    <option value="kotlin">🟣 Kotlin</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Giới thiệu bản thân</label>
                            <textarea
                                value={editForm.bio}
                                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                                rows={4}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                                placeholder="Viết vài dòng giới thiệu về bản thân..."
                            />
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={editLoading}
                                className="px-8 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {editLoading ? (
                                    <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> Đang lưu...</>
                                ) : (
                                    <><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg> Lưu thay đổi</>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* ========== TAB: CHANGE PASSWORD ========== */}
            {activeTab === 'password' && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">Đổi mật khẩu</h2>
                            <p className="text-gray-500 text-sm">Cập nhật mật khẩu để bảo vệ tài khoản của bạn</p>
                        </div>
                    </div>

                    {passwordSuccess && (
                        <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl flex items-center gap-3">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            {passwordSuccess}
                        </div>
                    )}
                    {passwordError && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            {passwordError}
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <form onSubmit={handlePasswordSubmit} className="space-y-5">
                            {[
                                { key: 'current_password' as const, label: 'Mật khẩu hiện tại', showKey: 'current' as const },
                                { key: 'new_password' as const, label: 'Mật khẩu mới', showKey: 'new' as const },
                                { key: 'confirm_password' as const, label: 'Xác nhận mật khẩu mới', showKey: 'confirm' as const },
                            ].map(({ key, label, showKey }) => (
                                <div key={key}>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
                                    <div className="relative">
                                        <input
                                            type={showPassword[showKey] ? 'text' : 'password'}
                                            value={passwordForm[key]}
                                            onChange={(e) => setPasswordForm({ ...passwordForm, [key]: e.target.value })}
                                            required
                                            className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword({ ...showPassword, [showKey]: !showPassword[showKey] })}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword[showKey] ? (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                                            ) : (
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                            <button
                                type="submit"
                                disabled={passwordLoading}
                                className="w-full px-8 py-3.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl font-medium hover:from-primary-600 hover:to-primary-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-primary-500/30"
                            >
                                {passwordLoading ? (
                                    <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> Đang xử lý...</>
                                ) : 'Cập nhật mật khẩu'}
                            </button>
                        </form>

                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                            <h3 className="font-semibold text-gray-900 mb-4">🛡️ Mẹo bảo mật</h3>
                            <ul className="space-y-3 text-sm text-gray-600">
                                {['Sử dụng ít nhất 6 ký tự', 'Kết hợp chữ hoa, chữ thường và số', 'Thêm ký tự đặc biệt (!@#$%)', 'Không dùng thông tin cá nhân dễ đoán', 'Không chia sẻ mật khẩu với người khác'].map(tip => (
                                    <li key={tip} className="flex items-start gap-3">
                                        <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                            <svg className="w-3 h-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                        </div>
                                        {tip}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* ========== TAB: SUBMISSION HISTORY ========== */}
            {activeTab === 'submissions' && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-gray-900">📝 Lịch sử nộp bài</h2>
                        <button
                            onClick={fetchSubmissions}
                            className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                            Làm mới
                        </button>
                    </div>

                    {submissionsLoading ? (
                        <div className="flex justify-center py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
                        </div>
                    ) : submissions.length === 0 ? (
                        <div className="text-center py-16 text-gray-400">
                            <svg className="w-16 h-16 mx-auto mb-4 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            <p className="text-lg font-medium">Chưa có lần nộp bài nào</p>
                            <p className="text-sm mt-1">Hãy bắt đầu làm bài tập để thấy lịch sử tại đây</p>
                            <a href="/exercises" className="inline-block mt-4 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm">
                                Làm bài tập ngay
                            </a>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-sm text-gray-500 mb-4">Tổng cộng <strong>{submissions.length}</strong> lần nộp bài</p>
                            {submissions.map((sub, idx) => {
                                const cfg = statusConfig[sub.status] || { label: sub.status, color: 'bg-gray-100 text-gray-600' };
                                return (
                                    <div key={sub.submission_id} className="border border-gray-200 rounded-xl p-4 hover:border-primary-300 hover:shadow-sm transition-all">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <span className="text-gray-400 text-sm font-mono flex-shrink-0">#{idx + 1}</span>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.color}`}>
                                                            {cfg.label}
                                                        </span>
                                                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs font-mono">
                                                            {sub.programming_language}
                                                        </span>
                                                        {sub.passed_test_cases !== undefined && sub.total_test_cases !== undefined && (
                                                            <span className="text-xs text-gray-500">
                                                                {sub.passed_test_cases}/{sub.total_test_cases} test cases
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-gray-400 mt-1">{formatDate(sub.created_at)}</p>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-2 flex-shrink-0">
                                                <div className="text-2xl font-bold text-gray-800">{sub.score}<span className="text-sm text-gray-400 font-normal"> đ</span></div>
                                                <button
                                                    onClick={() => handleCodeReview(sub)}
                                                    disabled={!!reviewLoadingId}
                                                    className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-medium hover:bg-indigo-100 transition-colors flex items-center gap-1.5"
                                                >
                                                    {reviewLoadingId === sub.submission_id ? (
                                                        <><div className="animate-spin rounded-full h-3 w-3 border-b-2 border-indigo-600"></div> Đang phân tích...</>
                                                    ) : (
                                                        <><span className="text-sm">🤖</span> Gợi ý từ AI</>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                        {sub.error_message && (
                                            <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-600 font-mono">
                                                {sub.error_message}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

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
                                        {selectedSubmission?.programming_language} • {selectedSubmission && formatDate(selectedSubmission.created_at)}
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
        </div>
    );
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: string | number; color: string }) {
    const colorClasses: Record<string, string> = {
        blue: 'bg-blue-50 border-blue-200',
        green: 'bg-green-50 border-green-200',
        purple: 'bg-purple-50 border-purple-200',
        orange: 'bg-orange-50 border-orange-200',
        indigo: 'bg-indigo-50 border-indigo-200',
        emerald: 'bg-emerald-50 border-emerald-200',
        rose: 'bg-rose-50 border-rose-200',
        cyan: 'bg-cyan-50 border-cyan-200',
    };
    return (
        <div className={`${colorClasses[color]} border rounded-xl p-4 text-center`}>
            <div className="text-3xl mb-2">{icon}</div>
            <div className="text-2xl font-bold text-gray-900">{value}</div>
            <div className="text-sm text-gray-600">{label}</div>
        </div>
    );
}

function ProgressBar({ label, current, total, color }: { label: string; current: number; total: number; color: string }) {
    const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
    const colorClasses: Record<string, string> = { green: 'bg-green-500', blue: 'bg-blue-500', purple: 'bg-purple-500' };
    return (
        <div>
            <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-gray-700">{label}</span>
                <span className="text-sm text-gray-500">{current}/{total} ({percentage}%)</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div className={`${colorClasses[color]} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${percentage}%` }}></div>
            </div>
        </div>
    );
}
