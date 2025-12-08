import { generateResumeHtml } from '../../services/geminiService';
import { GoogleGenAI } from '@google/genai';
import { ProfileData } from '../../types';
import fs from 'fs';
import path from 'path';

jest.setTimeout(120_000); // real AI calls can take time

describe('generateResumeHtml (end-to-end with real AI)', () => {
  it('generates a resume and an AI auditor validates it', async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'test-token-for-ci') {
      throw new Error(
        'GEMINI_API_KEY is not set (or is the test token). To run E2E tests, set the GEMINI_API_KEY environment variable to a valid Gemini API key.\n' +
        "Options:\n  1) Set an environment variable (PowerShell): $env:GEMINI_API_KEY='<your-key>' && npm run test:e2e\n  2) Create a '.env.test' file in the project root with GEMINI_API_KEY=<your-key> and run npm run test:e2e\n"
      );
    }

    const data: ProfileData = {
      fullName: 'Integration Test User',
      headline: 'Senior Software Engineer',
      email: 'e2e@example.com',
      phone: '+1 555 555 5555',
      location: 'Remote',
      about: 'Experienced engineer with Node.js & GenAI expertise. Test payload.',
      avatarUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQI12P4z8DwHwAFiAKbH+m8WwAAAABJRU5ErkJggg==',
      skills: ['Node.js', 'Typescript', 'GenAI'],
      certifications: [
        { name: 'Mock Certificate', issuer: 'CI', year: '2025', badgeUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQI12P4z8DwHwAFiAKbH+m8WwAAAABJRU5ErkJggg==' }
      ],
      experience: [
        { role: 'Engineer', company: 'Acme', start: '2020-01', end: '2021-01', description: 'Did stuff' }
      ],
      education: [
        { degree: 'BSc', institution: 'University', from: '2015', to: '2019' }
      ],
      linkedin: '', // intentionally empty to assert validator checks absence
    } as unknown as ProfileData;

    // Generate the resume HTML using the real service (calls AI)
    const html = await generateResumeHtml(data, 'Create a clean resume', 42);

    // Optionally produce a local html file for debugging/rendering with Tailwind
    const produce = process.env.PRODUCE_LOCAL_HTML_FILE === 'true' || process.env.PRODUCE_LOCAL_HTML_FILE === '1';
    if (produce) {
      const outputsDir = path.join(__dirname, 'outputs');
      if (!fs.existsSync(outputsDir)) fs.mkdirSync(outputsDir, { recursive: true });
      const filename = `resume-${Date.now()}.html`;
      const fullPath = path.join(outputsDir, filename);

      const wrapped = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Resume Preview</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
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
  expect(html).toContain(data.headline || data.about);
  // Avatar and badge should be present as data:image URLs
  expect(html).toContain(data.avatarUrl);
  expect(html).toContain(data.certifications[0].badgeUrl as string);
  // No obvious template tokens
  expect(html).not.toMatch(/\{\{|\{%|\[\[|\bAVATAR_URL\b|\bBADGE_URL\b|\bHEADLINE\b/);
  // LinkedIn was intentionally not provided in the payload; it should not appear
  expect(html).not.toMatch(/linkedin/i);

    // Now call the AI auditor to validate the resume
    const ai = new GoogleGenAI({ apiKey });
    const system = `You are a QA Auditor. Analyze the attached resume HTML and the provided candidate JSON. Validate these checks:
1. All fields provided in JSON are present in the final HTML output.
2. Avatar and certification badges are present, and use inline (data:image) URLs.
3. No template variables remain in the HTML such as mustache/jinja or other placeholders.
4. Fields not provided (e.g., LinkedIn) should not be present.
Return ONLY a JSON object in the final message with the shape { pass: boolean, errors: string[] }.`;

    const userPrompt = `
Resume HTML:
${html}

Candidate JSON:
${JSON.stringify(data, null, 2)}

Please perform the validation using the rules above and return ONLY the JSON.
`;

    const res = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userPrompt,
      config: { systemInstruction: system, temperature: 0.0 },
    });

    const text = res.text || '';
    let parsed;
    try {
      // Extract JSON object from the response text if it's wrapped
      const json = text.trim();
      parsed = JSON.parse(json);
    } catch (e) {
      // If AI returns extraneous text, try to extract JSON between first { and last }
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          parsed = JSON.parse(text.slice(start, end + 1));
        } catch (ee) {
          throw new Error(`AI Auditor did not return valid JSON: ${text}`);
        }
      } else {
        throw new Error(`AI Auditor response did not contain JSON: ${text}`);
      }
    }

    expect(parsed).toHaveProperty('pass');
    expect(parsed).toHaveProperty('errors');
    if (!parsed.pass) {
      // If any errors, fail the test and print those errors for debugging
      throw new Error('AI Auditor reported failures: ' + JSON.stringify(parsed.errors, null, 2));
    }
  });
});
