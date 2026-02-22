/**
 * Reusable mock factories for Supabase in tests.
 * 
 * Usage in test files:
 *   jest.mock('../../lib/supabase', () => require('../helpers/mockSupabase').createMockSupabase());
 * 
 * Or for custom responses:
 *   const { createMockSupabase, mockQueryBuilder } = require('../helpers/mockSupabase');
 */

export interface MockQueryResult {
  data: any;
  error: any;
}

/**
 * Creates a chainable query builder mock that supports:
 * .select().eq().eq().order().limit() → resolves to `result`
 * .insert() → resolves to `result`
 * .upsert() → resolves to `result`
 * .single() → resolves to `result`
 */
export function mockQueryBuilder(result: MockQueryResult = { data: null, error: null }) {
  const builder: Record<string, jest.Mock> = {};

  // Every method returns the builder itself (fluent chaining), except terminal ones
  const chainMethods = ['select', 'eq', 'order', 'limit', 'single', 'neq', 'gt', 'lt', 'gte', 'lte', 'in', 'is', 'not'];
  for (const method of chainMethods) {
    builder[method] = jest.fn(() => builder);
  }

  // Terminal methods resolve to the result
  builder['limit'] = jest.fn(async () => result);
  builder['single'] = jest.fn(async () => result);

  // Insert/upsert are terminal
  builder['insert'] = jest.fn(async () => result);
  builder['upsert'] = jest.fn(async () => result);

  return builder;
}

/**
 * Creates a mock for supabaseAdmin with configurable per-table responses.
 * 
 * @param tableResponses - Map of table name → { queryResult, insertResult }
 */
export function createMockSupabase(tableResponses: Record<string, {
  queryResult?: MockQueryResult;
  insertResult?: MockQueryResult;
}> = {}) {
  const defaultResult: MockQueryResult = { data: null, error: null };

  const fromMock = jest.fn((table: string) => {
    const config = tableResponses[table] || {};
    const selectBuilder = mockQueryBuilder(config.queryResult || defaultResult);
    const insertBuilder = mockQueryBuilder(config.insertResult || defaultResult);
    const upsertBuilder = mockQueryBuilder(config.insertResult || defaultResult);

    return {
      select: selectBuilder.select,
      insert: insertBuilder.insert,
      upsert: upsertBuilder.upsert,
      // Allow access to underlying builders for assertions
      _selectBuilder: selectBuilder,
      _insertBuilder: insertBuilder,
    };
  });

  return {
    supabaseAdmin: {
      from: fromMock,
      storage: {
        from: jest.fn(() => ({
          upload: jest.fn(async () => ({ error: null })),
          download: jest.fn(async () => ({
            data: new Blob(['mock pdf content'], { type: 'application/pdf' }),
            error: null,
          })),
        })),
      },
    },
  };
}

/**
 * Creates a mock for Supabase that returns specific payment data.
 * Common pattern used across checkout, download, preview, and review tests.
 */
export function createPaymentMock(payments: any[] = [], error: any = null) {
  return {
    supabaseAdmin: {
      from: jest.fn((table: string) => {
        if (table === 'payments') {
          return {
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                eq: jest.fn(() => ({
                  order: jest.fn(() => ({
                    limit: jest.fn(async () => ({ data: payments, error })),
                  })),
                })),
              })),
            })),
          };
        }
        if (table === 'resumes') {
          return {
            select: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: jest.fn(async () => ({
                  data: payments.length > 0 ? {
                    storage_path: `user/resumes/${payments[0].resume_id}.pdf`,
                  } : null,
                  error: payments.length > 0 ? null : { message: 'Not found' },
                })),
              })),
            })),
            insert: jest.fn(() => ({
              select: jest.fn(() => ({
                single: jest.fn(async () => ({
                  data: { id: payments[0]?.resume_id || 'new-id' },
                  error: null,
                })),
              })),
            })),
          };
        }
        if (table === 'reviews') {
          return {
            insert: jest.fn(async () => ({ error: null })),
          };
        }
        return {};
      }),
      storage: {
        from: jest.fn(() => ({
          upload: jest.fn(async () => ({ error: null })),
          download: jest.fn(async () => ({
            data: new Blob(['mock content'], { type: 'application/pdf' }),
            error: null,
          })),
        })),
      },
    },
  };
}
