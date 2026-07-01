import { useEffect, useState } from 'react';
import api from '../../lib/api';
import type { Course } from '../../types';
import { getImageUrl } from '../../env';

export default function CourseList() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ success: boolean; data: Course[]; pagination?: any }>('/courses');
      setCourses(response.data.data || response.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải danh sách khóa học');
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
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {courses.length === 0 ? (
        <div className="col-span-full text-center py-12 text-gray-500">
          Hiện tại chưa có khóa học nào.
        </div>
      ) : (
        courses.map((course: any) => {
          const courseId = course.course_id || course.id;
          return (
          <div key={courseId} className="card overflow-hidden hover:shadow-2xl transition-all duration-300">
            {course.thumbnail_url && (
              <div className="h-48 bg-gradient-primary overflow-hidden">
                <img
                  src={getImageUrl(course.thumbnail_url)}
                  alt={course.course_name}
                  className="w-full h-full object-cover"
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
              <h3 className="text-xl font-bold mb-2 text-gray-900">{course.course_name}</h3>
              {course.description && (
                <p className="text-gray-600 mb-4 line-clamp-2">{course.description}</p>
              )}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-gray-500">
                  {course.lesson_count || 0} bài học
                  {course.duration && ` • ${course.duration} giờ`}
                </div>
                <a
                  href={`/courses/${courseId}`}
                  className="text-primary-600 hover:text-primary-700 font-semibold"
                >
                  Xem Chi Tiết →
                </a>
              </div>
            </div>
          </div>
          );
        })
      )}
    </div>
  );
}
