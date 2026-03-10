/**
 * Unit tests for lib/adminAuth.ts
 */

const mockSingle = jest.fn();
const mockEq = jest.fn(() => ({ single: mockSingle }));
const mockSelect = jest.fn(() => ({ eq: mockEq }));
const mockFrom = jest.fn(() => ({ select: mockSelect }));

jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: { from: mockFrom },
}));

import { verifyAdmin } from '../../lib/adminAuth';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('verifyAdmin', () => {
  it('returns true for admin user', async () => {
    mockSingle.mockResolvedValue({ data: { id: 'admin-uuid' }, error: null });

    expect(await verifyAdmin('user-123')).toBe(true);
    expect(mockFrom).toHaveBeenCalledWith('admin_users');
    expect(mockSelect).toHaveBeenCalledWith('id');
    expect(mockEq).toHaveBeenCalledWith('user_id', 'user-123');
  });

  it('returns false for non-admin user', async () => {
    mockSingle.mockResolvedValue({ data: null, error: { code: 'PGRST116' } });

    expect(await verifyAdmin('non-admin')).toBe(false);
  });

  it('returns false on database error', async () => {
    mockSingle.mockResolvedValue({ data: null, error: { message: 'connection failed' } });

    expect(await verifyAdmin('user-123')).toBe(false);
  });
});
