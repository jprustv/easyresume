import { GoogleGenAI } from "@google/genai";
import { ProfileData } from "../types";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not set in environment variables");
}

const ai = new GoogleGenAI({ apiKey });

export const findCertificationBadge = async (name: string, issuer: string): Promise<string> => {
  if (!name) return "";
  
  try {
    const prompt = `
      Find a DIRECT, PUBLICLY ACCESSIBLE image URL for the official generic logo or icon of the certification: "${name}" issued by "${issuer}".
      
      CRITICAL RULES:
      1. The URL MUST point directly to an image file (png, jpg, jpeg, svg, webp).
      2. It MUST be the GENERIC logo/badge used for marketing, NOT a specific person's earned credential or a private image.
      3. Avoid URLs that look like specific user assets (e.g., some deep links into credly/badgr that expire or require auth).
      4. Return ONLY the raw URL string. Do not wrap in markdown or add text.
      5. If no suitable public image is found, return "NOT_FOUND".
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });
    
    const text = response.text?.trim() || "";
    
    // Regex to find http/https URLs. 
    // We exclude whitespace, quotes, and common markdown delimiters.
    const urlMatch = text.match(/https?:\/\/[^\s"']+/);
    
    if (urlMatch && !text.includes("NOT_FOUND")) {
      let url = urlMatch[0];
      
      // Fix: Remove trailing punctuation that might have been captured (.,;))
      url = url.replace(/[.,;)]+$/, '');
      
      return url;
    }
    
    return "";
  } catch (e) {
    console.error("Badge search failed", e);
    return "";
  }
};

export const generateResumeHtml = async (
  data: ProfileData, 
  userInstructions: string = "",
  seed: number = 42
): Promise<string> => {
  
  const PLACEHOLDER_IMG = "[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]";
  const hasAvatar = !!data.avatarUrl && data.avatarUrl.length > 0;
  
  const dataForPrompt = {
    ...data,
    avatarUrl: hasAvatar ? PLACEHOLDER_IMG : ""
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
    - Avatar: Use <img src="${PLACEHOLDER_IMG}" class="w-24 h-24 object-cover rounded-full border-2 border-slate-200" /> if placeholder exists.
    - Contact Info:
      - Display email, phone, location, LinkedIn, and Portfolio prominently near the top ONLY if the corresponding value in the JSON is non-empty.
      - If any of these fields is missing, null, or an empty string, do NOT render its icon, label, or placeholder at all.
      - Do NOT invent or guess any missing contact information.
    - Badges: If 'badgeUrl' exists, show as 32x32px icon next to cert name.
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
    
    // Inject image
    if (hasAvatar && html.includes(PLACEHOLDER_IMG)) {
      html = html.replace(PLACEHOLDER_IMG, data.avatarUrl);
    }
    
    return html;
  } catch (error) {
    console.error("Resume Generation Error:", error);
    throw new Error("Failed to generate resume HTML.");
  }
};
