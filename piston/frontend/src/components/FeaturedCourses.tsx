import { useEffect, useState } from 'react';
import api from '../lib/api';
import { getImageUrl } from '../env';
import type { Course } from '../types';

export default function FeaturedCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ success: boolean; data: Course[]; pagination?: any }>('/courses?limit=8');
      const coursesData = response.data.data || response.data;
      setCourses(Array.isArray(coursesData) ? coursesData.slice(0, 8) : []);
    } catch (err: any) {
      console.error('Failed to fetch courses:', err);
      setCourses([]);
    } finally {
      setLoading(false);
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
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl shadow-lg overflow-hidden animate-pulse">
            <div className="h-48 bg-gray-200"></div>
            <div className="p-6">
              <div className="h-4 bg-gray-200 rounded mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        Hiện tại chưa có khóa học nào.
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
      {courses.map((course: any) => {
        const courseId = course.course_id || course.id;
        return (
          <div key={courseId} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            {course.thumbnail_url && (
              <div className="h-48 bg-gradient-primary overflow-hidden">
                <img
                  src={getImageUrl(course.thumbnail_url)}
                  alt={course.course_name}
                  className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                />
              </div>
            )}
            <div className="p-6">
              <div className="flex items-center justify-between mb-2">
                <span className={`px-2 py-1 rounded text-xs font-semibold ${getDifficultyColor(course.difficulty_level)}`}>
                  {getDifficultyLabel(course.difficulty_level)}
                </span>
                <span className="text-sm text-gray-500">{course.programming_language}</span>
              </div>
              <h3 className="text-xl font-bold mb-2 text-gray-900 line-clamp-2">{course.course_name}</h3>
              {course.description && (
                <p className="text-gray-600 mb-4 line-clamp-2 text-sm">{course.description}</p>
              )}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                <div className="text-sm text-gray-500">
                  {course.lesson_count || 0} bài học
                </div>
                <a
                  href={`/courses/${courseId}`}
                  className="text-primary-600 hover:text-primary-700 font-semibold text-sm flex items-center gap-1"
                >
                  Xem chi tiết
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}












