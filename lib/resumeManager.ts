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
    .select('id, user_id, name, status, created_at, updated_at')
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
