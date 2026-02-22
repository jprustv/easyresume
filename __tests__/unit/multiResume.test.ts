/**
 * RED SPEC — Multi-Resume Management
 *
 * These tests define the expected behavior of a future `lib/resumeManager.ts` module
 * and its corresponding API routes.
 * They will FAIL until the feature is implemented (TDD red-green pattern).
 *
 * Feature requirements from SPEC.md §5.2:
 * - List all resumes for an authenticated user
 * - Create a new resume (with a default name)
 * - Rename a resume
 * - Delete a resume
 * - Requires authentication (Supabase Auth)
 * - Limit max resumes per user
 */

// These imports will fail until the modules are created — that's the RED in TDD
import {
  listResumes,
  createResume,
  renameResume,
  deleteResume,
  MAX_RESUMES_PER_USER,
  type ResumeEntry,
} from '../../lib/resumeManager';

import { SAMPLE_USER_ID, SAMPLE_RESUME_ID } from '../helpers/fixtures';

// --------------- Mock Supabase ---------------

const mockFrom = jest.fn();
const mockSupabase = { from: mockFrom } as any;

describe('Multi-Resume Management', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ---------- listResumes ----------

  describe('listResumes()', () => {
    it('returns an array of ResumeEntry for a user', async () => {
      const rows = [
        { id: 'r1', user_id: SAMPLE_USER_ID, name: 'My Resume', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z' },
        { id: 'r2', user_id: SAMPLE_USER_ID, name: 'Second Resume', created_at: '2026-02-01T00:00:00Z', updated_at: '2026-02-02T00:00:00Z' },
      ];
      mockFrom.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({ data: rows, error: null }),
          }),
        }),
      });

      const result = await listResumes(mockSupabase, SAMPLE_USER_ID);
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({ id: 'r1', name: 'My Resume' });
      expect(result[1]).toMatchObject({ id: 'r2', name: 'Second Resume' });
    });

    it('returns empty array when user has no resumes', async () => {
      mockFrom.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      });

      const result = await listResumes(mockSupabase, SAMPLE_USER_ID);
      expect(result).toEqual([]);
    });

    it('throws on Supabase error', async () => {
      mockFrom.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({ data: null, error: { message: 'db error' } }),
          }),
        }),
      });

      await expect(listResumes(mockSupabase, SAMPLE_USER_ID)).rejects.toThrow('db error');
    });
  });

  // ---------- createResume ----------

  describe('createResume()', () => {
    it('creates a new resume with a default name', async () => {
      const newRow = { id: 'r-new', user_id: SAMPLE_USER_ID, name: 'Untitled Resume', created_at: '2026-03-01T00:00:00Z', updated_at: '2026-03-01T00:00:00Z' };
      mockFrom.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: newRow, error: null }),
          }),
        }),
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      });

      const result = await createResume(mockSupabase, SAMPLE_USER_ID);
      expect(result).toMatchObject({ id: 'r-new', name: 'Untitled Resume' });
    });

    it('creates a resume with a custom name', async () => {
      const newRow = { id: 'r-custom', user_id: SAMPLE_USER_ID, name: 'Tech Lead Resume', created_at: '2026-03-01T00:00:00Z', updated_at: '2026-03-01T00:00:00Z' };
      mockFrom.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ data: newRow, error: null }),
          }),
        }),
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      });

      const result = await createResume(mockSupabase, SAMPLE_USER_ID, 'Tech Lead Resume');
      expect(result.name).toBe('Tech Lead Resume');
    });

    it('throws when user has reached max resumes limit', async () => {
      const existingResumes = Array.from({ length: MAX_RESUMES_PER_USER }, (_, i) => ({
        id: `r-${i}`,
        user_id: SAMPLE_USER_ID,
        name: `Resume ${i}`,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      }));

      mockFrom.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            order: jest.fn().mockResolvedValue({ data: existingResumes, error: null }),
          }),
        }),
      });

      await expect(createResume(mockSupabase, SAMPLE_USER_ID)).rejects.toThrow(/max|limit/i);
    });
  });

  // ---------- renameResume ----------

  describe('renameResume()', () => {
    it('updates the name of an existing resume', async () => {
      mockFrom.mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ data: { id: SAMPLE_RESUME_ID, name: 'New Name' }, error: null }),
          }),
        }),
      });

      await renameResume(mockSupabase, SAMPLE_USER_ID, SAMPLE_RESUME_ID, 'New Name');
      expect(mockFrom).toHaveBeenCalledWith('resumes');
    });

    it('throws when resume does not exist', async () => {
      mockFrom.mockReturnValue({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
          }),
        }),
      });

      await expect(
        renameResume(mockSupabase, SAMPLE_USER_ID, 'nonexistent-id', 'Name')
      ).rejects.toThrow();
    });

    it('rejects empty name', async () => {
      await expect(
        renameResume(mockSupabase, SAMPLE_USER_ID, SAMPLE_RESUME_ID, '')
      ).rejects.toThrow(/name/i);
    });

    it('rejects name longer than 100 characters', async () => {
      const longName = 'a'.repeat(101);
      await expect(
        renameResume(mockSupabase, SAMPLE_USER_ID, SAMPLE_RESUME_ID, longName)
      ).rejects.toThrow(/name/i);
    });
  });

  // ---------- deleteResume ----------

  describe('deleteResume()', () => {
    it('deletes a resume owned by the user', async () => {
      mockFrom.mockReturnValue({
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ error: null }),
          }),
        }),
      });

      await expect(
        deleteResume(mockSupabase, SAMPLE_USER_ID, SAMPLE_RESUME_ID)
      ).resolves.toBeUndefined();
    });

    it('throws on Supabase delete error', async () => {
      mockFrom.mockReturnValue({
        delete: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ error: { message: 'Delete failed' } }),
          }),
        }),
      });

      await expect(
        deleteResume(mockSupabase, SAMPLE_USER_ID, SAMPLE_RESUME_ID)
      ).rejects.toThrow('Delete failed');
    });
  });

  // ---------- Constants ----------

  describe('MAX_RESUMES_PER_USER', () => {
    it('is a positive integer', () => {
      expect(MAX_RESUMES_PER_USER).toBeGreaterThan(0);
      expect(Number.isInteger(MAX_RESUMES_PER_USER)).toBe(true);
    });
  });
});
