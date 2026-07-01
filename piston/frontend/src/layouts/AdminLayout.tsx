import { useEffect, useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import Sidebar from '../components/admin/Sidebar';
import Modal from '../components/ui/Modal';

interface AdminLayoutProps {
  children: React.ReactNode;
  currentPath: string;
}

export default function AdminLayout({ children, currentPath }: AdminLayoutProps) {
  const { user, initialize, logout } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    initialize();
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && (!user || user.role !== 'admin')) {
      window.location.href = '/login';
    }
  }, [mounted, user]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  if (!mounted) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar 
        currentPath={currentPath} 
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMobileMenu={closeMobileMenu}
        onLogoutClick={() => setShowLogoutModal(true)}
      />

      {/* Main Content Area */}
      <div className="md:ml-64 min-h-screen flex flex-col">
        {/* Top Header */}
        <header className="bg-gradient-to-r from-primary-500 via-primary-600 to-teal-500 text-white shadow-lg">
          <div className="px-4 md:px-8 py-4 md:py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 md:space-x-4 flex-1 min-w-0">
                {/* Hamburger Menu Button - only show on mobile */}
                <button
                  onClick={toggleMobileMenu}
                  className="md:hidden menu-toggle text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
                  aria-label="Toggle menu"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl md:text-2xl lg:text-3xl font-bold mb-1 truncate">Dashboard</h1>
                  <p className="text-blue-100 text-sm md:text-base hidden sm:block">Tổng quan hệ thống Smart Programming Platform</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 md:space-x-4 ml-4">
                <div className="text-right hidden md:block">
                  <div className="font-semibold text-sm md:text-base">Smart Platform Admin</div>
                  <div className="text-xs md:text-sm text-blue-100">ADMIN</div>
                </div>
                <div className="w-10 h-10 md:w-12 md:h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/30 flex-shrink-0">
                  <span className="text-white font-bold text-base md:text-lg">{user.username.charAt(0).toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="p-4 md:p-6 lg:p-8 flex-1">
          {children}
        </main>

        {/* Footer */}
        <footer className="px-4 md:px-8 py-4 md:py-6 bg-white border-t border-gray-200">
          <div className="flex flex-col md:flex-row items-center justify-between text-xs md:text-sm text-gray-600 space-y-2 md:space-y-0">
            <div className="text-center md:text-left">
              © 2024 Smart Programming Platform. Nền tảng lập trình thông minh.
            </div>
            <div className="font-medium">Admin Panel v1.0</div>
          </div>
        </footer>
      </div>

      {/* Logout Confirmation Modal - Rendered at top level */}
      <Modal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
        title="Xác nhận đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?"
        confirmText="Đăng xuất"
        cancelText="Hủy"
        variant="warning"
      />
    </div>
  );
}
