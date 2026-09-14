import { GoogleGenAI, Type } from "@google/genai";
import { ProfileData } from "../types";

// This helper stays client-safe; it does not access process.env
const fileToGenerativePart = async (file: File) => {
  return new Promise<{ inlineData: { data: string; mimeType: string } }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = reader.result as string;
      // Remove data url prefix (e.g., "data:application/pdf;base64,") for the API call
      const base64Content = base64Data.split(',')[1];
      resolve({
        inlineData: {
          data: base64Content,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const parseResume = async (file: File): Promise<ProfileData> => {
  try {
    const filePart = await fileToGenerativePart(file);

    const prompt = `
      You are an expert Resume Parser.
      Extract the following information from the provided resume document.
      
      Requirements:
      - Name: Extract full name.
      - Contact: Extract email, phone, location, LinkedIn URL, Portfolio URL.
      - Role: Extract current or most recent job title.
      - Headline: Create a professional headline based on the role and experience (e.g., "Senior Software Engineer specializing in React").
      - About: Summarize the professional profile in 3-4 sentences.
      - Skills: Extract up to 15 key technical and soft skills.
      - Experience: Extract all professional experience (Title, Company, Duration, Description).
      - Education: Extract education details.
      - Certifications: Extract name, issuer (organization), and year.
      - Courses: Extract name, institution, and year.
      - Languages: List languages.
      - Avatar: Leave empty. The user will upload their photo manually.
      - Age: Extract candidate age in years if explicitly stated in the resume. Do NOT guess or infer age. If age is not explicitly stated, set to null.
      
      Important:
      - For Age extraction, only set the "age" field if there is an explicit mention of age or date-of-birth in the resume text. DO NOT GUESS. DO NOT INFER. DO NOT CALCULATE. ONLY EXTRACT IF EXPLICITLY PRESENT. Possible formats you can find in the resume include:
        - "Age: 32"
        - "32 years old"
        - "Born: 1993-05-01" (ISO date)
        - "32 anos"
        - "Idade: 32"
        (Where 32 obviously is just an example. The number can vary.)
    `;

    // Delegate the actual Gemini call to a server-side API route
    const response = await fetch('/api/parse-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, filePart }),
    });

    if (!response.ok) {
      // Rate limiting is expected for anonymous visitors — say so plainly rather
      // than blaming the file, which is what the generic catch below would do.
      if (response.status === 429) {
        const err = new Error('Too many uploads right now. Please wait a minute and try again.');
        (err as Error & { userFacing?: boolean }).userFacing = true;
        throw err;
      }
      throw new Error('Failed to parse resume');
    }

    const parsedData = await response.json();
    return parsedData as ProfileData;

  } catch (error) {
    console.error("Resume Parsing Error:", error);
    if (error instanceof Error && (error as Error & { userFacing?: boolean }).userFacing) throw error;
    throw new Error("Failed to parse resume. Please ensure the file is readable.");
  }
};
