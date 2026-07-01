export interface User {
  user_id: string;
  username: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'user';
  full_name: string | null;
  user_code: string | null;
  phone_number: string | null;
  programming_level: 'beginner' | 'intermediate' | 'advanced' | null;
  date_of_birth: Date | null;
  favorite_language: string | null;
  avatar_url: string | null;
  bio: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  last_login: Date | null;
}

export interface JWTPayload {
  userId: string;
  username: string;
  role: 'admin' | 'user';
  email: string;
}

export interface Course {
  course_id: string;
  course_name: string;
  description: string | null;
  programming_language: string;
  difficulty_level: 'basic' | 'intermediate' | 'advanced';
  duration: number | null;
  max_students: number | null;
  prerequisites: string | null;
  learning_outcomes: string | null;
  thumbnail_url: string | null;
  creator_id: string;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface Lesson {
  lesson_id: string;
  course_id: string;
  title: string;
  description: string | null;
  video_url: string;
  video_provider: 'youtube' | 'local';
  video_duration: number;
  thumbnail_url: string | null;
  order_index: number;
  is_preview: boolean;
  creator_id: string;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface Exercise {
  exercise_id: string;
  lesson_id: string | null;
  course_id: string;
  title: string;
  topic: string | null;
  problem_description: string;
  sample_code: string | null;
  sample_input: string | null;
  sample_output: string | null;
  expected_output: string | null;
  difficulty: number | null;
  max_score: number;
  max_attempts: number;
  time_limit_minutes: number | null;
  due_date: Date | null;
  order_index: number;
  creator_id: string;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface TestCase {
  test_case_id: string;
  exercise_id: string;
  input_data: string;
  expected_output: string;
  is_hidden: boolean;
  points: number;
  description: string | null;
  order_index: number;
  created_at: Date;
}

export interface Notification {
  notification_id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  related_id: string | null;
  related_type: string | null;
  created_at: Date;
  read_at: Date | null;
}
