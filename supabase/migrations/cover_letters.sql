-- Cover Letters table: stores one AI-generated cover letter per resume.
-- Linked to resumes via FK with CASCADE delete.

CREATE TABLE cover_letters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  resume_id UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  html_content TEXT,
  content JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(resume_id)
);

ALTER TABLE cover_letters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own cover letters"
  ON cover_letters FOR ALL
  USING (user_id = auth.uid());
