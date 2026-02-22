/**
 * Factory for creating mocked NextRequest and NextResponse objects.
 *
 * Usage:
 *   import { createMockRequest } from '../helpers/mockNextRequest';
 *   const req = createMockRequest({ method: 'POST', body: { userId: '123' } });
 */
import { NextRequest } from 'next/server';

interface MockRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: Record<string, any>;
  searchParams?: Record<string, string>;
  headers?: Record<string, string>;
  text?: string;
  formData?: FormData;
}

/**
 * Creates a minimal mock NextRequest suitable for testing API route handlers.
 */
export function createMockRequest(options: MockRequestOptions = {}): NextRequest {
  const { method = 'GET', body, searchParams = {}, headers = {}, text, formData } = options;

  const url = new URL('http://localhost:3000/api/test');
  for (const [key, value] of Object.entries(searchParams)) {
    url.searchParams.set(key, value);
  }

  const mock = {
    method,
    url: url.toString(),
    nextUrl: url,
    headers: new Headers(headers),
    json: body ? async () => body : async () => { throw new Error('No body'); },
    text: text !== undefined ? async () => text : async () => JSON.stringify(body || {}),
    formData: formData ? async () => formData : undefined,
  } as unknown as NextRequest;

  return mock;
}

/**
 * Standard mock for NextResponse.json used in jest.mock('next/server').
 * Returns a plain object with body and status for easy assertions.
 */
export function createMockNextResponse() {
  return {
    NextResponse: {
      json: jest.fn((body: any, opts?: { status?: number }) => ({
        body,
        status: opts?.status ?? 200,
      })),
    },
  };
}
