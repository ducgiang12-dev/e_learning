import { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import api from '../../lib/api';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface MonthlyData {
  month: string;
  count: number;
}

interface CourseExerciseData {
  course_name: string;
  count: number;
}

interface LanguageData {
  language: string;
  count: number;
}

interface DifficultyData {
  difficulty: string;
  count: number;
  value: number;
}

export default function DashboardCharts() {
  const [usersByMonth, setUsersByMonth] = useState<MonthlyData[]>([]);
  const [exercisesByCourse, setExercisesByCourse] = useState<CourseExerciseData[]>([]);
  const [coursesByLanguage, setCoursesByLanguage] = useState<LanguageData[]>([]);
  const [exercisesByDifficulty, setExercisesByDifficulty] = useState<DifficultyData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadChartData();
  }, []);

  const loadChartData = async () => {
    try {
      setLoading(true);
      
      const [usersRes, exercisesRes, coursesRes, difficultyRes] = await Promise.all([
        api.get('/admin/dashboard/users-by-month'),
        api.get('/admin/dashboard/exercises-by-course'),
        api.get('/admin/dashboard/courses-by-language'),
        api.get('/admin/dashboard/exercises-by-difficulty'),
      ]);

      setUsersByMonth(usersRes.data.data || []);
      setExercisesByCourse(exercisesRes.data.data || []);
      setCoursesByLanguage(coursesRes.data.data || []);
      setExercisesByDifficulty(difficultyRes.data.data || []);
    } catch (error) {
      console.error('Failed to load chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatMonth = (monthStr: string) => {
    const date = new Date(monthStr + '-01');
    return date.toLocaleDateString('vi-VN', { month: 'short', year: 'numeric' });
  };

  // Bar Chart: Người dùng đăng ký 6 tháng gần đây
  const usersChartData = {
    labels: usersByMonth.map((item) => formatMonth(item.month)),
    datasets: [
      {
        label: 'Số người dùng',
        data: usersByMonth.map((item) => item.count),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
      },
    ],
  };

  // Bar Chart: Số lượng bài tập ở mỗi khóa học
  const exercisesByCourseChartData = {
    labels: exercisesByCourse.map((item) => item.course_name),
    datasets: [
      {
        label: 'Số bài tập',
        data: exercisesByCourse.map((item) => item.count),
        backgroundColor: 'rgba(16, 185, 129, 0.8)', // Green
        borderColor: 'rgba(16, 185, 129, 1)',
        borderWidth: 1,
      },
    ],
  };

  // Bar Chart: Khóa học theo ngôn ngữ lập trình
  const coursesChartData = {
    labels: coursesByLanguage.map((item) => item.language),
    datasets: [
      {
        label: 'Số khóa học',
        data: coursesByLanguage.map((item) => item.count),
        backgroundColor: 'rgba(139, 92, 246, 0.8)',
        borderColor: 'rgba(139, 92, 246, 1)',
        borderWidth: 1,
      },
    ],
  };

  // Doughnut Chart: Phân bố bài tập theo độ khó
  const difficultyColors = [
    'rgba(156, 163, 175, 0.8)', // Chưa xác định - Gray
    'rgba(34, 197, 94, 0.8)',   // Rất Dễ - Green
    'rgba(59, 130, 246, 0.8)',  // Dễ - Blue
    'rgba(234, 179, 8, 0.8)',   // Trung Bình - Yellow
    'rgba(249, 115, 22, 0.8)',  // Khó - Orange
    'rgba(239, 68, 68, 0.8)',   // Rất Khó - Red
  ];

  const difficultyChartData = {
    labels: exercisesByDifficulty.map((item) => item.difficulty),
    datasets: [
      {
        data: exercisesByDifficulty.map((item) => item.count),
        backgroundColor: exercisesByDifficulty.map((item, index) => 
          difficultyColors[item.value] || difficultyColors[0]
        ),
        borderColor: '#fff',
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  const exercisesByCourseBarOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: {
        display: false,
      },
    },
  };

  const coursesBarOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: {
        display: false,
      },
    },
  };

  const doughnutChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
      },
    },
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-xl shadow-md p-4 md:p-6 border border-gray-100">
            <div className="h-48 md:h-64 flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Chart 1: Bar Chart - Người dùng đăng ký */}
      <div className="bg-white rounded-xl shadow-md p-4 md:p-6 border border-gray-100">
        <h3 className="text-base md:text-lg font-bold text-gray-900 mb-3 md:mb-4">
          Người dùng đăng ký (6 tháng gần đây)
        </h3>
        <div className="h-48 md:h-64">
          <Bar data={usersChartData} options={chartOptions} />
        </div>
      </div>

      {/* Chart 2: Bar Chart - Số lượng bài tập ở mỗi khóa học */}
      <div className="bg-white rounded-xl shadow-md p-4 md:p-6 border border-gray-100">
        <h3 className="text-base md:text-lg font-bold text-gray-900 mb-3 md:mb-4">
          Số lượng bài tập ở mỗi khóa học
        </h3>
        <div className="h-48 md:h-64">
          <Bar data={exercisesByCourseChartData} options={exercisesByCourseBarOptions} />
        </div>
      </div>

      {/* Chart 3: Bar Chart - Khóa học theo ngôn ngữ */}
      <div className="bg-white rounded-xl shadow-md p-4 md:p-6 border border-gray-100">
        <h3 className="text-base md:text-lg font-bold text-gray-900 mb-3 md:mb-4">
          Khóa học theo ngôn ngữ lập trình
        </h3>
        <div className="h-48 md:h-64">
          <Bar data={coursesChartData} options={coursesBarOptions} />
        </div>
      </div>

      {/* Chart 4: Doughnut Chart - Phân bố bài tập theo độ khó */}
      <div className="bg-white rounded-xl shadow-md p-4 md:p-6 border border-gray-100">
        <h3 className="text-base md:text-lg font-bold text-gray-900 mb-3 md:mb-4">
          Phân bố bài tập theo độ khó
        </h3>
        <div className="h-48 md:h-64">
          <Doughnut data={difficultyChartData} options={doughnutChartOptions} />
        </div>
      </div>
    </div>
  );
}

