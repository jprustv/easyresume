import { getCoverLetter, upsertCoverLetter, deleteCoverLetter } from '../../lib/coverLetterManager';
import type { CoverLetterContent } from '../../types';

// ── Mock Supabase ────────────────────────────────────────────────────────────

function createMockSupabase(overrides?: {
  selectData?: unknown;
  selectError?: { code?: string; message: string } | null;
  insertData?: unknown;
  insertError?: { message: string } | null;
  updateData?: unknown;
  updateError?: { message: string } | null;
  deleteError?: { message: string } | null;
}) {
  const single = jest.fn(async () => ({
    data: overrides?.selectData ?? null,
    error: overrides?.selectError ?? null,
  }));

  const insertSingle = jest.fn(async () => ({
    data: overrides?.insertData ?? null,
    error: overrides?.insertError ?? null,
  }));

  const updateSingle = jest.fn(async () => ({
    data: overrides?.updateData ?? null,
    error: overrides?.updateError ?? null,
  }));

  const deleteResult = jest.fn(async () => ({
    error: overrides?.deleteError ?? null,
  }));

  const mock = {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            single,
          })),
        })),
      })),
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: insertSingle,
        })),
      })),
      update: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            select: jest.fn(() => ({
              single: updateSingle,
            })),
          })),
        })),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(deleteResult),
        })),
      })),
    })),
    _single: single,
    _insertSingle: insertSingle,
    _updateSingle: updateSingle,
  };

  return mock;
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

const mockContent: CoverLetterContent = {
  greeting: 'Dear Hiring Manager,',
  opening: 'I am writing to express my interest...',
  bodyParagraphs: ['Paragraph 1', 'Paragraph 2'],
  closing: 'Thank you for your consideration.',
  signOff: 'Sincerely,',
  fullName: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  templateId: 'modern',
};

const mockEntry = {
  id: 'cl-123',
  resume_id: 'resume-456',
  user_id: 'user-789',
  html_content: '<div>Cover Letter</div>',
  content: mockContent,
  created_at: '2026-03-11T00:00:00Z',
  updated_at: '2026-03-11T00:00:00Z',
};

// ── Tests ────────────────────────────────────────────────────────────────────

describe('coverLetterManager', () => {
  describe('getCoverLetter', () => {
    it('returns cover letter when it exists', async () => {
      const supabase = createMockSupabase({ selectData: mockEntry });
      const result = await getCoverLetter(supabase as any, 'user-789', 'resume-456');
      expect(result).toEqual(mockEntry);
      expect(supabase.from).toHaveBeenCalledWith('cover_letters');
    });

    it('returns null when no cover letter exists (PGRST116)', async () => {
      const supabase = createMockSupabase({
        selectData: null,
        selectError: { code: 'PGRST116', message: 'no rows' },
      });
      const result = await getCoverLetter(supabase as any, 'user-789', 'resume-456');
      expect(result).toBeNull();
    });

    it('throws on unexpected Supabase error', async () => {
      const supabase = createMockSupabase({
        selectData: null,
        selectError: { code: 'UNEXPECTED', message: 'DB down' },
      });
      await expect(getCoverLetter(supabase as any, 'user-789', 'resume-456')).rejects.toThrow('DB down');
    });
  });

  describe('upsertCoverLetter', () => {
    it('inserts new cover letter when none exists', async () => {
      const supabase = createMockSupabase({
        selectData: null,
        selectError: { code: 'PGRST116', message: 'no rows' },
        insertData: mockEntry,
      });
      const result = await upsertCoverLetter(supabase as any, 'user-789', {
        resumeId: 'resume-456',
        htmlContent: '<div>Cover Letter</div>',
        content: mockContent,
      });
      expect(result).toEqual(mockEntry);
    });

    it('updates existing cover letter', async () => {
      const updatedEntry = { ...mockEntry, updated_at: '2026-03-11T01:00:00Z' };
      const supabase = createMockSupabase({
        selectData: mockEntry,
        updateData: updatedEntry,
      });
      const result = await upsertCoverLetter(supabase as any, 'user-789', {
        resumeId: 'resume-456',
        htmlContent: '<div>Updated</div>',
        content: mockContent,
      });
      expect(result).toEqual(updatedEntry);
    });
  });

  describe('deleteCoverLetter', () => {
    it('deletes without error', async () => {
      const supabase = createMockSupabase();
      await expect(deleteCoverLetter(supabase as any, 'user-789', 'resume-456')).resolves.not.toThrow();
    });

    it('throws on Supabase error', async () => {
      const supabase = createMockSupabase({ deleteError: { message: 'FK violation' } });
      await expect(deleteCoverLetter(supabase as any, 'user-789', 'resume-456')).rejects.toThrow('FK violation');
    });
  });
});
