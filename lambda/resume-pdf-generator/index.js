const chromium = require("@sparticuz/chromium");
const puppeteer = require("puppeteer-core");

/**
 * AWS Lambda handler for generating a single-page tall PDF from HTML.
 *
 * Expected event (API Gateway HTTP/REST):
 * - method: POST
 * - body: JSON string { html: string, fileName?: string }
 */
exports.handler = async (event) => {
  try {
    console.debug("Incoming event:", JSON.stringify(event));

    // CORS: only allow known origins
    const ALLOWED_ORIGINS = [
      'https://easyresume.app',
      'https://www.easyresume.app',
      'https://dev.easyresume.app',
      'https://www.dev.easyresume.app',
      'http://localhost:3000',
      'http://localhost:3001',
    ];
    const requestOrigin = event && event.headers && (event.headers.origin || event.headers.Origin);
    const allowedOrigin = ALLOWED_ORIGINS.includes(requestOrigin) ? requestOrigin : ALLOWED_ORIGINS[0];
    const CORS_HEADERS = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'OPTIONS,POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Credentials': 'false',
    };

    // Handle preflight OPTIONS early. API Gateway may send OPTIONS preflight to check CORS.
    const method = (event && event.requestContext && event.requestContext.http && event.requestContext.http.method) || event.httpMethod || event.method;
    if (method && method.toUpperCase() === 'OPTIONS') {
      return {
        statusCode: 204,
        headers: CORS_HEADERS,
        body: '',
      };
    }

    // Support both direct invocation (event is already the body)
    // and API Gateway invocation (event.body is a JSON string).
    let rawBody = event && Object.prototype.hasOwnProperty.call(event, "body")
      ? event.body
      : event;

    if (rawBody == null) {
      rawBody = {};
    }

    console.debug("Parsing rawBody", typeof rawBody);
    let body;
    if (typeof rawBody === "string") {
      try {
        body = JSON.parse(rawBody);
      } catch (parseErr) {
        console.error("Failed to JSON.parse rawBody", parseErr, "rawBody:", rawBody);
        return {
          statusCode: 400,
          headers: { "Content-Type": "text/plain", ...CORS_HEADERS },
          body: `Invalid JSON body: ${parseErr && parseErr.message ? parseErr.message : "unknown"} | rawBody preview: ${
            rawBody && rawBody.length > 500 ? rawBody.slice(0, 500) + "..." : rawBody
          }`,
        };
      }
    } else {
      body = rawBody;
    }
  console.debug("Parsed body (ok)");
    const { html, fileName } = body || {};

    if (!html || typeof html !== "string") {
      console.error("Missing `html` in request body. Parsed body:", body);
      return {
        statusCode: 400,
        headers: { "Content-Type": "text/plain", ...CORS_HEADERS },
        body: "Missing `html` in request body",
      };
    }

  const executablePath = await chromium.executablePath();

  const browser = await puppeteer.launch({
    args: chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath,
    headless: chromium.headless,
  });

    try {
      const page = await browser.newPage();

      const fullHtml = createFullHtmlDocument(html);

  // Set HTML content and wait for network to settle.
  await page.setContent(fullHtml, {
        waitUntil: ["networkidle0", "domcontentloaded"],
      });

  // Measure the resume root so we can render a single page PDF of correct size.
  const { width, height } = await getContentDimensions(page, "#resume-root");

      const PX_PER_INCH = 96;
      const pdfWidthIn = width / PX_PER_INCH;
      const pdfHeightIn = height / PX_PER_INCH;

  // Generate the PDF buffer
  const pdfBuffer = await page.pdf({
        printBackground: true,
        preferCSSPageSize: false,
        width: `${pdfWidthIn}in`,
        height: `${pdfHeightIn}in`,
        pageRanges: "1",
      });

      const filenameSafe = sanitizeFileName(fileName || "resume.pdf");
      console.debug("PDF length", pdfBuffer && pdfBuffer.length);

      // Return as JSON fallback with base64 payload. This avoids API Gateway binary mapping
      // issues for HTTP APIs that sometimes convert 200 -> 500 for binary responses.
      const jsonResponse = {
        fileName: filenameSafe,
        pdfBase64: pdfBuffer.toString('base64'),
      };
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...CORS_HEADERS,
          'Cache-Control': 'no-store',
        },
        body: JSON.stringify(jsonResponse),
        isBase64Encoded: false,
      };
    } finally {
      await browser.close();
    }
    } catch (err) {
    console.error("Error generating PDF", err && err.message ? err.message : err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "text/plain", ...CORS_HEADERS },
      body: `Failed to generate PDF: ${err && err.message ? err.message : 'Unknown error'}`,
    };
  }
};

function createFullHtmlDocument(innerHtml) {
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

function sanitizeFileName(name) {
  return name.replace(/[^a-zA-Z0-9-_.]/g, "_") || "resume.pdf";
}

async function getContentDimensions(page, selector) {
  const rect = await page.$eval(
    selector,
    (el) => {
      const r = el.getBoundingClientRect();
      return { width: r.width, height: r.height };
    }
  );
  return rect;
}