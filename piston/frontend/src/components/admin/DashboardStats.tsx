import { useEffect, useState } from 'react';
import api from '../../lib/api';

export default function DashboardStats() {
  const [stats, setStats] = useState({
    totalCourses: 0,
    activeCourses: 0,
    totalUsers: 0,
    enrollments: 0,
    totalLessons: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      // Fetch dashboard stats from admin endpoint
      const response = await api.get('/admin/dashboard/stats');
      const data = response.data.data || response.data;
      
      setStats({
        totalCourses: data.totalCourses || 0,
        activeCourses: data.activeCourses || 0,
        totalUsers: data.totalUsers || 0,
        enrollments: data.totalEnrollments || 0,
        totalLessons: data.totalLessons || 0,
      });
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
      // Fallback: try to get courses from user endpoint
      try {
        const coursesResponse = await api.get('/courses');
        const courses = coursesResponse.data || [];
        const activeCourses = courses.filter((c: any) => c.is_active).length;
        setStats({
          totalCourses: courses.length,
          activeCourses,
          totalUsers: 0,
          enrollments: 0,
        });
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Người dùng',
      value: stats.totalUsers || 0,
      change: '+12%',
      changeType: 'positive' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      bgColor: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
    {
      label: 'Khóa học',
      value: stats.totalCourses,
      change: '+5%',
      changeType: 'positive' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      ),
      bgColor: 'bg-green-100',
      iconColor: 'text-green-600',
    },
    {
      label: 'Bài học',
      value: stats.totalLessons,
      change: '+8%',
      changeType: 'positive' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      bgColor: 'bg-teal-100',
      iconColor: 'text-teal-600',
    },
    {
      label: 'Đăng ký',
      value: stats.enrollments || 0,
      change: '+15%',
      changeType: 'positive' as const,
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14v9" />
        </svg>
      ),
      bgColor: 'bg-orange-100',
      iconColor: 'text-orange-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
      {statCards.map((stat, index) => (
        <div
          key={index}
          className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 p-4 md:p-6 border border-gray-100"
        >
          <div className="flex items-center justify-between mb-3 md:mb-4">
            <div className={`p-2 md:p-3 ${stat.bgColor} rounded-lg`}>
              <div className={`${stat.iconColor} scale-90 md:scale-100`}>
                {stat.icon}
              </div>
            </div>
            <div className={`text-right text-xs md:text-sm font-semibold ${
              stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
            }`}>
              {stat.change}
            </div>
          </div>
          <div className="text-2xl md:text-3xl font-bold text-gray-900 mb-1">{stat.value}</div>
          <div className="text-xs md:text-sm text-gray-600 font-medium">{stat.label}</div>
        </div>
      ))}
    </div>
  );
}
