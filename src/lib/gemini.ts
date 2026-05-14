import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export interface Claim {
  text: string;
  verdict: 'True' | 'False' | 'Mixed' | 'Unverified';
  explanation: string;
  sources: { title: string; url: string }[];
}

export interface FactCheckResult {
  summary: string;
  claims: Claim[];
}

export async function factCheckVideo(videoTitle: string, videoUrl: string) {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the environment.");
  }

  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze the YouTube video titled "${videoTitle}" at URL: ${videoUrl}.
    Identify 3-5 major factual claims made in this video (or common claims associated with its specific topic/title if you cannot see the video directly).
    For each claim, perform a rigorous fact-check using your search grounding tool.
    
    Provide the result in the following JSON format:
    {
      "summary": "A concise overall assessment of the video's accuracy.",
      "claims": [
        {
          "text": "The specific claim being checked",
          "verdict": "True" | "False" | "Mixed" | "Unverified",
          "explanation": "Detailed explanation of why this verdict was reached, citing specific evidence.",
          "sources": [{"title": "Source name", "url": "Direct link"}]
        }
      ]
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            claims: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  verdict: { type: Type.STRING, enum: ["True", "False", "Mixed", "Unverified"] },
                  explanation: { type: Type.STRING },
                  sources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        url: { type: Type.STRING }
                      }
                    }
                  }
                },
                required: ["text", "verdict", "explanation", "sources"]
              }
            }
          },
          required: ["summary", "claims"]
        }
      }
    });

    const resultText = response.text || "{}";
    const parsed: FactCheckResult = JSON.parse(resultText);
    
    // Supplement sources with grounding metadata if available
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (groundingChunks) {
      // We could intelligently map these, but the model usually puts them in the JSON if prompted.
      // We'll trust the model's structured output for now.
    }

    return parsed;
  } catch (error) {
    console.error("Fact check failed:", error);
    throw error;
  }
}
