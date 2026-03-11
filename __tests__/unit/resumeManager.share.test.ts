import { enableShare, disableShare, getSharedResume } from '../../lib/resumeManager';
import type { SupabaseClient } from '@supabase/supabase-js';

// ── Helpers ──────────────────────────────────────────────────────────────────

function mockSupabase(selectData: any, updateResult?: { error: any }) {
  const updateChain: any = {
    eq: jest.fn(),
  };
  // Each .eq() call returns the chain again, except the last one returns the result
  updateChain.eq.mockImplementation(() => ({
    eq: jest.fn(() => updateResult ?? { error: null }),
  }));

  const selectChain = {
    eq: jest.fn().mockReturnThis(),
    gt: jest.fn().mockReturnThis(),
    single: jest.fn(async () => selectData),
  };

  const from = jest.fn((table: string) => ({
    select: jest.fn(() => selectChain),
    update: jest.fn(() => updateChain),
  }));

  return { from, _selectChain: selectChain, _updateChain: updateChain } as unknown as SupabaseClient & { _selectChain: typeof selectChain; _updateChain: typeof updateChain };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('resumeManager share functions', () => {
  beforeEach(() => jest.clearAllMocks());

  // ── enableShare ──────────────────────────────────────────────────────────

  describe('enableShare', () => {
    it('returns existing token if share is active and not expired', async () => {
      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const sb = mockSupabase({
        data: {
          id: 'r1',
          share_token: 'existing-token-123',
          share_enabled: true,
          share_expires_at: futureDate,
          profile_data: { fullName: 'John Doe' },
        },
        error: null,
      });

      const result = await enableShare(sb, 'user1', 'r1');

      expect(result.shareToken).toBe('existing-token-123');
      // update should NOT have been called
      expect(sb.from('resumes').update).toBeUndefined;
    });

    it('generates new token when no active share exists', async () => {
      const sb = mockSupabase(
        {
          data: {
            id: 'r1',
            share_token: null,
            share_enabled: false,
            share_expires_at: null,
            profile_data: { fullName: 'Jane Smith' },
          },
          error: null,
        },
        { error: null },
      );

      const result = await enableShare(sb, 'user1', 'r1');

      expect(result.shareToken).toBeDefined();
      expect(result.shareToken).not.toBe('');
      // UUID format
      expect(result.shareToken).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('generates new token when existing share is expired', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const sb = mockSupabase(
        {
          data: {
            id: 'r1',
            share_token: 'old-token',
            share_enabled: true,
            share_expires_at: pastDate,
            profile_data: { fullName: 'Bob' },
          },
          error: null,
        },
        { error: null },
      );

      const result = await enableShare(sb, 'user1', 'r1');

      expect(result.shareToken).toBeDefined();
      expect(result.shareToken).not.toBe('old-token');
    });

    it('throws when resume not found', async () => {
      const sb = mockSupabase({ data: null, error: { message: 'not found' } });

      await expect(enableShare(sb, 'user1', 'r1')).rejects.toThrow('Resume not found');
    });
  });

  // ── disableShare ─────────────────────────────────────────────────────────

  describe('disableShare', () => {
    it('sets share_enabled to false without error', async () => {
      const updateEq = jest.fn(() => ({ error: null }));
      const update = jest.fn(() => ({ eq: jest.fn(() => ({ eq: updateEq })) }));
      const sb = { from: jest.fn(() => ({ update })) } as unknown as SupabaseClient;

      await expect(disableShare(sb, 'user1', 'r1')).resolves.toBeUndefined();
      expect(sb.from).toHaveBeenCalledWith('resumes');
    });

    it('throws on supabase error', async () => {
      const updateEq = jest.fn(() => ({ error: { message: 'db error' } }));
      const update = jest.fn(() => ({ eq: jest.fn(() => ({ eq: updateEq })) }));
      const sb = { from: jest.fn(() => ({ update })) } as unknown as SupabaseClient;

      await expect(disableShare(sb, 'user1', 'r1')).rejects.toThrow('db error');
    });
  });

  // ── getSharedResume ──────────────────────────────────────────────────────

  describe('getSharedResume', () => {
    it('returns resume data for valid active token', async () => {
      const sb = mockSupabase({
        data: {
          html_content: '<div>Resume</div>',
          share_author_name: 'John Doe',
          template_id: 'modern',
        },
        error: null,
      });

      const result = await getSharedResume(sb, 'valid-token');

      expect(result).toEqual({
        html_content: '<div>Resume</div>',
        share_author_name: 'John Doe',
        template_id: 'modern',
      });
    });

    it('returns null for invalid/expired token', async () => {
      const sb = mockSupabase({ data: null, error: { code: 'PGRST116' } });

      const result = await getSharedResume(sb, 'bad-token');

      expect(result).toBeNull();
    });
  });
});
