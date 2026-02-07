import { GoogleGenAI, Type, Modality } from "@google/genai";
import { UserGoal, UserMode, StorySegment } from "../types";
import { SYSTEM_INSTRUCTION_ADULT, SYSTEM_INSTRUCTION_CHILD } from "../constants";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateStoryScript = async (goal: UserGoal): Promise<StorySegment[]> => {
  const ai = getClient();
  
  const systemInstruction = goal.mode === UserMode.ADULT 
    ? SYSTEM_INSTRUCTION_ADULT 
    : SYSTEM_INSTRUCTION_CHILD;

  const prompt = `
    Recipient Name: ${goal.recipientName}
    Goal/Trait: ${goal.chiefAim}
    Obstacle/Fear: ${goal.obstacle}
    ${goal.timeline ? `Timeline: ${goal.timeline}` : ''}
    
    Generate a 3-part narrative. For each part, provide the narrative text and a detailed image generation prompt.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "The narrative text for this segment." },
            imagePrompt: { type: Type.STRING, description: "A detailed visual description for generating an image for this segment." }
          },
          required: ["text", "imagePrompt"]
        }
      }
    }
  });

  const rawSegments = JSON.parse(response.text || "[]");
  
  return rawSegments.map((seg: any, index: number) => ({
    id: index,
    text: seg.text,
    imagePrompt: seg.imagePrompt
  }));
};

export const generateIllustration = async (prompt: string, mode: UserMode): Promise<string> => {
  const ai = getClient();
  const style = mode === UserMode.ADULT 
    ? "Photorealistic, cinematic lighting, 8k resolution, highly detailed, mystical atmosphere, golden hour"
    : "Whimsical storybook illustration, soft pastel colors, dreamy, magical, warm lighting, digital art";

  const fullPrompt = `${prompt}. Style: ${style}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Using fast image model for responsiveness
      contents: {
        parts: [{ text: fullPrompt }]
      },
      config: {
        // Nano banana (flash-image) doesn't support advanced imageConfig like aspect ratio in this SDK version clearly yet without potential issues, keeping it simple.
      }
    });

    // Check for inline data first
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
       for (const part of parts) {
         if (part.inlineData && part.inlineData.data) {
           return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
         }
       }
    }
    
    // Fallback placeholder if generation fails but no error thrown
    return `https://picsum.photos/1024/1024?random=${Math.random()}`;

  } catch (error) {
    console.error("Image generation failed:", error);
    return `https://picsum.photos/1024/1024?error=true`;
  }
};

export const generateNarration = async (text: string, mode: UserMode): Promise<string | undefined> => {
  const ai = getClient();
  
  // Voices: 'Fenrir' (Deep, authoritative) for Adult, 'Puck' (Playful, gentle) or 'Kore' for Child.
  const voiceName = mode === UserMode.ADULT ? 'Fenrir' : 'Kore';

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return audioData; // Returns base64 string
  } catch (error) {
    console.error("TTS generation failed:", error);
    return undefined;
  }
};
