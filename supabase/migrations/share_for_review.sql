-- Share for Review: add sharing columns to resumes table.
-- Allows users to generate a public shareable link for any resume.

ALTER TABLE resumes
  ADD COLUMN share_token UUID UNIQUE,
  ADD COLUMN share_enabled BOOLEAN DEFAULT false,
  ADD COLUMN share_created_at TIMESTAMPTZ,
  ADD COLUMN share_expires_at TIMESTAMPTZ,
  ADD COLUMN share_author_name TEXT;

-- Index for fast public lookups by share token
CREATE INDEX idx_resumes_share_token ON resumes (share_token) WHERE share_token IS NOT NULL;

-- RLS policy: allow public (anon) reads on shared resumes via the share_token columns only.
-- The supabaseAdmin client bypasses RLS, so this policy is for the anon key if ever needed.
CREATE POLICY "Public can view shared resumes"
  ON resumes FOR SELECT
  USING (share_enabled = true AND share_expires_at > now())
  WITH CHECK (false);
