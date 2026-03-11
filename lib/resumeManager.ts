/**
 * Multi-Resume Management — CRUD operations for user resumes.
 *
 * All functions accept a Supabase client as the first argument (dependency
 * injection) so they work with both anon-key and service-role clients and
 * are trivially testable with mocks.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

// ── Types ────────────────────────────────────────────────────────────────────

export interface ResumeEntry {
  id: string;
  user_id: string;
  name: string;
  status?: string | null;
  html_content?: string | null;
  profile_data?: Record<string, unknown> | null;
  ats_score?: Record<string, unknown> | null;
  template_id?: string | null;
  share_token?: string | null;
  share_enabled?: boolean | null;
  share_created_at?: string | null;
  share_expires_at?: string | null;
  share_author_name?: string | null;
  created_at: string;
  updated_at: string;
}

// ── Constants ────────────────────────────────────────────────────────────────

/** Hard cap on resumes per user to prevent abuse */
export const MAX_RESUMES_PER_USER = 20;

// ── CRUD ─────────────────────────────────────────────────────────────────────

/**
 * List all resumes for a given user, newest first.
 */
export async function listResumes(
  supabase: SupabaseClient,
  userId: string,
): Promise<ResumeEntry[]> {
  const { data, error } = await supabase
    .from('resumes')
    .select('id, user_id, name, status, share_token, share_enabled, share_expires_at, created_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as ResumeEntry[];
}

/**
 * Create a new resume entry for a user.
 * Enforces `MAX_RESUMES_PER_USER`.
 */
export async function createResume(
  supabase: SupabaseClient,
  userId: string,
  name?: string,
): Promise<ResumeEntry> {
  // Check limit
  const existing = await listResumes(supabase, userId);
  if (existing.length >= MAX_RESUMES_PER_USER) {
    throw new Error(`Maximum of ${MAX_RESUMES_PER_USER} resumes reached. Delete an existing resume first.`);
  }

  const { data, error } = await supabase
    .from('resumes')
    .insert({
      user_id: userId,
      name: name ?? 'Untitled Resume',
    })
    .select('id, user_id, name, status, created_at, updated_at')
    .single();

  if (error) throw new Error(error.message);
  return data as ResumeEntry;
}

/**
 * Rename a resume. Validates name constraints.
 */
export async function renameResume(
  supabase: SupabaseClient,
  userId: string,
  resumeId: string,
  name: string,
): Promise<void> {
  if (!name || name.trim().length === 0) {
    throw new Error('Resume name cannot be empty.');
  }
  if (name.length > 100) {
    throw new Error('Resume name must be 100 characters or fewer.');
  }

  const { error } = await supabase
    .from('resumes')
    .update({ name: name.trim(), updated_at: new Date().toISOString() })
    .eq('id', resumeId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}

/**
 * Save generated HTML and profile data to an existing resume, or upsert a new one.
 * Returns the resume entry.
 */
export async function saveResumeContent(
  supabase: SupabaseClient,
  userId: string,
  data: {
    resumeId?: string;
    name?: string;
    htmlContent: string;
    profileData: Record<string, unknown>;
    templateId?: string;
  },
): Promise<ResumeEntry> {
  if (data.resumeId) {
    // Update existing resume
    const { data: updated, error } = await supabase
      .from('resumes')
      .update({
        html_content: data.htmlContent,
        profile_data: data.profileData,
        name: data.name || undefined,
        updated_at: new Date().toISOString(),
        ...(data.templateId ? { template_id: data.templateId } : {}),
      })
      .eq('id', data.resumeId)
      .eq('user_id', userId)
      .select('id, user_id, name, html_content, profile_data, created_at, updated_at')
      .single();
    if (error) throw new Error(error.message);
    return updated as ResumeEntry;
  }

  // Create new
  const existing = await listResumes(supabase, userId);
  if (existing.length >= MAX_RESUMES_PER_USER) {
    throw new Error(`Maximum of ${MAX_RESUMES_PER_USER} resumes reached. Delete an existing resume first.`);
  }

  const { data: created, error } = await supabase
    .from('resumes')
    .insert({
      user_id: userId,
      name: data.name ?? 'Untitled Resume',
      html_content: data.htmlContent,
      profile_data: data.profileData,
      ...(data.templateId ? { template_id: data.templateId } : {}),
    })
    .select('id, user_id, name, html_content, profile_data, created_at, updated_at')
    .single();
  if (error) throw new Error(error.message);
  return created as ResumeEntry;
}

/**
 * Delete a resume owned by a specific user.
 */
export async function deleteResume(
  supabase: SupabaseClient,
  userId: string,
  resumeId: string,
): Promise<void> {
  const { error } = await supabase
    .from('resumes')
    .delete()
    .eq('id', resumeId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}

// ── Share ────────────────────────────────────────────────────────────────────

/** 30-day default expiration for share links */
const SHARE_EXPIRY_DAYS = 30;

/**
 * Enable sharing for a resume. If an active (non-expired) share already exists,
 * returns the existing token. Otherwise generates a new one.
 */
export async function enableShare(
  supabase: SupabaseClient,
  userId: string,
  resumeId: string,
): Promise<{ shareToken: string }> {
  // Fetch current resume (with ownership check)
  const { data: resume, error: fetchErr } = await supabase
    .from('resumes')
    .select('id, share_token, share_enabled, share_expires_at, profile_data')
    .eq('id', resumeId)
    .eq('user_id', userId)
    .single();

  if (fetchErr || !resume) throw new Error('Resume not found');

  // If there's an active, non-expired share, return existing token
  if (
    resume.share_token &&
    resume.share_enabled &&
    resume.share_expires_at &&
    new Date(resume.share_expires_at) > new Date()
  ) {
    return { shareToken: resume.share_token };
  }

  // Generate new share
  const shareToken = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SHARE_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  // Extract author name from profile_data
  const profileData = resume.profile_data as Record<string, unknown> | null;
  const authorName = (profileData?.fullName as string) || 'Anonymous';

  const { error: updateErr } = await supabase
    .from('resumes')
    .update({
      share_token: shareToken,
      share_enabled: true,
      share_created_at: now.toISOString(),
      share_expires_at: expiresAt.toISOString(),
      share_author_name: authorName,
    })
    .eq('id', resumeId)
    .eq('user_id', userId);

  if (updateErr) throw new Error(updateErr.message);

  return { shareToken };
}

/**
 * Disable sharing for a resume. Keeps the token for audit trail but sets
 * share_enabled to false so the public endpoint returns 404.
 */
export async function disableShare(
  supabase: SupabaseClient,
  userId: string,
  resumeId: string,
): Promise<void> {
  const { error } = await supabase
    .from('resumes')
    .update({ share_enabled: false })
    .eq('id', resumeId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}

/**
 * Fetch a shared resume by its public token. Returns null if the token is
 * invalid, expired, or sharing is disabled.
 *
 * Uses supabaseAdmin (service-role) since the viewer is unauthenticated.
 */
export async function getSharedResume(
  supabase: SupabaseClient,
  shareToken: string,
): Promise<{ html_content: string; share_author_name: string; template_id: string | null } | null> {
  const { data, error } = await supabase
    .from('resumes')
    .select('html_content, share_author_name, template_id')
    .eq('share_token', shareToken)
    .eq('share_enabled', true)
    .gt('share_expires_at', new Date().toISOString())
    .single();

  if (error || !data) return null;
  return data as { html_content: string; share_author_name: string; template_id: string | null };
}
