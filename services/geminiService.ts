import { GoogleGenAI } from "@google/genai";
import { ProfileData, Certification } from "../types";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not set in environment variables");
}

const ai = new GoogleGenAI({ apiKey });

// NOTE: `findCertificationBadge` server-side AI-based badge search was removed.
// Badge lookup is no longer supported on the server. The UI now supports a
// client-side upload which places the badge image as a Data URL into the
// `cert.badgeUrl` field (similar to `avatarUrl`) so the resume generator can
// render inline images without requiring a server-side upload step.

export const generateResumeHtml = async (
  data: ProfileData, 
  userInstructions: string = "",
  seed: number = 42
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
    1. POPULATE DATA: Use the provided JSON data exactly. NO placeholders.
    2. RAW HTML: Return ONLY valid HTML code inside a main container <div>. NO markdown, NO <html>/<body> tags.
    3. SINGLE PAGE: Design as a continuous vertical scroll. NO page breaks.
    4. STYLE: Use Tailwind CSS. 
    5. BACKGROUND: The main container MUST have 'bg-white' and 'text-slate-900'.
    
    Layout constraints:
    - Width: Fixed to roughly 210mm (using max-w-[210mm] or w-full).
    - Height: Automatic (h-auto).
    - Padding: Generous (p-8 or p-10).
  `;

  const prompt = `
    GENERATE A RESUME FOR:
    ${JSON.stringify(dataForPrompt, null, 2)}

    USER REQUEST: 
    ${userInstructions ? userInstructions : "Clean, modern, minimal layout. Name prominent at top."}

    INSTRUCTIONS:
  - Avatar: Use <img src="${AVATAR_PLACEHOLDER}" class="w-24 h-24 object-cover rounded-full border-2 border-slate-200" /> if placeholder exists.
    - Contact Info:
      - Display email, phone, location, LinkedIn, and Portfolio prominently near the top ONLY if the corresponding value in the JSON is non-empty.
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
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7, 
        seed: seed,
      }
    });

    let html = response.text || "";
    
    // Clean up markdown
    html = html.replace(/```html/g, '').replace(/```/g, '');
    
    // Inject avatar (validated) - ensure we only replace the placeholder
    if (hasAvatar && html.includes(AVATAR_PLACEHOLDER) && isValidImageDataUrl(data.avatarUrl)) {
      html = html.replaceAll(AVATAR_PLACEHOLDER, data.avatarUrl as string);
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
    
    return html;
  } catch (error) {
    console.error("Resume Generation Error:", error);
    throw new Error("Failed to generate resume HTML.");
  }
};
