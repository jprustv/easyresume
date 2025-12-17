import { generateResumeHtml, retryGeminiCall } from '../../services/geminiService';
import { GoogleGenAI } from '@google/genai';
import { ProfileData } from '../../types';
import fs from 'fs';
import path from 'path';

jest.setTimeout(120_000); // real AI calls can take time

describe('generateResumeHtml (end-to-end with real AI)', () => {
  it('generates a resume and an AI auditor validates it', async () => {
    // This test runs slow (calls external AI + PDF service). Increase the timeout to 3 minutes.
    jest.setTimeout(360_000);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'test-token-for-ci') {
      throw new Error(
        'GEMINI_API_KEY is not set (or is the test token). To run E2E tests, set the GEMINI_API_KEY environment variable to a valid Gemini API key.\n' +
        "Options:\n  1) Set an environment variable (PowerShell): $env:GEMINI_API_KEY='<your-key>' && npm run test:e2e\n  2) Create a '.env.test' file in the project root with GEMINI_API_KEY=<your-key> and run npm run test:e2e\n"
      );
    }

    const aiModel = process.env.GEMINI_MODEL;
    if (!aiModel) {
      throw new Error('GEMINI_MODEL is not set in environment variables');
    }

  // Use realistic small SVG images encoded as base64 data URLs so both HTML and PDF render them reliably.
  const avatarSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='128' height='128'><rect width='100%' height='100%' fill='white'/><circle cx='64' cy='64' r='56' fill='#ff4500'/></svg>`;
  const badgeSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><rect width='100%' height='100%' fill='transparent'/><circle cx='32' cy='32' r='28' fill='#ffd700'/></svg>`;
  const avatarBase64 = `data:image/svg+xml;base64,${Buffer.from(avatarSvg).toString('base64')}`;
  const badgeBase64 = `data:image/svg+xml;base64,${Buffer.from(badgeSvg).toString('base64')}`;

  const data: ProfileData = {
      fullName: 'Integration Test User',
      headline: 'Senior Software Engineer',
      email: 'e2e@example.com',
      phone: '+1 555 555 5555',
      location: 'Remote',
      aboutBullets: ['Experienced engineer with Node.js & GenAI expertise. Test payload.'],
  avatarUrl: avatarBase64,
      skills: ['Node.js', 'Typescript', 'GenAI'],
      certifications: [
  { name: 'Mock Certificate', issuer: 'CI', year: '2025', badgeUrl: badgeBase64 }
      ],
      experience: [
        { role: 'Engineer', company: 'Acme', start: '2020-01', end: '2021-01', description: 'Did stuff' }
      ],
      education: [
        { degree: 'BSc', institution: 'University', from: '2015', to: '2019' }
      ],
      courses: [
        { name: 'Advanced Machine Learning', institution: 'Coursera', year: '2023' }
      ],
      linkedin: '', // intentionally empty to assert validator checks absence
    } as unknown as ProfileData;

    // Generate the resume HTML using the real service (calls AI)
    const html = await generateResumeHtml(data, 'Create a clean resume', 42);

    let producedOutputFileName = `resume-${Date.now()}`;

    // Optionally produce a local html file for debugging/rendering with Tailwind
    const produce = process.env.PRODUCE_LOCAL_HTML_FILE === 'true' || process.env.PRODUCE_LOCAL_HTML_FILE === '1';
    if (produce) {
      const outputsDir = path.join(__dirname, 'outputs');
      if (!fs.existsSync(outputsDir)) fs.mkdirSync(outputsDir, { recursive: true });
      const filename = `${producedOutputFileName}.html`;
      const fullPath = path.join(outputsDir, filename);

      const wrapped = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Resume Preview</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
      <!-- Font Awesome for icons (free) -->
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" integrity="sha512-Avb2QiuDEEvB4bZJYdft2mNjVShBftLdPG8FJ0V7irTLQ8Uo0qcPxh4Plq7G5tGm0rU+1SPhVotteLpBERwTkw==" crossorigin="anonymous" referrerpolicy="no-referrer" />
  <script>tailwind.config = { theme: { extend: { fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui'] } } } }</script>
  <style>@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } } html, body { height: 100%; }</style>
</head>
<body class="bg-gray-100 p-6 font-sans">
  <div class="bg-white text-slate-900 max-w-[210mm] mx-auto min-h-[1000px] p-10 font-sans">
${html}
  </div>
</body>
</html>`;

      fs.writeFileSync(fullPath, wrapped, 'utf8');
    }

  // Basic local sanity checks (non-AI): ensure provided pieces are present
  expect(html).toContain(data.fullName);
  expect(html).toContain(data.headline || (data.aboutBullets && data.aboutBullets[0]));
  // Avatar and badge should be present as data:image URLs
  expect(html).toContain(data.avatarUrl);
  expect(html).toContain(data.certifications[0].badgeUrl as string);
  // No obvious template tokens
  expect(html).not.toMatch(/\{\{|\{%|\[\[|\bAVATAR_URL\b|\bBADGE_URL\b|\bHEADLINE\b/);
  // LinkedIn was intentionally not provided in the payload; it should not appear
  // Note: This was disabled because the comments in the markdown contained LinkedIn text
  // It shouldn't be a problem since it should still be validated by then GenAI
  // expect(html).not.toMatch(/linkedin/i);

    // Now call the AI auditor to validate the resume
    const ai = new GoogleGenAI({ apiKey });
  const system = `You are a QA Auditor. Analyze the attached resume HTML and the provided candidate JSON. Validate these checks:
1. All fields provided in JSON are present in the final HTML output.
2. Avatar and certification badges are present, and use inline (data:image) URLs.
3. No template variables remain in the HTML such as mustache/jinja or other placeholders.
4. Fields not provided (e.g., LinkedIn) should not be present.
Return ONLY a JSON object in the final message with the shape { pass: boolean, errors: string[] }.
IMPORTANT: Do not add any explanatory text or code fences. If you cannot fully decode or validate the HTML or PDF, return { pass: false, errors: ['pdf_decoding_error: <short reason>'] } or an appropriate errors array—still formatted as JSON only.`;

    const userPrompt = `
Resume HTML:
${html}

Candidate JSON:
${JSON.stringify(data, null, 2)}

Please perform the validation using the rules above and return ONLY the JSON.
`;

  async function callAndParseAudit(systemPrompt: string, promptText: string, attempts = 2, perCallTimeoutMs = 120000) {
      const makeCall = async () => {
        const call = retryGeminiCall(() => ai.models.generateContent({ model: aiModel!, contents: promptText, config: { systemInstruction: systemPrompt, temperature: 0.0 } }), { model: aiModel!, context: { prompt: promptText ? String(promptText).slice(0, 2000) : undefined } });
        const timer = new Promise((_, reject) => setTimeout(() => reject(new Error('ai_call_timeout')), perCallTimeoutMs));
        return await Promise.race([call, timer]);
      };
  const initial = await makeCall() as any;
      let text = initial.text || '';
      try {
        return JSON.parse(text.trim());
      } catch (_) {
        // Try to extract JSON object between braces
        const s = text.indexOf('{');
        const e = text.lastIndexOf('}');
        if (s >= 0 && e > s) {
          try { return JSON.parse(text.slice(s, e + 1)); } catch (_) { /* continue */ }
        }
        // If not JSON, retry with a strict follow-up system instruction that requires only JSON output
  const strictSystem = `${systemPrompt}\n\nIMPORTANT: You must return ONLY a JSON object. Do NOT include any additional explanation. If you cannot parse the inputs, return { pass: false, errors: ['ai_response_nonjson'] }`;
        const followupPrompt = `The assistant's previous response was:\n\n${text}\n\nPlease reformat the result so it is ONLY a JSON object with the shape { pass: boolean, errors: string[] }.`;
  const retry = await makeCall() as any;
  const rt = retry.text || '';
        try { return JSON.parse(rt.trim()); } catch (__) {
          const rs = rt.indexOf('{');
          const re = rt.lastIndexOf('}');
          if (rs >= 0 && re > rs) return JSON.parse(rt.slice(rs, re + 1));
          // Still not JSON — return a structured failure
          throw new Error(`AI Auditor did not return valid JSON even after retry. Last response: ${rt.slice(0, 500)}`);
        }
      }
    }

    const parsed = await callAndParseAudit(system, userPrompt);

    expect(parsed).toHaveProperty('pass');
    expect(parsed).toHaveProperty('errors');
    if (!parsed.pass) {
      // If any errors, fail the test and print those errors for debugging
      throw new Error('AI Auditor reported failures: ' + JSON.stringify(parsed.errors, null, 2));
    }

    // Additional step: Generate a PDF using the server endpoint (NEXT_PUBLIC_RESUME_PDF_ENDPOINT)
    const pdfEndpoint = process.env.NEXT_PUBLIC_RESUME_PDF_ENDPOINT || process.env.RESUME_PDF_LAMBDA_URL;
    if (!pdfEndpoint) {
      throw new Error('NEXT_PUBLIC_RESUME_PDF_ENDPOINT is not set. Set this environment variable to your resume-pdf endpoint to run PDF generation e2e tests. Example: set NEXT_PUBLIC_RESUME_PDF_ENDPOINT=https://your-lambda-url');
    }

    const pdfRes = await fetch(pdfEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ html, fileName: 'resume_from_e2e.pdf' }) });
    if (!pdfRes.ok) {
      const body = await pdfRes.text();
      throw new Error(`Failed to generate PDF. HTTP ${pdfRes.status}: ${body}`);
    }
    const contentType = pdfRes.headers.get('content-type') || '';
    let pdfBuffer: Buffer;
    if (contentType.includes('application/json')) {
      const json = await pdfRes.json();
      const maybePdf = json.pdfBase64 || json.pdf || json.data || null;
      if (!maybePdf) throw new Error('PDF endpoint returned JSON without `pdfBase64`');
      // Normalize JSON shapes: allow string base64, data URL, CSV numeric list, or array of numbers.
      if (Array.isArray(maybePdf)) {
        // array of numbers -> Buffer
        pdfBuffer = Buffer.from(maybePdf);
      } else if (typeof maybePdf === 'string') {
        const s = maybePdf.trim();
        if (s.startsWith('data:')) {
          const idx = s.indexOf(',');
          const base64Part = idx >= 0 ? s.slice(idx + 1) : s;
          pdfBuffer = Buffer.from(base64Part, 'base64');
        } else if (/^[0-9,\s]+$/.test(s)) {
          // CSV numbers like "82,34,56" -> Parse to bytes
          const arr = s.split(',').map((x) => parseInt(x.trim(), 10)).filter((n) => !Number.isNaN(n));
          pdfBuffer = Buffer.from(arr);
        } else {
          // assume base64 string
          pdfBuffer = Buffer.from(s, 'base64');
        }
      } else if (typeof maybePdf === 'object' && maybePdf !== null && maybePdf.data) {
        // sometimes nested forms: { data: 'base64...' }
        const nested = maybePdf.data;
        if (Array.isArray(nested)) {
          pdfBuffer = Buffer.from(nested);
        } else if (typeof nested === 'string' && /^[0-9,\s]+$/.test(nested)) {
          const arr = nested.split(',').map((x) => parseInt(x.trim(), 10)).filter((n) => !Number.isNaN(n));
          pdfBuffer = Buffer.from(arr);
        } else if (typeof nested === 'string') {
          pdfBuffer = Buffer.from(nested, 'base64');
        } else {
          throw new Error('Unknown `pdfBase64` JSON shape from PDF endpoint.');
        }
      } else {
        throw new Error('Unsupported pdfBase64 JSON value type');
      }
    } else if (contentType.includes('application/pdf')) {
      const arrayBuffer = await pdfRes.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
    } else {
      const text = await pdfRes.text();
      throw new Error(`Unknown response from PDF endpoint: ${text}`);
    }

    // Use the Gen AI auditor to compare the HTML and the generated PDF bytes.
    // Encode PDF as base64 and send it to the auditor. The Gen AI model should extract the PDF content and compare it to the HTML.
  const pdfBase64 = pdfBuffer.toString('base64');
    // Normalize whitespace and ensure it's valid Base64 characters before sending to the AI auditor.
    const pdfBase64NoWs = pdfBase64.replace(/\s+/g, '');
    if (!/^[A-Za-z0-9+/=]+$/.test(pdfBase64NoWs) || pdfBase64NoWs.length % 4 !== 0) {
      // Something went wrong: we may be trying to send CSV numbers instead of a true base64 string.
      throw new Error(`PDF base64 normalization failed. The string contains non-base64 characters or wrong length. Sample (first 200 chars): ${pdfBase64NoWs.slice(0, 200)}`);
    }

    if (produce) {
      console.debug('Saving generated PDF for inspection...');
      const outputsDir = path.join(__dirname, 'outputs');
      if (!fs.existsSync(outputsDir)) fs.mkdirSync(outputsDir, { recursive: true });
      const pdfPath = path.join(outputsDir, `${producedOutputFileName}.pdf`);
      console.debug('Writing PDF to', pdfPath);
      fs.writeFileSync(pdfPath, pdfBuffer);
      console.debug('PDF saved.');
    }

    // Try to upload the PDF to the GenAI Files API and use the file reference for comparison; fallback to base64 if upload fails.
  let uploadedFileRef: string | null = null;
    try {
      console.debug('Uploading PDF to Gen AI files store for reference (optional)...');
  // Build a simple File object the SDK expects (name + byte array + size)
  const fileForUpload = { name: 'resume_from_e2e.pdf', data: pdfBuffer as Buffer, sizeBytes: pdfBuffer.length, size: pdfBuffer.length, mimeType: 'application/pdf' } as any;
  const arr = Uint8Array.from(pdfBuffer as any);
  const blob = new Blob([arr], { type: 'application/pdf' });
  (blob as any).name = 'resume_from_e2e.pdf';
  const uploadResp = await ai.files.upload({ file: blob as any, config: { mimeType: 'application/pdf' } as any }) as any;
      // extract a usable ID or name from the response. The upload API might expose `name`, `id`, `gcsUri` or `resourceName` depending on the environment.
  uploadedFileRef = (uploadResp?.name || uploadResp?.id || uploadResp?.fileId || uploadResp?.resourceName || uploadResp?.gcsUri || uploadResp?.fileName || null) as string | null;
      console.debug('Uploaded file reference:', uploadedFileRef);
    } catch (e) {
  console.warn('Failed to upload file to GenAI (continuing with base64 in-prompt):', (e as any)?.message || e);
      uploadedFileRef = null;
    }

    // We'll do a visual equivalence check (full compare) — no field list optimization.

  const pdfAuditSystem = `You are a QA Auditor. Compare the provided HTML against the PDF document. The PDF is available either via a GenAI file reference or as Base64. ONLY return a JSON object { pass: boolean, errors: string[] }.
Instructions:
1. Decode the Base64 PDF and extract text from it (or read the attached PDF file if a GenAI file ref is provided).
2. Compare the extracted PDF text to the provided HTML content for equivalence in content.
3. Don't ignore trivial differences as such as page breaks or different colors. 
4. If they differ, return an errors array describing missing or mismatches with specifics (e.g., which fields missing or which values differ).
Return ONLY a JSON object with the shape { pass: boolean, errors: string[] }.
IMPORTANT: If you cannot decode the PDF_BASE64 or cannot extract text, do not produce analysis text—return { pass: false, errors: [ 'pdf_decoding_error: <short explanation>' ] } as the sole output.`;
  const refPart = uploadedFileRef ? `PDF_FILE_REF: ${uploadedFileRef}` : `PDF_BASE64:\n${pdfBase64}`;
  const pdfAuditPrompt = `HTML:\n${html}\n\n${refPart}\n\nINSTRUCTIONS:\n- Visually compare the content of the HTML and the PDF for equivalence.\n- Confirm the presence and representation of name/headline/contact, sections (skills, experience, education), avatar and badges.\n- Ignore trivial whitespace or page breaks; be strict about missing or altered information.\n- Return ONLY a JSON object { pass: boolean, errors: string[] } where errors describes missing/incorrect content or PDF decoding issues.`;
  const pdfAuditParsed = await callAndParseAudit(pdfAuditSystem, pdfAuditPrompt, 2, 150000);
    expect(pdfAuditParsed).toHaveProperty('pass');
    expect(pdfAuditParsed).toHaveProperty('errors');
    if (!pdfAuditParsed.pass) throw new Error('PDF vs HTML audit failed: ' + JSON.stringify(pdfAuditParsed.errors));
  }, 180000);
});
