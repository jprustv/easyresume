import { GoogleGenAI } from "@google/genai";
import * as Sentry from '@sentry/nextjs';
import { ProfileData, Certification, ResumeContent, CoverLetterContent } from "../types";

const apiKey = process.env.GEMINI_API_KEY;
const aiModel = process.env.GEMINI_MODEL;

if (!apiKey) {
  Sentry.captureException(new Error("GEMINI_API_KEY is not set in environment variables"));
  void Sentry.flush(2000);
  throw new Error("GEMINI_API_KEY is not set in environment variables");
}

if (!aiModel) {
  throw new Error('GEMINI_MODEL is not set in environment variables');
}

const ai = new GoogleGenAI({ apiKey });

// Retry wrapper for Gemini API calls. Attempts up to `maxAttempts` with
// exponential backoff delays (baseDelayMs * 2^(attempt-1)). Logs each retry
// and the final failure to Sentry with context.
export async function retryGeminiCall<T>(fn: (modelOverride?: string) => Promise<T>, opts?: { maxAttempts?: number; baseDelayMs?: number; model?: string; context?: Record<string, unknown>; }) : Promise<T> {
  const maxAttempts = opts?.maxAttempts ?? 3; // total tries
  const baseDelayMs = opts?.baseDelayMs ?? 500; // initial delay in ms
  const model = opts?.model;
  const context = opts?.context;
  const fallbackModel = process.env.GEMINI_MODEL_FALLBACK;

  let attempt = 0;
  let lastErr: unknown;
  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      console.debug("Retrying Gemini call, attempt:", attempt);
      // Use fallback model on the final attempt if configured
      const modelToUse = (attempt === maxAttempts && fallbackModel) ? fallbackModel : model;
      if (modelToUse === fallbackModel) console.debug('Using fallback Gemini model for final attempt:', fallbackModel);
      const res = await fn(modelToUse);
      return res;
    } catch (err) {
      lastErr = err;
      // Determine whether this error should be retried.
      // We will retry for 503 Module Overloaded or other 5xx responses.
      const errStr = String((err as any)?.message ?? err);
      const status = (err as any)?.status || (err as any)?.statusCode || (err as any)?.code;
      const is503 = status === 503 || /503/.test(String(status));
      const isModuleOverloaded = /module\s*overload/i.test(errStr) || /module\s*overloaded/i.test(errStr);
      const isServerErr = typeof status === 'number' && status >= 500 && status < 600;

      const shouldRetry = is503 || isModuleOverloaded || isServerErr;

      console.debug('Error during Gemini call. Should retry?', shouldRetry, 'Attempt:', attempt, 'Error:', errStr);
      
      // Log retry attempt to Sentry
      Sentry.withScope((scope) => {
        scope.setTag('service', 'geminiService');
        scope.setTag('retryAttempt', String(attempt));
        const modelUsed = (attempt === maxAttempts && fallbackModel) ? fallbackModel : model;
        if (modelUsed) scope.setExtra('model', modelUsed);
        if (context && typeof context === 'object') {
          try {
            const ctx = { ...(context as Record<string, unknown>) };
            if (typeof (ctx as any).prompt === 'string') (ctx as any).prompt = (ctx as any).prompt as string;
            scope.setExtra('context', ctx);
          } catch { /* ignore */ }
        }
        scope.setExtra('error', errStr);
        if (shouldRetry && attempt < maxAttempts) {
          scope.setLevel('warning');
          Sentry.captureMessage(`Gemini call failed (attempt ${attempt}) - retrying`, 'warning');
        } else {
          scope.setLevel('error');
          Sentry.captureException(err as Error);
        }
      });

      if (!shouldRetry || attempt >= maxAttempts) {
        // No more retries or not retryable: throw
        throw err;
      }

      // Exponential backoff delay
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  // If exit loop, rethrow last error
  throw lastErr;
}

// NOTE: `findCertificationBadge` server-side AI-based badge search was removed.
// Badge lookup is no longer supported on the server. The UI now supports a
// client-side upload which places the badge image as a Data URL into the
// `cert.badgeUrl` field (similar to `avatarUrl`) so the resume generator can
// render inline images without requiring a server-side upload step.

