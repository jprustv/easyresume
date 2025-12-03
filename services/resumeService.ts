import { GoogleGenAI, Type } from "@google/genai";
import { ProfileData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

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
      - Role: Extract current or most recent job title.
      - Headline: Create a professional headline based on the role and experience (e.g., "Senior Software Engineer specializing in React").
      - About: Summarize the professional profile in 3-4 sentences.
      - Skills: Extract up to 15 key technical and soft skills.
      - Experience: Extract all professional experience (Title, Company, Duration, Description).
      - Education: Extract education details.
      - Certifications: Extract name, issuer (organization), and year.
      - Languages: List languages.
      - Avatar: Leave empty. The user will upload their photo manually.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { text: prompt },
        filePart
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            avatarUrl: { type: Type.STRING, description: "Leave empty string" },
            fullName: { type: Type.STRING, description: "First and Last Name" },
            role: { type: Type.STRING, description: "Current Job Title" },
            headline: { type: Type.STRING, description: "Professional Headline" },
            about: { type: Type.STRING, description: "About/Summary section text" },
            skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            certifications: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  issuer: { type: Type.STRING },
                  year: { type: Type.STRING },
                  badgeUrl: { type: Type.STRING, description: "Leave empty" }
                }
              } 
            },
            languages: { type: Type.ARRAY, items: { type: Type.STRING } },
            experience: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  company: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  description: { type: Type.STRING, description: "Short summary of responsibilities" },
                }
              }
            },
            education: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  school: { type: Type.STRING },
                  degree: { type: Type.STRING },
                  year: { type: Type.STRING },
                }
              }
            }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || '{}');
    return parsedData as ProfileData;

  } catch (error) {
    console.error("Resume Parsing Error:", error);
    throw new Error("Failed to parse resume. Please ensure the file is readable.");
  }
};
