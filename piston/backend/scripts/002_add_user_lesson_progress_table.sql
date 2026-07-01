-- Migration: Add user_lesson_progress table
-- Description: Track progress of each lesson for each user
-- Date: 2024-01-XX

-- Bảng mới: user_lesson_progress
CREATE TABLE IF NOT EXISTS user_lesson_progress (
    progress_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES course_lessons(lesson_id) ON DELETE CASCADE,
    enrollment_id UUID NOT NULL REFERENCES course_enrollments(enrollment_id) ON DELETE CASCADE,
    watch_progress INTEGER DEFAULT 0 CHECK (watch_progress >= 0 AND watch_progress <= 100),
    is_completed BOOLEAN DEFAULT FALSE,
    last_watched_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(user_id, lesson_id)
);

-- Indexes cho performance
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON user_lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson ON user_lesson_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_enrollment ON user_lesson_progress(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_completed ON user_lesson_progress(user_id, is_completed);

-- Comments
COMMENT ON TABLE user_lesson_progress IS 'Track progress of each lesson for each user';
COMMENT ON COLUMN user_lesson_progress.watch_progress IS 'Percentage of video watched (0-100)';
COMMENT ON COLUMN user_lesson_progress.is_completed IS 'True if user watched >= 80% of video';












