import { NextRequest, NextResponse } from 'next/server';
import { isLocalMode } from '@/lib/userTier';

/**
 * Local PDF renderer: the self-hosted replacement for the AWS Lambda in
 * lambda/resume-pdf-generator. It renders the resume HTML with Playwright's
 * Chromium and returns a single tall page sized to the content, the same as
 * the Lambda.
 *
 * It only works when LOCAL_MODE=true: an HTML-to-PDF endpoint on a public
 * server can be abused to make the server fetch arbitrary URLs.
 *
 * One-time setup: `npx playwright install chromium`.
 */
export const runtime = 'nodejs';

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const PX_PER_INCH = 96;

function createFullHtmlDocument(innerHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Resume PDF</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      html, body { margin: 0; padding: 0; }
      body { background: #ffffff; }
      #resume-root {
        max-width: 850px;
        margin: 0 auto;
      }
    </style>
  </head>
  <body>
    <div id="resume-root" class="bg-white">${innerHtml}</div>
  </body>
</html>`;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9-_.]/g, '_') || 'resume.pdf';
}

export async function POST(req: NextRequest) {
  if (!isLocalMode()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  let body: { html?: unknown; fileName?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { html, fileName } = body;
  if (typeof html !== 'string' || !html) {
    return NextResponse.json({ error: 'Missing `html` in request body' }, { status: 400 });
  }
  if (Buffer.byteLength(html, 'utf8') > MAX_HTML_BYTES) {
    return NextResponse.json({ error: 'HTML too large' }, { status: 413 });
  }

  let chromium: typeof import('playwright').chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    return NextResponse.json(
      { error: 'Playwright is not installed. Run `npm install` and `npx playwright install chromium`.' },
      { status: 500 },
    );
  }

  let browser;
  try {
    browser = await chromium.launch();
  } catch (err) {
    console.error('[pdf] Failed to launch Chromium', err);
    return NextResponse.json(
      { error: 'Could not launch Chromium. Run `npx playwright install chromium` once.' },
      { status: 500 },
    );
  }

  try {
    const page = await browser.newPage();
    await page.setContent(createFullHtmlDocument(html), { waitUntil: 'networkidle' });

    // Measure the resume root so the PDF is a single page of the right size.
    const { width, height } = await page.$eval('#resume-root', (el) => {
      const r = el.getBoundingClientRect();
      return { width: r.width, height: r.height };
    });

    const pdf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: false,
      width: `${width / PX_PER_INCH}in`,
      height: `${height / PX_PER_INCH}in`,
      pageRanges: '1',
    });

    const safeName = sanitizeFileName(typeof fileName === 'string' ? fileName : 'resume.pdf');
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[pdf] Failed to generate PDF', err);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  } finally {
    await browser.close();
  }
}
