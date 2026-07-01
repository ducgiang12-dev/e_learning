-- Create notifications table for in-app notifications

CREATE TABLE IF NOT EXISTS notifications (
    notification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'submission_graded', 'exercise_created', 'course_enrolled', 'lesson_available', etc.
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    related_id UUID, -- ID of related resource (course_id, exercise_id, submission_id, etc.)
    related_type VARCHAR(50), -- 'course', 'exercise', 'submission', 'lesson'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX idx_notifications_type ON notifications(type);

COMMENT ON TABLE notifications IS 'In-app notifications for users';
COMMENT ON COLUMN notifications.type IS 'Notification type: submission_graded, exercise_created, course_enrolled, etc.';
COMMENT ON COLUMN notifications.related_id IS 'ID of related resource (course, exercise, submission, etc.)';
COMMENT ON COLUMN notifications.related_type IS 'Type of related resource: course, exercise, submission, lesson';
