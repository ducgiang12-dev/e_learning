import { useEffect, useState } from 'react';
import api from '../../lib/api';
import Modal from '../ui/Modal';
import { useToast } from '../Toast';

interface Setting {
  setting_id?: string;
  id?: string;
  setting_key: string;
  setting_value: string | null;
  description: string | null;
  last_modified: string;
  modifier_id: string | null;
}

export default function Settings() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [newSetting, setNewSetting] = useState({
    setting_key: '',
    setting_value: '',
    description: '',
  });
  const [showNewForm, setShowNewForm] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; setting: Setting | null }>({
    isOpen: false,
    setting: null,
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchTerm) params.search = searchTerm;
      
      const response = await api.get<{ data: Setting[]; pagination?: any }>('/admin/settings', { params });
      setSettings(response.data.data || response.data || []);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải cài đặt');
      console.error('Fetch settings error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (setting: Setting) => {
    const settingId = setting.setting_id || setting.id;
    if (!settingId) return;

    try {
      setSaving(settingId);
      await api.put(`/admin/settings/${settingId}`, {
        setting_value: setting.setting_value || null,
        description: setting.description || null,
      });
      
      // Update local state
      setSettings(settings.map((s) => {
        const id = s.setting_id || s.id;
        if (id === settingId) {
          return { ...s, ...setting, last_modified: new Date().toISOString() };
        }
        return s;
      }));
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể lưu cài đặt', 'error');
      console.error('Save setting error:', err);
    } finally {
      setSaving(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving('new');
      const response = await api.post('/admin/settings', {
        setting_key: newSetting.setting_key,
        setting_value: newSetting.setting_value || null,
        description: newSetting.description || null,
      });
      
      setSettings([...settings, response.data.data]);
      setNewSetting({ setting_key: '', setting_value: '', description: '' });
      setShowNewForm(false);
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tạo cài đặt', 'error');
      console.error('Create setting error:', err);
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteClick = (setting: Setting) => {
    setDeleteModal({ isOpen: true, setting });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.setting) return;
    const setting = deleteModal.setting;
    const settingId = setting.setting_id || setting.id;
    if (!settingId) return;

    try {
      await api.delete(`/admin/settings/${settingId}`);
      setSettings(settings.filter((s) => {
        const id = s.setting_id || s.id;
        return id !== settingId;
      }));
      showToast('Xóa cài đặt thành công!', 'success');
      setDeleteModal({ isOpen: false, setting: null });
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể xóa cài đặt', 'error');
      console.error('Delete setting error:', err);
    }
  };

  const handleChange = (setting: Setting, field: keyof Setting, value: string | null) => {
    setSettings(settings.map((s) => {
      const id = s.setting_id || s.id;
      const settingId = setting.setting_id || setting.id;
      if (id === settingId) {
        return { ...s, [field]: value };
      }
      return s;
    }));
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  // Separate AI settings from other settings
  const aiSettings = settings.filter((s) => 
    s.setting_key === 'openai_api_key' || s.setting_key === 'openai_model'
  );
  const otherSettings = settings.filter((s) => 
    s.setting_key !== 'openai_api_key' && s.setting_key !== 'openai_model'
  );

  const openaiModelOptions = [
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini ($0.15/1M tokens) - Nhanh, rẻ' },
    { value: 'gpt-4o', label: 'GPT-4o ($2.50/1M tokens) - Cân bằng tốt' },
    { value: 'gpt-4.1', label: 'GPT-4.1 ($2.00/1M tokens) - Chất lượng cao' },
    { value: 'gpt-4.1-mini', label: 'GPT-4.1 Mini ($0.40/1M tokens) - Rẻ hơn GPT-4.1' },
    { value: 'gpt-5-mini', label: 'GPT-5 Mini ($0.25/1M tokens) - Mới nhất, rẻ' },
    { value: 'gpt-5', label: 'GPT-5 ($1.25/1M tokens) - Mới nhất' },
    { value: 'gpt-5.1', label: 'GPT-5.1 ($1.25/1M tokens) - Mới nhất, tốt hơn GPT-5' },
    { value: 'gpt-5.2', label: 'GPT-5.2 ($1.75/1M tokens) - Mới nhất, mạnh nhất' },
    { value: 'gpt-5.1-codex', label: 'GPT-5.1 Codex ($1.25/1M tokens) - Tối ưu cho code' },
    { value: 'gpt-5-codex', label: 'GPT-5 Codex ($1.25/1M tokens) - Tối ưu cho code' },
    { value: 'gpt-5.1-codex-mini', label: 'GPT-5.1 Codex Mini ($0.25/1M tokens) - Code review rẻ' },
  ];

  // Filter other settings by search term
  const filteredOtherSettings = otherSettings.filter((s) =>
    s.setting_key.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (s.description && s.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="bg-gradient-primary rounded-xl md:rounded-2xl p-4 md:p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">Cài Đặt Hệ Thống</h1>
            <p className="text-blue-100 text-sm md:text-base">Quản lý các cài đặt hệ thống (key-value)</p>
          </div>
          <button
            onClick={() => setShowNewForm(!showNewForm)}
            className="bg-white text-primary-600 px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all duration-200 shadow-lg flex items-center justify-center whitespace-nowrap"
          >
            <svg className="w-4 h-4 md:w-5 md:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm md:text-base">{showNewForm ? 'Hủy' : 'Thêm Cài Đặt'}</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm kiếm theo key hoặc mô tả..."
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      {/* New Setting Form */}
      {showNewForm && (
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Thêm Cài Đặt Mới</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label htmlFor="new_key" className="block text-sm font-medium text-gray-700 mb-2">
                Key <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="new_key"
                value={newSetting.setting_key}
                onChange={(e) => setNewSetting({ ...newSetting, setting_key: e.target.value })}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="setting_key"
              />
            </div>
            <div>
              <label htmlFor="new_value" className="block text-sm font-medium text-gray-700 mb-2">
                Value
              </label>
              <textarea
                id="new_value"
                value={newSetting.setting_value}
                onChange={(e) => setNewSetting({ ...newSetting, setting_value: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Giá trị cài đặt"
              />
            </div>
            <div>
              <label htmlFor="new_description" className="block text-sm font-medium text-gray-700 mb-2">
                Mô Tả
              </label>
              <textarea
                id="new_description"
                value={newSetting.description}
                onChange={(e) => setNewSetting({ ...newSetting, description: e.target.value })}
                rows={2}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Mô tả về cài đặt này"
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setShowNewForm(false);
                  setNewSetting({ setting_key: '', setting_value: '', description: '' });
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving === 'new'}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 disabled:opacity-50"
              >
                {saving === 'new' ? 'Đang tạo...' : 'Tạo Cài Đặt'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-2 border-red-200 text-red-700 px-6 py-4 rounded-xl">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* AI Settings Section */}
      {aiSettings.length > 0 && (
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl shadow-md border border-purple-200 p-4 md:p-6 mb-6">
          <div className="flex items-center mb-4">
            <svg className="w-6 h-6 text-purple-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <h2 className="text-xl md:text-2xl font-bold text-gray-900">Cài Đặt AI (OpenAI)</h2>
          </div>
          <p className="text-sm text-gray-600 mb-6">Cấu hình OpenAI API và model cho các tính năng AI</p>
          
          <div className="space-y-4">
            {aiSettings.map((setting) => {
              const settingId = setting.setting_id || setting.id;
              const isApiKey = setting.setting_key === 'openai_api_key';
              
              return (
                <div key={settingId} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between space-y-4 md:space-y-0 md:space-x-6">
                    <div className="flex-1 min-w-0 space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          {isApiKey ? 'OpenAI API Key' : 'OpenAI Model'}
                        </label>
                        {isApiKey ? (
                          <input
                            type="password"
                            value={setting.setting_value || ''}
                            onChange={(e) => handleChange(setting, 'setting_value', e.target.value || null)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
                            placeholder="sk-..."
                          />
                        ) : (
                          <select
                            value={setting.setting_value || 'gpt-4o-mini'}
                            onChange={(e) => handleChange(setting, 'setting_value', e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-sm"
                          >
                            {openaiModelOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        )}
                        {setting.description && (
                          <p className="mt-2 text-xs text-gray-500">{setting.description}</p>
                        )}
                      </div>
                      {setting.last_modified && (
                        <div className="text-xs text-gray-500 pt-2 border-t border-gray-200">
                          Cập nhật lần cuối: {formatDate(setting.last_modified)}
                        </div>
                      )}
                    </div>
                    <div className="flex-shrink-0">
                      <button
                        onClick={() => handleSave(setting)}
                        disabled={saving === settingId}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center whitespace-nowrap"
                      >
                        {saving === settingId ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Đang lưu...
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Lưu
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-800">
              <strong>Lưu ý:</strong> API key được lưu an toàn. Bạn có thể lấy API key từ{' '}
              <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="underline font-semibold">
                https://platform.openai.com/api-keys
              </a>
            </p>
          </div>
        </div>
      )}

      {/* Other Settings Section */}
      <div className="mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">Các Cài Đặt Khác</h2>
      </div>

      {/* Settings List */}
      {filteredOtherSettings.length === 0 && otherSettings.length > 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">Không tìm thấy cài đặt nào</p>
          </div>
        </div>
      ) : filteredOtherSettings.length === 0 && otherSettings.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 p-8 md:p-16">
          <div className="flex flex-col items-center text-center">
            <svg className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="text-gray-500 font-medium text-base md:text-lg mb-2">
              {searchTerm ? 'Không tìm thấy cài đặt nào' : 'Chưa có cài đặt nào'}
            </p>
            {!searchTerm && (
              <p className="text-gray-400 text-sm mb-4">Tạo cài đặt đầu tiên để bắt đầu</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOtherSettings.map((setting) => {
            const settingId = setting.setting_id || setting.id;
            return (
              <div key={settingId} className="bg-white rounded-xl shadow-md border border-gray-100 p-4 md:p-6">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between space-y-4 md:space-y-0 md:space-x-6">
                  <div className="flex-1 min-w-0 space-y-4">
                    {/* Key */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Key
                      </label>
                      <input
                        type="text"
                        value={setting.setting_key}
                        disabled
                        className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 font-mono text-sm cursor-not-allowed"
                      />
                    </div>

                    {/* Value */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Value
                      </label>
                      <textarea
                        value={setting.setting_value || ''}
                        onChange={(e) => handleChange(setting, 'setting_value', e.target.value || null)}
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-mono text-sm"
                        placeholder="(trống)"
                      />
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Mô Tả
                      </label>
                      <textarea
                        value={setting.description || ''}
                        onChange={(e) => handleChange(setting, 'description', e.target.value || null)}
                        rows={2}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-sm"
                        placeholder="Mô tả về cài đặt này"
                      />
                    </div>

                    {/* Metadata */}
                    <div className="text-xs text-gray-500 pt-2 border-t border-gray-200">
                      Cập nhật lần cuối: {formatDate(setting.last_modified)}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col md:flex-row md:flex-col space-y-2 md:space-y-2 md:space-x-0 md:w-auto md:flex-shrink-0">
                    <button
                      onClick={() => handleSave(setting)}
                      disabled={saving === settingId}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center whitespace-nowrap"
                    >
                      {saving === settingId ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Đang lưu...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Lưu
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleDeleteClick(setting)}
                      disabled={saving === settingId}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center whitespace-nowrap"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, setting: null })}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa"
        message={deleteModal.setting ? `Bạn có chắc chắn muốn xóa cài đặt "${deleteModal.setting.setting_key}"? Hành động này không thể hoàn tác.` : ''}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}

