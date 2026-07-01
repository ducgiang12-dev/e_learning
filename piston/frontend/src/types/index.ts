export interface Course {
  id: number;
  course_name: string;
  description?: string;
  programming_language: string;
  difficulty_level: 'basic' | 'intermediate' | 'advanced';
  duration?: number;
  max_students?: number;
  prerequisites?: string;
  learning_outcomes?: string;
  thumbnail_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  enrolled_count?: number;
  lesson_count?: number;
}

export interface Lesson {
  id: number;
  course_id: number;
  lesson_title: string;
  lesson_content?: string;
  lesson_order: number;
  video_url?: string;
  duration?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Exercise {
  id: number;
  lesson_id: number;
  exercise_title: string;
  exercise_description?: string;
  starter_code?: string;
  solution_code?: string;
  test_cases?: any;
  points: number;
  difficulty_level: 'easy' | 'medium' | 'hard';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: number;
  user_id: number;
  course_id: number;
  enrolled_at: string;
  progress_percentage: number;
  course?: Course;
}