export const generateResumeHtml = async (
  data: ProfileData, 
  userInstructions: string = "",
  seed: number = 42,
  jobDescription?: string
): Promise<string> => {
  
  const AVATAR_PLACEHOLDER = "[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]";
  const BADGE_PLACEHOLDER_PREFIX = "[[BADGE_IMAGE_"; // will append index and ]]

  const hasAvatar = !!data.avatarUrl && data.avatarUrl.length > 0;

  // Helper to validate that a string looks like an inline image data URL.
  const isValidImageDataUrl = (v?: string | null) => {
    if (!v || typeof v !== 'string') return false;
    // Basic data URL pattern for images; accept many image mime types.
    const match = v.match(/^data:image\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/=\n\r]+)$/i);
    if (!match) return false;
    const base64 = match[1].replace(/\s+/g, '');
    // Arbitrary limit: avoid huge images (≈1.5MB base64) to keep prompts small.
    if (base64.length > 1_500_000) return false;
    return true;
  };

  // Build certification placeholders map and sanitize data that we send to Gemini:
  const badgePlaceholderMap: Record<string, string> = {};
  const certs: Certification[] = (data.certifications || []).map((cert, idx) => {
    const newCert = { ...cert };
    if (cert.badgeUrl && isValidImageDataUrl(cert.badgeUrl)) {
      const ph = `${BADGE_PLACEHOLDER_PREFIX}${idx}]]`;
      badgePlaceholderMap[ph] = cert.badgeUrl;
      newCert.badgeUrl = ph;
    } else if (cert.badgeUrl) {
      // Invalid value - strip it out so Gemini doesn't attempt to embed it.
      console.warn(`Invalid badge data URL detected for certification index ${idx}; dropping it from the prompt.`);
      newCert.badgeUrl = "";
    }
    return newCert;
  });

  const dataForPrompt = {
    ...data,
    avatarUrl: hasAvatar && isValidImageDataUrl(data.avatarUrl) ? AVATAR_PLACEHOLDER : "",
    certifications: certs,
  };

  const systemInstruction = `
    You are a world-class typographic designer specializing in digital resumes.
    
    CRITICAL OUTPUT RULES:
    1. POPULATE DATA: Use the provided JSON data to populate the resume. NO placeholders.
      1.1. Use a low level of creativity to improve the text slightly for better readability and professionalism, but DO NOT invent any facts or details not present in the data.
    2. RAW HTML: Return ONLY valid HTML code inside a main container <div>. NO markdown, NO <html>/<body> tags.
    3. SINGLE PAGE: Design as a continuous vertical scroll. NO page breaks.
    4. STYLE: Use Tailwind CSS. 
    5. BACKGROUND: The main container MUST have 'bg-white' and 'text-slate-900'.
    6. ICONS: Use Font Awesome (free) classes for icons (e.g., 
     <i class="fa-solid fa-envelope"></i>) for email/phone/location,] 
     and DO NOT use typographic ligatures or emoji (e.g., ✉, 📞, 📍) 
     as icons. Avoid inline emoji or glyph ligatures for iconography 
     as they do not render reliably in headless PDF rendering. 
     Prefer to use font-awesome icons than not using icons at all.
    7. NEVER let template constructs like {{...}} or {% ... %} or {{{...}}} or {{#unless appear in the final output.
     7.1 The only exceptions are:
      - ${AVATAR_PLACEHOLDER} for avatar image src attribute, because this is going to be replaced by a post-processing function.
      - ${BADGE_PLACEHOLDER_PREFIX}<index>]] for certification badge image src attributes, because these are going to be replaced by a post-processing function.
    8. NEVER let raw data URLs appear in the output HTML. Ex: data:image/webp;base64,UklGRhIYAABXRUJQVlA4... 
     8.1. Data URLs are only allowed if they are in a <img> tag's src attribute.
    
    Field specifics:
    - aboutBullets: 
      - If present, use the bullets as short facts to generate a concise "About Me" section. 
      - Don't simply copy the bullet points.
    - experience[].bullets:
      -  If present, use these as information to create the experience descriptions. 
      - You can be creative with wording, but keep professional. 
      - Don't simply copy the bullet points.
      - You can use bullet points if you see it is appropriate for the layout, but prefer creating a consise paragraph description instead.

    Layout constraints:
    - Width: Fixed to roughly 210mm (using max-w-[210mm] or w-full).
    - Height: Automatic (h-auto).
    - Padding: Generous (p-8 or p-10).

    Also, make sure to:
    1. Never let an img tag without a valid src appear in the output. 
     If no avatar or badge is provided, do NOT render an img tag for it.
    2. NOT use mustache or jinja or any template tokens, with the exception of avatar and badge placeholders and only if they are exactly like stated in CRITICAL RULE 7.1.
    3. If an AVATAR URL is provided, you MUST add the avatar in the resume using the provided placeholder.
    4. If BADGE URLs are provided, you MUST add them in the resume using the provided placeholders.
  `;

  const prompt = `
    GENERATE A RESUME FOR:
    ${JSON.stringify(dataForPrompt, null, 2)}

    USER REQUEST: 
    ${userInstructions ? userInstructions : "Clean, modern, minimal layout. Name prominent at top."}

    INSTRUCTIONS:
  - Avatar: Use <img src="${AVATAR_PLACEHOLDER}" class="w-24 h-24 object-cover rounded-full border-2 border-slate-200" /> if placeholder exists.
    - Icons: For visual icons (email, phone, location, linkedin, toolkit), 
    use Font Awesome free classes instead of using emoji/ligature glyphs. 
    Example: <i class="fa-solid fa-envelope"></i>.
    - Contact Info and Age:
      - Display age, email, phone, location, LinkedIn, and Portfolio prominently near the top ONLY if the corresponding value in the JSON is non-empty.
      - If any of these fields is missing, null, or an empty string, do NOT render its icon, label, or placeholder at all.
      - Do NOT invent or guess any missing contact information.
    - Badges: If 'badgeUrl' exists, show as 32x32px icon next to cert name.
      IMPORTANT: Use placeholders, not raw data urls or external URLs. Use the
      exact placeholder tokens the server has provided. For the avatar use
      ${AVATAR_PLACEHOLDER}. For badges the server has computed tokens of the
      form ${BADGE_PLACEHOLDER_PREFIX}<index>]]. Example: [[BADGE_IMAGE_0]]
    - Colors: Professional slate/gray/blue text on WHITE background.
    - Typography: Sans-serif.
    - Structure: Use <div class="bg-white text-slate-900 w-full min-h-[1000px] p-10 font-sans"> as the wrapper.
  `;

  try {
    const response = await retryGeminiCall((modelOverride) => ai.models.generateContent({
      model: modelOverride || aiModel,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
        seed: seed,
      }
    }), { model: aiModel, context: { prompt: prompt ? String(prompt).slice(0, 2000) : undefined } });

    console.debug("Gemini response received for resume generation:");
    console.debug(response.text);

    if (response.text?.indexOf("{{") !== undefined && response.text.indexOf("{{") > -1) {
      console.warn("Generated HTML contains mustache templating remnants.");
    }

    let html = response.text || "";
    
  // Clean up markdown
    html = html.replace(/```html/g, '').replace(/```/g, '');
    
    if (html.indexOf("{{") > -1) {
      console.warn("Generated HTML contains mustache templating remnants after cleanup.");
    }

    // Inject avatar (validated) - ensure we only replace the placeholder
    if (hasAvatar && html.includes(AVATAR_PLACEHOLDER) && isValidImageDataUrl(data.avatarUrl)) {
      html = html.replaceAll(AVATAR_PLACEHOLDER, data.avatarUrl as string);
    }

    if (html.indexOf("{{") > -1) { 
      console.warn("Generated HTML contains mustache templating remnants after avatar injection.");
    }

    // Inject all badge placeholders server-side by replacing the tokens
    // with the original inline data URLs using a validated map. This avoids
    // sending the full base64 data in the prompt and prevents the model from
    // inventing external URLs.
    Object.entries(badgePlaceholderMap).forEach(([token, dataUrl]) => {
      if (!isValidImageDataUrl(dataUrl)) {
        // Skip invalid ones defensively
        console.warn('Skipping invalid badge data URL for token', token);
        return;
      }
      // Replace all occurrences of the token with the original data URL.
      html = html.replaceAll(token, dataUrl);
    });

    if (html.indexOf("{{") > -1) {
      console.warn("Generated HTML contains mustache templating remnants after badge injection.");
    }

  // Post-process templating constructs that some models may emit.
    // 1) Expand simple Jinja-style for loops {% for item in data.collection %}...{% endfor %}
    // 2) Evaluate if-blocks {% if data.field %}...{% endif %}
    // 3) Replace direct mustache placeholders like {{data.field}} or {{item.prop}}

    const replaceMustache = (tpl: string, ctx: Record<string, any>) => {
      return tpl.replace(/{{\s*([\w.]+)\s*}}/g, (_, path) => {
        const parts = path.split('.');
        let v: any = ctx;
        for (const p of parts) {
          if (v && p in v) v = v[p];
          else { v = undefined; break; }
        }
        if (v === undefined || v === null) return '';
        if (typeof v === 'object') return JSON.stringify(v);
        return String(v);
      });
    };

    // Evaluate if blocks that look like: {% if data.field %} ... {% endif %}
    const evaluateIfBlocks = (tpl: string, ctx: Record<string, any>) => {
      return tpl.replace(/\{%\s*if\s+([\w.]+)\s*%\}([\s\S]*?)\{%\s*endif\s*%\}/g, (_, path, inner) => {
        const parts = path.split('.');
        let v: any = ctx;
        for (const p of parts) {
          if (v && p in v) v = v[p]; else { v = undefined; break; }
        }
        if (v) return inner; // Keep inner content; will be processed later
        return '';
      });
    };

    // Expand for loops for top-level arrays like data.skills, data.experience, etc.
    const expandForLoops = (tpl: string, ctx: Record<string, any>) => {
      return tpl.replace(/\{%\s*for\s+(\w+)\s+in\s+data\.([\w]+)\s*%\}([\s\S]*?)\{%\s*endfor\s*%\}/g, (_, varName: string, arrName: string, inner: string) => {
        const arr = ctx[arrName];
        if (!Array.isArray(arr)) return '';
        let out = '';
        for (const item of arr) {
          // For each item, evaluate any if-blocks referencing the loop var or data
          let rendered = inner;
          // Process if-blocks that reference either data.* or the loop var
          rendered = rendered.replace(/\{%\s*if\s+([\w.]+)\s*%\}([\s\S]*?)\{%\s*endif\s*%\}/g, (_m: string, condition: string, content: string) => {
            // condition may be like 'data.foo' or 'varName.prop'
            const pathParts = condition.split('.');
            let v: any = null;
            if (pathParts[0] === varName) {
              v = item;
              for (let i = 1; i < pathParts.length; i++) v = v ? v[pathParts[i]] : undefined;
            } else if (pathParts[0] === 'data') {
              v = (ctx as any)[pathParts[1]];
            }
            return v ? content : '';
          });
          // Replace placeholders for loop var like {{varName}} or {{varName.prop}}
          rendered = rendered.replace(/{\{\s*`?\s*\b(?:`)?([\w]+)(?:\.([\w]+))?\s*`?\s*\}}/g, (_: string, vname: string, prop: string) => {
            // This pattern isn't used elsewhere but keep a cautious approach
            return '';
          });
          // Replace proper placeholders
          rendered = rendered.replace(new RegExp('{{\\s*' + varName + '(?:\\.([\\w]+))?\\s*}}', 'g'), (_m: string, prop: string) => {
            if (!prop) return String(item ?? '');
            const val = (item as any)[prop];
            return val == null ? '' : String(val);
          });
          // Replace any {{data.something}} inside with ctx values
          rendered = replaceMustache(rendered, ctx);
          out += rendered;
        }
        return out;
      });
    };

    // Apply expansion and replacements. We run in rounds to ensure nested constructs are handled.
    html = await postProcessGeneratedHtml(html, data as unknown as Record<string, any>, badgePlaceholderMap, AVATAR_PLACEHOLDER);

    if (html.indexOf("{{") > -1) {
      console.warn("Generated HTML contains mustache templating remnants after post-processing.");
    }

  // If templating seems to persist after our best efforts, retry several times with a stricter
  // system instruction (lower randomness) to produce static content. We will retry up to
  // `maxRetryAttempts` times, and if templating still remains, we return an error instead
  // of the broken template so the client can show a friendly message and ask the user to retry.
  if (/([\{]{2}\s*data\.|\{\{\s*#|\{%\s*(if|for)\s+|\{\{|\}\})/i.test(html)) {
    const maxRetryAttempts = 3;
    const jinjaRegex = /\{\%\s*(if|for)\s+([\w.]+)\s*\%\}/ig;
    const mustacheRegex = /\{\{\s*([\w.]+)\s*\}\}/ig;
    const matched: { type: string; expression: string }[] = [];
    let m: RegExpExecArray | null;
    while ((m = jinjaRegex.exec(html)) !== null) matched.push({ type: m[1], expression: m[2] });
    while ((m = mustacheRegex.exec(html)) !== null) matched.push({ type: 'mustache', expression: m[1] });

    const uniqueExpressions = Array.from(new Set(matched.map((x) => x.expression))).slice(0, 50);
    const matchCount = matched.length;

    try {
      Sentry.withScope((scope) => {
        scope.setTag('service', 'geminiService');
        scope.setTag('event', 'leftover_templating');
        scope.setExtra('model', aiModel);
        scope.setExtra('seed', seed);
        scope.setExtra('matchCount', matchCount);
        scope.setExtra('uniqueExpressions', uniqueExpressions);
        scope.setExtra('htmlSnippet', html);
        scope.setExtra('retryAttempt', 'pre-retry');
        Sentry.captureMessage('Detected leftover templating constructs in generated HTML (pre-retry)', 'warning');
      });
    } catch (sentryErr) {
      console.error('Error capturing Sentry message for leftover templating:', sentryErr);
    }

    console.warn('Detected leftover templating constructs in generated HTML; attempting up to', maxRetryAttempts, 'stricter generation attempts with temperature=0.0');

    let retrySuccess = false;
    let lastRetryHtml = html;
    for (let attempt = 1; attempt <= maxRetryAttempts; attempt += 1) {
      try {
        Sentry.withScope((scope) => {
          scope.setTag('service', 'geminiService');
          scope.setTag('event', 'leftover_templating_retry');
          scope.setExtra('model', aiModel);
          scope.setExtra('seed', seed);
          scope.setExtra('retryAttempt', String(attempt));
          Sentry.captureMessage(`Retry attempt ${attempt} for leftover templating`, 'warning');
        });
      } catch (sentryErr) {
        // ignore
      }

      console.warn(`Retry attempt ${attempt} - regenerating resume HTML with stricter instructions (temperature=0.0)`);
      const retryResp = await retryGeminiCall((modelOverride) => ai.models.generateContent({
        model: modelOverride || aiModel,
        contents: prompt,
        config: { systemInstruction: systemInstruction + '\nNO TEMPLATING: Do NOT use mustache or jinja or any template tokens', temperature: 0.0, seed },
      }), { model: aiModel, context: { prompt: prompt ? String(prompt).slice(0, 2000) : undefined } });

      console.debug(`Retry ${attempt} Gemini response received for resume generation:`);
      console.debug(retryResp.text);

      let retryHtml = (retryResp.text || '').replace(/```html/g, '').replace(/```/g, '');
      // Re-run the same transformations on the retry
      if (hasAvatar && retryHtml.includes(AVATAR_PLACEHOLDER) && isValidImageDataUrl(data.avatarUrl)) {
        retryHtml = retryHtml.replaceAll(AVATAR_PLACEHOLDER, data.avatarUrl as string);
      }
      Object.entries(badgePlaceholderMap).forEach(([token, dataUrl]) => {
        if (isValidImageDataUrl(dataUrl)) retryHtml = retryHtml.replaceAll(token, dataUrl);
      });
      retryHtml = evaluateIfBlocks(retryHtml, data as unknown as Record<string, any>);
      retryHtml = expandForLoops(retryHtml, data as unknown as Record<string, any>);
      retryHtml = replaceMustache(retryHtml, data as unknown as Record<string, any>);
      retryHtml = await postProcessGeneratedHtml(retryHtml, data as unknown as Record<string, any>, badgePlaceholderMap, AVATAR_PLACEHOLDER);

      lastRetryHtml = retryHtml;
      // Check if templating tokens remain
      if (!/([\{]{2}\s*data\.|\{\{\s*#|\{%\s*(if|for)\s+|\{\{|\}\})/i.test(retryHtml)) {
        console.debug(`Retry ${attempt} produced templating-free HTML`);
        html = retryHtml;
        retrySuccess = true;
        break;
      }
      console.warn(`Retry ${attempt} still contains templating constructs; ${attempt < maxRetryAttempts ? 'will retry' : 'no more retries left'}`);
    }

    if (!retrySuccess) {
      try {
        Sentry.withScope((scope) => {
          scope.setTag('service', 'geminiService');
          scope.setTag('event', 'leftover_templating_all_retries_failed');
          scope.setExtra('model', aiModel);
          scope.setExtra('seed', seed);
          scope.setExtra('retryAttempt', String(maxRetryAttempts));
          scope.setExtra('lastHtmlSnippet', lastRetryHtml.slice(0, 2000));
          Sentry.captureMessage('Detected leftover templating constructs after all retries', 'error');
        });
      } catch (sentryErr) {
        console.error('Error capturing Sentry message for leftover templating final failure:', sentryErr);
      }
      // Throw an error so that the user sees a friendly message.
      throw new Error('Resume generation failed: generated content contains templating artifacts after multiple retries. Please try again.');
    }
  }
    return html;
  } catch (error) {
    console.error("Resume Generation Error:", error);
    try {
      // Capture the error in Sentry so we can trace resume generation failures
      Sentry.captureException(error as unknown as Error);
    } catch (sentryErr) {
      // Do not let Sentry failures impact the main flow
      console.error('Error capturing exception in Sentry:', sentryErr);
    }
    throw new Error("Failed to generate resume HTML.");
  }
};

/**
 * Generate structured ResumeContent JSON from profile data using Gemini.
 * This is the new pipeline path: Gemini outputs JSON → React template renders HTML.
 * Identity fields (name, email, etc.) are passed through from ProfileData, not from AI output.
 */
export const generateResumeContent = async (
  data: ProfileData,
  userInstructions: string = "",
  seed: number = 42,
  jobDescription?: string
): Promise<ResumeContent> => {
  let systemInstruction = `You are a world-class resume content writer.
Output ONLY valid JSON matching the provided schema. No markdown, no code fences, no explanation.

Content guidelines:
- Rewrite experience bullets for maximum impact: quantify achievements, use strong action verbs, be concise.
- Write a compelling professional summary (2–3 sentences) that highlights key strengths and career trajectory.
- Generate a concise headline (e.g. "Senior Data Analyst · Business Intelligence · Machine Learning").
- Prioritize and group skills by category when possible (skillGroups). Also keep a flat skills array with the top 6–10 skills.
- If aboutBullets are provided, synthesize them into 2–4 aboutHighlights (short accomplishment statements).
- Maintain the original language of the content. If the input is in Portuguese, output in Portuguese.
- Do NOT invent facts, companies, degrees, or certifications not present in the input data.
- If a field is empty or missing in the input, omit it or use an empty array in the output.`;

  // Augment system instruction with job tailoring context
  if (jobDescription?.trim()) {
    systemInstruction += `\n\nJOB TAILORING MODE:
A job description is provided below. Your task is to tailor the resume specifically for this role:
- Rewrite experience bullets to emphasize achievements relevant to this job's requirements
- Adjust the professional summary to address the role's key needs
- Prioritize skills that match the job description; add relevant skills the candidate likely has based on their experience
- Use keywords and terminology from the job description naturally
- Do NOT invent experiences, companies, degrees, or facts not present in the input data
- Do NOT remove sections — only reframe existing content for relevance`;
  }

  // Build a cleaned copy of the data for the prompt (strip avatar/badges to reduce token usage)
  const dataForPrompt = {
    ...data,
    avatarUrl: undefined,
    certifications: (data.certifications || []).map(c => ({ ...c, badgeUrl: undefined })),
  };

  const prompt = `Generate structured resume content from the following profile data.

PROFILE DATA:
${JSON.stringify(dataForPrompt, null, 2)}

${userInstructions ? `USER INSTRUCTIONS: ${userInstructions}` : ''}
${jobDescription?.trim() ? `\nJOB DESCRIPTION:\n${jobDescription.trim()}` : ''}

Return a JSON object with these fields:
{
  "professionalSummary": "string (2-3 sentences)",
  "headline": "string (concise role · specialty · specialty)",
  "aboutHighlights": ["string", ...] (optional, 2-4 items),
  "sectionOrder": ["professionalSummary", "experience", "education", "skills", ...],
  "experience": [{ "title": "string", "company": "string", "duration": "string", "bullets": ["string", ...] }],
  "education": [{ "school": "string", "degree": "string", "year": "string" }],
  "skills": ["string", ...] (flat top 6-10),
  "skillGroups": [{ "category": "string", "skills": ["string", ...] }] (optional),
  "certifications": [{ "name": "string", "issuer": "string", "year": "string" }],
  "courses": [{ "name": "string", "institution": "string", "year": "string" }],
  "languages": ["string", ...],
  "extraInformation": "string" (optional)
}`;

  try {
    const response = await retryGeminiCall(
      (modelOverride) =>
        ai.models.generateContent({
          model: modelOverride || aiModel,
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.7,
            seed,
            responseMimeType: 'application/json',
          },
        }),
      {
        model: aiModel,
        context: {
          prompt: prompt ? String(prompt).slice(0, 2000) : undefined,
        },
      }
    );

    const rawText = (response.text || '').replace(/```json/g, '').replace(/```/g, '').trim();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText);
    } catch (parseErr) {
      console.error('Failed to parse Gemini JSON response:', rawText.slice(0, 500));
      throw new Error('Gemini returned invalid JSON for resume content.');
    }

    // Validate required fields
    if (!parsed.professionalSummary || !parsed.headline || !Array.isArray(parsed.experience)) {
      throw new Error('Gemini JSON response missing required fields (professionalSummary, headline, experience).');
    }

    // Build ResumeContent with identity pass-through from ProfileData (not from AI)
    const resumeContent: ResumeContent = {
      // AI-generated fields
      professionalSummary: String(parsed.professionalSummary),
      headline: String(parsed.headline),
      aboutHighlights: Array.isArray(parsed.aboutHighlights)
        ? parsed.aboutHighlights.map(String)
        : undefined,
      sectionOrder: Array.isArray(parsed.sectionOrder)
        ? parsed.sectionOrder.map(String)
        : undefined,

      // Identity pass-through from ProfileData
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      location: data.location,
      avatarUrl: data.avatarUrl || undefined,
      linkedinUrl: data.linkedinUrl ? (data.linkedinUrl.match(/^https?:\/\//i) ? data.linkedinUrl : `https://${data.linkedinUrl}`) : undefined,
      portfolioUrl: data.portfolioUrl ? (data.portfolioUrl.match(/^https?:\/\//i) ? data.portfolioUrl : `https://${data.portfolioUrl}`) : undefined,

      // Sections from AI
      experience: Array.isArray(parsed.experience)
        ? parsed.experience.map((e: any) => ({
            title: String(e.title || ''),
            company: String(e.company || ''),
            duration: String(e.duration || ''),
            bullets: Array.isArray(e.bullets) ? e.bullets.map(String) : [],
          }))
        : [],
      education: Array.isArray(parsed.education)
        ? parsed.education.map((e: any) => ({
            school: String(e.school || ''),
            degree: String(e.degree || ''),
            year: String(e.year || ''),
          }))
        : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills.map(String) : [],
      skillGroups: Array.isArray(parsed.skillGroups)
        ? parsed.skillGroups.map((g: any) => ({
            category: String(g.category || ''),
            skills: Array.isArray(g.skills) ? g.skills.map(String) : [],
          }))
        : undefined,
      certifications: Array.isArray(parsed.certifications)
        ? parsed.certifications.map((c: any) => ({
            name: String(c.name || ''),
            issuer: String(c.issuer || ''),
            year: String(c.year || ''),
          }))
        : [],
      courses: Array.isArray(parsed.courses)
        ? parsed.courses.map((c: any) => ({
            name: String(c.name || ''),
            institution: String(c.institution || ''),
            year: String(c.year || ''),
          }))
        : [],
      languages: Array.isArray(parsed.languages) ? parsed.languages.map(String) : [],
      extraInformation: parsed.extraInformation ? String(parsed.extraInformation) : undefined,

      // Meta
      templateId: 'modern', // default; caller overrides via route
      detectedLanguage: data.detectedLanguage || undefined,
    };

    // Restore badge URLs from original ProfileData (not sent to AI)
    resumeContent.certifications = resumeContent.certifications.map((cert, idx) => {
      const original = data.certifications?.[idx];
      if (original?.badgeUrl) {
        return { ...cert, badgeUrl: original.badgeUrl };
      }
      return cert;
    });

    return resumeContent;
  } catch (error) {
    console.error('Resume Content Generation Error:', error);
    try {
      Sentry.captureException(error as unknown as Error);
    } catch (sentryErr) {
      console.error('Error capturing exception in Sentry:', sentryErr);
    }
    throw new Error('Failed to generate resume content.');
  }
};

export const generateProfileFieldText = async (
  data: ProfileData,
  field: string,
  options?: { experienceIndex?: number; userLanguage?: 'en' | 'pt' }
): Promise<string> => {
  if (!data) throw new Error('Missing profile data');
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
  const ai = new GoogleGenAI({ apiKey });

  const fieldFriendly = field.replace(/([A-Z])/g, ' $1').trim();
    const userLanguage = options?.userLanguage;
    const systemInstruction = `You are an expert resume editor. Given a candidate's JSON data, produce a concise and professional text snippet suitable for the requested field (${fieldFriendly}). Use the candidate details to be as specific as possible. Return only the generated text without any markup or JSON.
  
    LANGUAGE HANDLING:
    - When deciding which language to use for the generated text, primarily rely on the language apparent in the candidate's provided data. If the profile's text does not clearly indicate a language, prefer the user's preferred language (context provided). Treat user preferred language as a preference only — do NOT force it if the profile data indicates another language.
  `;
  // Build a concise prompt with relevant fields first; include a per-experience fragment if requested
  const experienceFragment = options?.experienceIndex != null ? `Experience: ${JSON.stringify(data.experience[options.experienceIndex])}` : '';
    const languageFragment = userLanguage ? `UserPreferredLanguage: ${userLanguage}` : '';
    const prompt = `Candidate JSON:
  ${JSON.stringify(data, null, 2)}

  ${languageFragment}
  ${experienceFragment}
  Generate ${fieldFriendly} text:`;

  try {
    const res = await retryGeminiCall((modelOverride) => ai.models.generateContent({
      model: modelOverride || aiModel,
      contents: prompt,
      config: { systemInstruction, temperature: 0.0 },
    }), { model: aiModel, context: { prompt: prompt ? String(prompt).slice(0, 2000) : undefined } });
    const text = res.text || '';
    // Post-process: remove markdown, fences, or templating remnants.
    return text.replace(/```[a-z]*|```/g, '').trim();
  } catch (err) {
    console.error('generateProfileFieldText', err);
    throw err;
  }
};

export const generateExperienceBullets = async (
  data: ProfileData,
  options?: { experienceIndex?: number; userLanguage?: 'en' | 'pt'; creative?: boolean }
): Promise<string[]> => {
  if (!data) throw new Error('Missing profile data');
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `
  LANGUAGE HANDLING:
    - When deciding which language to use for the generated text, primarily rely on the language apparent in the candidate's provided data. If the profile's text does not clearly indicate a language, prefer the user's preferred language (context provided). Treat user preferred language as a preference only — do NOT force it if the profile data indicates another language.
    - Sometimes you might not have enough text to determine the language with confidence and you might confuse similar languages like Spanish and Portuguese. In such cases, prefer the user's preferred language if provided.
    `;

  const ex = (options?.experienceIndex != null) ? data.experience[options.experienceIndex] : null;
  const prompt = `
  Given the candidate JSON and optionally a specific experience entry, 
  produce a JSON array called bullets containing either 4 or 6 concise 
  achievement-oriented bullet points. 
  Consider the candidate's target job as your primary context.
  Keep each bullet short and start with an action verb. 
  Output must be valid JSON like: { "bullets": ["...","..."] }. 
  Candidate JSON: ${JSON.stringify(data)} Experience: ${JSON.stringify(ex)} Creative: ${options?.creative ? 'yes' : 'no'}

  IMPORTANT:
  - If the candidate's data is empty or lacks relevant information, try to generate generic but plausible bullets based on the candidate's job title or role. If not even these are provided, then return an empty array.
  - If you are unable to generate any bullets based on the provided data, return an empty array. NEVER WRITE SOME KIND OF ERROR INSIDE THE BULLETS ARRAY!
  - When candidate's data have less than 20 words, be extra cautious about language choice and prefer the user's preferred language if provided.
  - Since this app targets people from Brazil and English speaking countries, there is a higher chance of the user language being either 'pt' (Portuguese) or 'en' (English). This doesn't mean those are the only possible languages, but you should be cautious when deciding that a language is neither Portuguese nor English, especially if the user preferred language is one of those two.
  `;

  try {
    const res = await retryGeminiCall((modelOverride) => ai.models.generateContent({ model: modelOverride || aiModel, contents: prompt, config: { temperature: options?.creative ? 0.7 : 0.2, systemInstruction } }), { model: aiModel, context: { prompt: String(prompt).slice(0, 2000) } });
    const text = (res.text || '').trim();
    // Log the raw model output to help debug cases where parsing yields no bullets
    try {
    } catch (e) { /* ignore logging failures */ }
    // Try to parse as JSON. Models sometimes wrap JSON in code fences or add a
    // language token (e.g., ```json). Be defensive: strip code fences and try to
    // extract the first JSON object between braces.
    try {
      // Remove simple fence markers but keep the content
      const withoutFences = text.replace(/```[a-zA-Z]*\n?/g, '').trim();
      // Find the first JSON object by locating first '{' and last '}'
      const firstBrace = withoutFences.indexOf('{');
      const lastBrace = withoutFences.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        const jsonStr = withoutFences.slice(firstBrace, lastBrace + 1);
        try {
          const parsed = JSON.parse(jsonStr);
          if (parsed && Array.isArray(parsed.bullets)) {
            // Defensive: ensure bullets are sensible strings
            const sanitized = parsed.bullets.map((b: any) => String(b).trim()).filter((s: string) => s && !/^```/.test(s) && !/^{|}$/.test(s));
            return sanitized;
          }
        } catch (e) {
          // fall through to other parsing strategies
        }
      }
      // fallback to newline splitting (last resort)
      const lines = text.split(/\r?\n/).map(s => s.replace(/^[-•\s]+/, '').trim()).filter(Boolean);
      if (lines.length > 0) return lines;
      // If we got here, no usable bullets were parsed. Log and capture for observability.
      console.warn('generateExperienceBullets: no bullets parsed from model output');
      try {
        Sentry.withScope((scope) => {
          scope.setTag('service', 'geminiService');
          scope.setTag('event', 'no_bullets_parsed');
          scope.setExtra('experienceIndex', options?.experienceIndex);
          scope.setExtra('userLanguage', options?.userLanguage);
          scope.setExtra('creative', !!options?.creative);
          scope.setExtra('modelSnippet', String(text).slice(0, 2000));
          Sentry.captureMessage('generateExperienceBullets: no bullets parsed from model output', 'warning');
        });
      } catch (e) {
        console.error('Failed to capture Sentry message for no bullets parsed', e);
      }
    } catch (e) {
      // Any exception here will be handled by outer catch
    }
    return [];
  } catch (err) {
    console.error('generateExperienceBullets error', err);
    throw err;
  }
};

export const generateSkillsForTitle = async (
  title: string,
  options?: { userLanguage?: 'en' | 'pt' }
): Promise<string[]> => {
  if (!title) return [];
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
  const ai = new GoogleGenAI({ apiKey });

  const userLang = options?.userLanguage || 'en';
  const prompt = `
    Given the job title: "${String(title)}", return a JSON array called skills containing 6 concise, relevant skills or keywords suitable for that role.
    Output MUST be valid JSON like: { "skills": ["skill1", "skill2", ...] } or a plain JSON array ["skill1", "skill2"...].
    Prefer ${userLang === 'pt' ? 'Portuguese' : 'English'} for results when appropriate.
    Keep items short (no more than 3 words each). Do not include explanations.
  `;

  try {
    const res = await retryGeminiCall((modelOverride) => ai.models.generateContent({ model: modelOverride || aiModel, contents: prompt, config: { temperature: 0.2, systemInstruction: 'Return only a JSON array or object containing skills' } }), { model: aiModel, context: { prompt: String(prompt).slice(0, 2000) } });
    const text = (res.text || '').trim();
    console.debug(text);
    // Try to parse JSON object or array
    try {
      const withoutFences = text.replace(/```[a-zA-Z]*\n?/g, '').trim();
      const firstBrace = withoutFences.indexOf('{');
      const lastBrace = withoutFences.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        const jsonStr = withoutFences.slice(firstBrace, lastBrace + 1);
        try {
          const parsed = JSON.parse(jsonStr);
          if (Array.isArray(parsed)) return parsed.map(String).map((s: string) => s.trim()).filter(Boolean);
          if (parsed && Array.isArray(parsed.skills)) return parsed.skills.map(String).map((s: string) => s.trim()).filter(Boolean);
        } catch (e) {
          // fallthrough
        }
      }
      // If not an object, maybe a plain array, try to parse as JSON
      try {
        const parsedArr = JSON.parse(withoutFences);
        if (Array.isArray(parsedArr)) return parsedArr.map(String).map(s => s.trim()).filter(Boolean);
      } catch (e) { /* ignore */ }
      // Fallback: split by lines
      const lines = withoutFences.split(/\r?\n/).map(s => s.replace(/^[-•\s]+/, '').trim()).filter(Boolean);
      if (lines.length > 0) return lines;
      console.warn('generateSkillsForTitle: no skills parsed from model output');
    } catch (e) {
      // parsing errors fall through
    }
    return [];
  } catch (err) {
    console.error('generateSkillsForTitle error', err);
    throw err;
  }
};

/**
 * Post-process generated HTML. Currently a no-op passthrough.
 * 
 * The previous implementation attempted to resolve Jinja/Mustache/Handlebars
 * templating artifacts, but this caused issues with nested replacements.
 * The model is now instructed to output static HTML directly, and a retry
 * mechanism in generateResumeHtml handles any remaining templating artifacts.
 * 
 * Kept as a function to maintain the call site contract — will be removed
 * entirely once confidence is high that the model no longer emits templates.
 */
export async function postProcessGeneratedHtml(
  html: string,
  _data: Record<string, any>,
  _badgePlaceholderMap: Record<string, string>,
  _avatarPlaceholder: string,
): Promise<string> {
  return html;
}

// ── AI-powered ATS Scoring ─────────────────────────────────────────────────

/**
 * Result returned by the Gemini-based ATS scorer.
 */
export interface AiAtsResult {
  /** Overall ATS compatibility score 0-100 */
  score: number;
  /** Section-level scores */
  breakdown: {
    contactInfo: number;
    experience: number;
    education: number;
    skills: number;
    formatting: number;
  };
  /** A short summary paragraph suitable for display */
  summary: string;
  /** Actionable improvement suggestions (max 5) */
  suggestions: string[];
  /** Keywords that the AI identified as matching the role */
  keywordMatches: string[];
  /** Short imperative refinement instructions for quick-action chips (max 5) */
  quickActions: string[];
}

/**
 * Use Gemini to produce a detailed ATS compatibility analysis of generated
 * resume HTML. This is the AI-powered counterpart to the pure
 * `computeAtsScore()` in `lib/atsScore.ts`.
 *
 * @param html     - The generated resume HTML
 * @param profile  - The ProfileData used to generate it
 * @param language - Language code for the response ('en' | 'pt')
 * @returns Structured ATS analysis
 */
export async function scoreResumeWithAI(
  html: string,
  profile: ProfileData,
  language: string = 'en',
  jobDescription?: string,
): Promise<AiAtsResult> {
  const model = aiModel!;

  const prompt = `You are an expert ATS (Applicant Tracking System) analyst.

IMPORTANT: The resume may be written in ANY language (English, Portuguese, Spanish, etc.).
You MUST analyze ALL sections regardless of the language they are written in.
Look for section headings in any language (e.g., "Experience" / "Experiência", "Education" / "Educação", "Skills" / "Habilidades").
All your text output (summary, suggestions) MUST be written in ${language === 'pt' ? 'Brazilian Portuguese (PT-BR)' : 'English'}.

CRITICAL RULES:
- Today's date is ${new Date().toISOString().slice(0, 10)}. Use this to determine whether dates are in the past or future.
- NEVER reference internal JSON field names (e.g. "aboutBullets", "targetJobTitle", "bulletCount") in your output. Always use natural, user-friendly language instead (e.g. "professional summary", "desired role", "achievement descriptions").

Analyze the following resume HTML and accompanying profile data.
Return a JSON object matching exactly this schema — no extra keys, no markdown fences:

{
  "score": <integer 0-100>,
  "breakdown": {
    "contactInfo": <integer 0-100>,
    "experience": <integer 0-100>,
    "education": <integer 0-100>,
    "skills": <integer 0-100>,
    "formatting": <integer 0-100>
  },
  "summary": "<1-2 sentence overall assessment>",
  "suggestions": ["<improvement 1>", …],  // max 5
  "keywordMatches": ["<matched keyword 1>", …],
  "quickActions": ["<short imperative refinement instruction 1>", …]  // max 5
}

quickActions rules:
- Each must be a short (3-8 word) imperative instruction that, when sent to a resume-generation AI, would improve a specific weakness identified in your analysis.
- Focus on CONTENT improvements only (wording, metrics, tone, emphasis). NEVER suggest layout, font, or visual changes.
- Be specific to THIS resume's weaknesses, not generic advice.
- If the resume scores 95+, return an empty array.
- Examples: "Add quantifiable metrics to achievements", "Use stronger action verbs", "Expand the skills section", "Make the summary more concise", "Emphasize leadership experience"

Scoring criteria:
- contactInfo: name, email, phone, location, LinkedIn present and parseable
- experience: job titles clear, dates present, quantified achievement bullets
- education: degrees, institutions, years present
- skills: relevant to the target role "${profile.targetJobTitle || profile.role || 'general'}", industry-standard terminology${jobDescription ? '. When a job description is provided, evaluate how well the resume skills match the SPECIFIC requirements listed in the job description.' : ''}
- formatting: clean semantic HTML, single-column friendly, headings for sections. NOTE: base64-encoded images (e.g. profile photos, certification badges) are acceptable and should NOT be penalized — they do not break ATS parsers

The target job title is: "${profile.targetJobTitle || profile.role || 'Not specified'}"${jobDescription ? `

=== JOB DESCRIPTION (use this to evaluate relevance and keyword matching) ===
${jobDescription.slice(0, 3000)}` : ''}

=== RESUME HTML ===
${html.replace(/src="data:[^"]{100,}"/g, 'src="[base64-image-removed]"').slice(0, 15000)}

=== PROFILE DATA (JSON) ===
${JSON.stringify({
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    location: profile.location,
    role: profile.role,
    desiredRole: profile.targetJobTitle,
    skills: profile.skills,
    experience: profile.experience?.map(e => ({ title: e.title, company: e.company, duration: e.duration, achievementCount: e.bullets?.length ?? 0 })),
    education: profile.education,
    certifications: profile.certifications?.map(c => ({ name: c.name, issuer: c.issuer })),
    languages: profile.languages,
  }, null, 2)}

Return ONLY the JSON object, no markdown, no explanation.`;

  const result = await retryGeminiCall(async (modelOverride?: string) => {
    const response = await ai.models.generateContent({
      model: modelOverride || model,
      contents: prompt,
      config: { temperature: 0.2 },
    });
    return response.text ?? '';
  }, { model, context: { action: 'scoreResumeWithAI' } });

  // Parse structured JSON from the response
  const cleaned = result.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const parsed = JSON.parse(cleaned) as AiAtsResult;

  // Clamp values to valid ranges
  parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));
  for (const key of Object.keys(parsed.breakdown) as Array<keyof typeof parsed.breakdown>) {
    parsed.breakdown[key] = Math.max(0, Math.min(100, Math.round(parsed.breakdown[key])));
  }
  parsed.suggestions = (parsed.suggestions || []).slice(0, 5);
  parsed.keywordMatches = parsed.keywordMatches || [];
  parsed.quickActions = (parsed.quickActions || []).slice(0, 5);

  return parsed;
}

/**
 * Use Gemini to produce a detailed ATS compatibility analysis from profile
 * data alone (no HTML required). This can run in parallel with resume
 * generation since it only needs the same profile payload.
 *
 * @param profile  - The ProfileData to evaluate
 * @param language - Language code for the response ('en' | 'pt')
 * @returns Structured ATS analysis (same shape as scoreResumeWithAI)
 */
export async function scoreProfileWithAI(
  profile: ProfileData,
  language: string = 'en',
): Promise<AiAtsResult> {
  const model = aiModel!;

  const prompt = `You are an expert ATS (Applicant Tracking System) analyst.

IMPORTANT: The profile data may contain text in ANY language (English, Portuguese, Spanish, etc.).
You MUST analyze ALL fields regardless of the language they are written in.
All your text output (summary, suggestions) MUST be written in ${language === 'pt' ? 'Brazilian Portuguese (PT-BR)' : 'English'}.

CRITICAL RULES:
- Today's date is ${new Date().toISOString().slice(0, 10)}. Use this to determine whether dates are in the past or future.
- NEVER reference internal JSON field names (e.g. "aboutBullets", "targetJobTitle", "bulletCount") in your output. Always use natural, user-friendly language instead (e.g. "professional summary", "desired role", "achievement descriptions").

Analyze the following resume profile data and evaluate how well it would perform
when processed by Applicant Tracking Systems.
Return a JSON object matching exactly this schema — no extra keys, no markdown fences:

{
  "score": <integer 0-100>,
  "breakdown": {
    "contactInfo": <integer 0-100>,
    "experience": <integer 0-100>,
    "education": <integer 0-100>,
    "skills": <integer 0-100>,
    "formatting": <integer 0-100>
  },
  "summary": "<1-2 sentence overall assessment>",
  "suggestions": ["<improvement 1>", …],  // max 5
  "keywordMatches": ["<matched keyword 1>", …],
  "quickActions": ["<short imperative refinement instruction 1>", …]  // max 5
}

quickActions rules:
- Each must be a short (3-8 word) imperative instruction that, when sent to a resume-generation AI, would improve a specific weakness identified in your analysis.
- Focus on CONTENT improvements only (wording, metrics, tone, emphasis). NEVER suggest layout, font, or visual changes.
- Be specific to THIS resume's weaknesses, not generic advice.
- If the resume scores 95+, return an empty array.
- Examples: "Add quantifiable metrics to achievements", "Use stronger action verbs", "Expand the skills section", "Make the summary more concise", "Emphasize leadership experience"

Scoring criteria:
- contactInfo: name, email, phone, location, LinkedIn present and parseable
- experience: job titles clear, dates present, quantified achievement bullets
- education: degrees, institutions, years present
- skills: relevant to the target role "${profile.targetJobTitle || profile.role || 'general'}", industry-standard terminology
- formatting: set to 80 by default (we generate clean HTML), penalize if profile data suggests issues. NOTE: base64-encoded images (e.g. profile photos, certification badges) are acceptable and should NOT be penalized

The target job title is: "${profile.targetJobTitle || profile.role || 'Not specified'}"

=== PROFILE DATA (JSON) ===
${JSON.stringify({
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    location: profile.location,
    linkedinUrl: profile.linkedinUrl,
    role: profile.role,
    desiredRole: profile.targetJobTitle,
    professionalSummary: profile.aboutBullets,
    skills: profile.skills,
    experience: profile.experience?.map(e => ({
      title: e.title,
      company: e.company,
      duration: e.duration,
      bullets: e.bullets,
    })),
    education: profile.education,
    certifications: profile.certifications?.map(c => ({ name: c.name, issuer: c.issuer })),
    languages: profile.languages,
    courses: profile.courses,
  }, null, 2)}

Return ONLY the JSON object, no markdown, no explanation.`;

  const result = await retryGeminiCall(async (modelOverride?: string) => {
    const response = await ai.models.generateContent({
      model: modelOverride || model,
      contents: prompt,
      config: { temperature: 0.2 },
    });
    return response.text ?? '';
  }, { model, context: { action: 'scoreProfileWithAI' } });

  const cleaned = result.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const parsed = JSON.parse(cleaned) as AiAtsResult;

  parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));
  for (const key of Object.keys(parsed.breakdown) as Array<keyof typeof parsed.breakdown>) {
    parsed.breakdown[key] = Math.max(0, Math.min(100, Math.round(parsed.breakdown[key])));
  }
  parsed.suggestions = (parsed.suggestions || []).slice(0, 5);
  parsed.keywordMatches = parsed.keywordMatches || [];
  parsed.quickActions = (parsed.quickActions || []).slice(0, 5);

  return parsed;
}

// ── Cover Letter Generation ─────────────────────────────────────────────────

/**
 * Generate structured cover letter content from profile data and optional
 * job context. Returns a typed CoverLetterContent object suitable for
 * rendering via a template component.
 */
export async function generateCoverLetterContent(
  profileData: ProfileData,
  options?: {
    jobDescription?: string;
    companyName?: string;
    hiringManagerName?: string;
    detectedLanguage?: string;
  },
): Promise<CoverLetterContent> {
  const lang = options?.detectedLanguage || profileData.detectedLanguage || 'en';

  let systemInstruction = `You are a world-class career coach and professional cover letter writer.
Output ONLY valid JSON matching the schema below. No markdown, no code fences, no explanation.

Schema:
{
  "greeting": "string — e.g. 'Dear Hiring Manager,' or 'Dear [Name],'",
  "opening": "string — opening paragraph (2-3 sentences). State the role and why you're a strong fit.",
  "bodyParagraphs": ["string[] — 2-3 paragraphs highlighting relevant experience, achievements, and skills."],
  "closing": "string — closing paragraph expressing interest and next steps.",
  "signOff": "string — e.g. 'Sincerely,' or 'Best regards,'"
}

Guidelines:
- Write in ${lang === 'pt' ? 'Portuguese (Brazilian)' : lang === 'es' ? 'Spanish' : 'English'}.
- Highlight achievements and skills from the candidate profile.
- Keep the tone professional, confident, and concise.
- Each body paragraph should focus on a distinct theme (e.g., technical skills, leadership, domain expertise).
- Do NOT invent facts, companies, degrees, or roles not present in the profile data.
- Use quantifiable achievements from the candidate's experience when available.
- Total length: approximately 300-400 words.`;

  if (options?.jobDescription?.trim()) {
    systemInstruction += `\n\nJOB TAILORING MODE:
A job description is provided. Tailor the cover letter specifically for this role:
- Emphasize experience and skills that match the job requirements.
- Use keywords and terminology from the job description naturally.
- Address specific qualifications mentioned in the posting.
- Do NOT invent experiences not present in the profile data.`;
  }

  const greeting = options?.hiringManagerName
    ? `Dear ${options.hiringManagerName},`
    : 'Dear Hiring Manager,';

  const profileForPrompt = {
    fullName: profileData.fullName,
    email: profileData.email,
    phone: profileData.phone,
    location: profileData.location,
    role: profileData.role,
    targetJobTitle: profileData.targetJobTitle,
    skills: profileData.skills,
    experience: profileData.experience,
    education: profileData.education,
    certifications: (profileData.certifications || []).map(c => ({ name: c.name, issuer: c.issuer, year: c.year })),
    courses: profileData.courses,
    languages: profileData.languages,
    aboutBullets: profileData.aboutBullets,
    extraInformation: profileData.extraInformation,
  };

  let prompt = `Generate a professional cover letter for:
${JSON.stringify(profileForPrompt, null, 2)}`;

  if (options?.companyName?.trim()) {
    prompt += `\n\nTarget company: ${options.companyName}`;
  }
  if (options?.hiringManagerName?.trim()) {
    prompt += `\nHiring manager: ${options.hiringManagerName}`;
    prompt += `\nUse greeting: "${greeting}"`;
  }
  if (options?.jobDescription?.trim()) {
    prompt += `\n\nJob description:\n${options.jobDescription}`;
  }

  const response = await retryGeminiCall(
    (modelOverride) =>
      ai.models.generateContent({
        model: modelOverride || aiModel || 'gemini-2.0-flash',
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    { model: aiModel, context: { action: 'generateCoverLetterContent' } },
  );

  const rawText = (response.text || '').replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText);
  } catch (parseErr) {
    console.error('Failed to parse Gemini JSON response for cover letter:', rawText.slice(0, 500));
    throw new Error('Gemini returned invalid JSON for cover letter content.');
  }

  // Validate required fields
  if (!parsed.opening || !Array.isArray(parsed.bodyParagraphs) || !parsed.closing) {
    throw new Error('Gemini JSON response missing required cover letter fields (opening, bodyParagraphs, closing).');
  }

  const coverLetterContent: CoverLetterContent = {
    greeting: String(parsed.greeting || greeting),
    opening: String(parsed.opening),
    bodyParagraphs: parsed.bodyParagraphs.map(String),
    closing: String(parsed.closing),
    signOff: String(parsed.signOff || (lang === 'pt' ? 'Atenciosamente,' : 'Sincerely,')),
    fullName: profileData.fullName,
    email: profileData.email,
    phone: profileData.phone,
    templateId: '',  // Set by the caller
    detectedLanguage: lang,
  };

  return coverLetterContent;
}
