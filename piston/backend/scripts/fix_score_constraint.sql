-- Fix score constraint to allow values up to 999.99 instead of 10
-- This allows exercises with max_score > 10 (e.g., 100 points)

ALTER TABLE student_submissions 
DROP CONSTRAINT IF EXISTS student_submissions_score_check;

ALTER TABLE student_submissions 
ADD CONSTRAINT student_submissions_score_check 
CHECK (score >= 0 AND score <= 999.99);






