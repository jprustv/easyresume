/** @jest-environment jsdom */

import { downloadFromApi, DownloadError } from '../../lib/download';

// --------------- DOM helpers ---------------

let appendedAnchors: HTMLAnchorElement[] = [];
let clickedHrefs: string[] = [];
let revokedUrls: string[] = [];

beforeEach(() => {
  appendedAnchors = [];
  clickedHrefs = [];
  revokedUrls = [];

  // JSDOM doesn't provide these — define stubs so jest.spyOn can wrap them
  if (!URL.createObjectURL) (URL as any).createObjectURL = () => '';
  if (!URL.revokeObjectURL) (URL as any).revokeObjectURL = () => {};
  if (!globalThis.fetch) (globalThis as any).fetch = () => Promise.resolve();

  jest.spyOn(document.body, 'appendChild').mockImplementation((node) => {
    appendedAnchors.push(node as HTMLAnchorElement);
    return node;
  });
  jest.spyOn(document.body, 'removeChild').mockImplementation((node) => node);
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:http://localhost/fake');
  jest.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
    revokedUrls.push(url);
  });
  // Spy on anchor click
  jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clickedHrefs.push(this.href || this.getAttribute('href') || '');
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

// --------------- Helpers ---------------

/** Create a mock fetch Response for blob (no Content-Length, no streaming) */
function mockBlobResponse(blob: Blob, contentType = 'application/pdf') {
  return {
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': contentType }),
    body: null,
    blob: async () => blob,
    text: async () => '',
    json: async () => ({}),
  } as unknown as Response;
}

/** Create a mock fetch Response for streaming with Content-Length */
function mockStreamingResponse(chunks: Uint8Array[], contentType = 'application/pdf') {
  const totalLen = chunks.reduce((a, c) => a + c.length, 0);
  let chunkIndex = 0;
  const reader = {
    read: jest.fn(async () => {
      if (chunkIndex >= chunks.length) return { done: true, value: undefined };
      const value = chunks[chunkIndex++];
      return { done: false, value };
    }),
  };
  return {
    ok: true,
    status: 200,
    headers: new Headers({
      'content-type': contentType,
      'content-length': String(totalLen),
    }),
    body: { getReader: () => reader },
    blob: async () => new Blob(chunks, { type: contentType }),
  } as unknown as Response;
}

/** Create a JSON base64 response */
function mockBase64JsonResponse(base64: string) {
  return {
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    body: null,
    json: async () => ({ pdfBase64: base64 }),
    blob: async () => new Blob(),
  } as unknown as Response;
}

// ======================================================================
// TESTS
// ======================================================================

describe('DownloadError', () => {
  it('extends Error with an optional status', () => {
    const err = new DownloadError('fail', 403);
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(DownloadError);
    expect(err.message).toBe('fail');
    expect(err.status).toBe(403);
  });

  it('works without a status', () => {
    const err = new DownloadError('nope');
    expect(err.status).toBeUndefined();
    expect(err.message).toBe('nope');
  });
});

describe('downloadFromApi', () => {
  // ---------- Blob fallback path (no Content-Length, no streaming) ----------

  it('downloads a blob and triggers a file download', async () => {
    const pdfBlob = new Blob(['%PDF-1.4 content'], { type: 'application/pdf' });
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(mockBlobResponse(pdfBlob));

    await downloadFromApi('/api/download?id=123', 'resume.pdf');

    expect(globalThis.fetch).toHaveBeenCalledWith('/api/download?id=123');
    expect(URL.createObjectURL).toHaveBeenCalled();
    // Anchor was created, clicked, and removed
    expect(appendedAnchors.length).toBe(1);
    expect(appendedAnchors[0].download).toBe('resume.pdf');
    expect(revokedUrls).toContain('blob:http://localhost/fake');
  });

  it('uses default filename when none provided', async () => {
    const pdfBlob = new Blob(['data'], { type: 'application/pdf' });
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(mockBlobResponse(pdfBlob));

    await downloadFromApi('/api/download');

    expect(appendedAnchors[0].download).toBe('download.pdf');
  });

  // ---------- Streaming path (Content-Length present) ----------

  it('streams chunks and reports progress via onProgress', async () => {
    const chunk1 = new Uint8Array([1, 2, 3, 4, 5]);
    const chunk2 = new Uint8Array([6, 7, 8, 9, 10]);
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(mockStreamingResponse([chunk1, chunk2]));

    const progressValues: number[] = [];
    await downloadFromApi('/api/download', 'resume.pdf', (p) => progressValues.push(p));

    // Two chunks of 5 bytes each, total 10
    // After chunk1: 50%, after chunk2: 100%
    expect(progressValues).toEqual([50, 100]);
    // Still triggers the download anchor
    expect(appendedAnchors.length).toBe(1);
  });

  it('handles a single chunk streaming response', async () => {
    const chunk = new Uint8Array([1, 2, 3]);
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(mockStreamingResponse([chunk]));

    const progressValues: number[] = [];
    await downloadFromApi('/api/download', 'resume.pdf', (p) => progressValues.push(p));

    expect(progressValues).toEqual([100]);
  });

  // ---------- JSON base64 fallback path ----------

  it('handles JSON response with pdfBase64 field', async () => {
    // "Hello" in base64
    const base64 = btoa('Hello PDF content');
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(mockBase64JsonResponse(base64));

    await downloadFromApi('/api/download', 'resume.pdf');

    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(appendedAnchors.length).toBe(1);
    expect(appendedAnchors[0].download).toBe('resume.pdf');
  });

  it('throws when JSON response is missing pdfBase64', async () => {
    const badResponse = {
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      body: null,
      json: async () => ({ someOtherField: 'data' }),
    } as unknown as Response;
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(badResponse);

    await expect(downloadFromApi('/api/download')).rejects.toThrow('Missing pdfBase64');
  });

  // ---------- Error handling ----------

  it('throws DownloadError with status for non-ok responses', async () => {
    const errorResponse = {
      ok: false,
      status: 403,
      headers: new Headers(),
      text: async () => 'Payment required',
    } as unknown as Response;
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(errorResponse);

    try {
      await downloadFromApi('/api/download');
      fail('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(DownloadError);
      expect((err as DownloadError).message).toBe('Payment required');
      expect((err as DownloadError).status).toBe(403);
    }
  });

  it('uses fallback message when error body is empty', async () => {
    const errorResponse = {
      ok: false,
      status: 500,
      headers: new Headers(),
      text: async () => '',
    } as unknown as Response;
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(errorResponse);

    try {
      await downloadFromApi('/api/download');
      fail('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(DownloadError);
      expect((err as DownloadError).message).toBe('Download failed with code 500');
      expect((err as DownloadError).status).toBe(500);
    }
  });

  it('handles text() throwing when reading error body', async () => {
    const errorResponse = {
      ok: false,
      status: 502,
      headers: new Headers(),
      text: async () => { throw new Error('stream locked'); },
    } as unknown as Response;
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(errorResponse);

    try {
      await downloadFromApi('/api/download');
      fail('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(DownloadError);
      expect((err as DownloadError).message).toBe('Download failed with code 502');
    }
  });

  it('propagates network fetch error', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(downloadFromApi('/api/download')).rejects.toThrow('Failed to fetch');
  });
});
