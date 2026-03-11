/**
 * Cover Letter Management — CRUD operations for cover letters.
 *
 * All functions accept a Supabase client as the first argument (dependency
 * injection) so they work with both anon-key and service-role clients and
 * are trivially testable with mocks.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { CoverLetterContent } from '../types';

// ── Types ────────────────────────────────────────────────────────────────────

export interface CoverLetterEntry {
  id: string;
  resume_id: string;
  user_id: string;
  html_content: string | null;
  content: CoverLetterContent | null;
  created_at: string;
  updated_at: string;
}

// ── CRUD ─────────────────────────────────────────────────────────────────────

/**
 * Fetch the cover letter associated with a resume.
 * Returns null if no cover letter exists yet.
 */
export async function getCoverLetter(
  supabase: SupabaseClient,
  userId: string,
  resumeId: string,
): Promise<CoverLetterEntry | null> {
  const { data, error } = await supabase
    .from('cover_letters')
    .select('id, resume_id, user_id, html_content, content, created_at, updated_at')
    .eq('resume_id', resumeId)
    .eq('user_id', userId)
    .single();

  if (error) {
    // PGRST116 = "no rows returned" — not an error, just no cover letter yet
    if (error.code === 'PGRST116') return null;
    throw new Error(error.message);
  }

  return data as CoverLetterEntry;
}

/**
 * Insert or update a cover letter for a resume.
 * Uses the UNIQUE(resume_id) constraint — if one exists, it is replaced.
 */
export async function upsertCoverLetter(
  supabase: SupabaseClient,
  userId: string,
  data: {
    resumeId: string;
    htmlContent: string;
    content: CoverLetterContent;
  },
): Promise<CoverLetterEntry> {
  const existing = await getCoverLetter(supabase, userId, data.resumeId);

  if (existing) {
    const { data: updated, error } = await supabase
      .from('cover_letters')
      .update({
        html_content: data.htmlContent,
        content: data.content as unknown as Record<string, unknown>,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .eq('user_id', userId)
      .select('id, resume_id, user_id, html_content, content, created_at, updated_at')
      .single();
    if (error) throw new Error(error.message);
    return updated as CoverLetterEntry;
  }

  const { data: created, error } = await supabase
    .from('cover_letters')
    .insert({
      resume_id: data.resumeId,
      user_id: userId,
      html_content: data.htmlContent,
      content: data.content as unknown as Record<string, unknown>,
    })
    .select('id, resume_id, user_id, html_content, content, created_at, updated_at')
    .single();
  if (error) throw new Error(error.message);
  return created as CoverLetterEntry;
}

/**
 * Delete the cover letter associated with a resume.
 */
export async function deleteCoverLetter(
  supabase: SupabaseClient,
  userId: string,
  resumeId: string,
): Promise<void> {
  const { error } = await supabase
    .from('cover_letters')
    .delete()
    .eq('resume_id', resumeId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}
