export class DownloadError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

export async function downloadFromApi(
  url: string,
  filename = 'download.pdf',
  onProgress?: (p: number) => void
): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) {
    let msg = `Download failed with code ${res.status}`;
    try {
      const txt = await res.text();
      msg = txt || msg;
    } catch (_) {}
    throw new DownloadError(msg, res.status);
  }

  const contentType = res.headers.get('content-type') || '';
  const mediaType = contentType.split(';')[0].trim().toLowerCase();

  // If response is JSON fallback with base64, parse it first
  if (mediaType === 'application/json') {
    const json = await res.json();
    const base64 = json?.pdfBase64;
    if (!base64) throw new Error('Missing pdfBase64 in JSON response');
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    triggerDownload(blob, filename);
    return;
  }

  // If response stream is available and has a Content-Length, stream with progress
  const contentLength = res.headers.get('content-length');
  if (res.body && contentLength) {
    const total = parseInt(contentLength, 10);
    const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.length;
        if (onProgress) onProgress(Math.round((received / total) * 100));
      }
    }

  // Convert typed arrays to ArrayBuffer for the Blob constructor (avoids SharedArrayBuffer issues)
  const buffers = chunks.map((c) => c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength));
  const blob = new Blob(buffers as any, { type: 'application/pdf' });
    triggerDownload(blob, filename);
    return;
  }

  // Fallback: just blob
  const blob = await res.blob();
  triggerDownload(blob, filename);
}

function triggerDownload(blob: Blob, filename = 'download.pdf') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default downloadFromApi;
