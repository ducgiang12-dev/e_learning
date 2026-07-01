-- Create user_lesson_progress table
CREATE TABLE IF NOT EXISTS user_lesson_progress (
    progress_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES course_lessons(lesson_id) ON DELETE CASCADE,
    enrollment_id UUID REFERENCES course_enrollments(enrollment_id) ON DELETE CASCADE,
    watch_progress INTEGER DEFAULT 0 CHECK (watch_progress >= 0 AND watch_progress <= 100),
    is_completed BOOLEAN DEFAULT FALSE,
    last_watched_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT unique_user_lesson UNIQUE (user_id, lesson_id)
);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_progress_user_lesson ON user_lesson_progress(user_id, lesson_id);
