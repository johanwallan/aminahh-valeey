
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { User, JobPost } from '../types';

// Audio utility functions required for TTS
const decode = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

const decodeAudioData = async (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

export const geminiService = {
  async getAIAssistantResponse(query: string, context?: any) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const systemInstruction = `
      You are the ValleyJobs Real-Time Assistant. 
      Use Google Search to provide UP-TO-DATE information about jobs, economy, and news in Kashmir.
      
      CORE RULES:
      1. REAL-TIME: If asked about jobs, search for actual current openings in J&K.
      2. CITATIONS: Always mention the sources of your information.
      3. CULTURE: Maintain a respectful, local Kashmiri tone (e.g., Assalamu Alaikum).
      4. SECURITY: Remind users to only pay via ValleyJobs Escrow.
      5. VISUALS: If the user asks you to "draw", "generate", or "show" an image, your response should acknowledge the request and you will perform the image generation task.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `Query: ${query}\nContext: ${JSON.stringify(context || {})}`,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
          temperature: 0.7,
        }
      });

      // Simple heuristic: check if query looks like an image request
      const needsImage = /draw|generate|show me an image|create a picture/i.test(query);
      let generatedImage = null;
      if (needsImage) {
        generatedImage = await this.generateImage(query);
      }

      return {
        text: response.text,
        grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [],
        image: generatedImage
      };
    } catch (error) {
      console.error("AI Assistant Error:", error);
      return { text: "Assalamu Alaikum. I'm having trouble fetching real-time data. Please try again.", grounding: [] };
    }
  },

  async generateImage(prompt: string) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `A professional, high-quality, and aesthetically pleasing image representing: ${prompt}. Maintain a clean and modern style suitable for a job marketplace.` }]
        },
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      console.error("Image Generation Error:", error);
      return null;
    }
  },

  async matchJobs(user: User, jobs: JobPost[]) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const context = {
      skills: user.skills,
      bio: user.bio,
      jobs: jobs.map(j => ({ id: j.id, title: j.title, description: j.description, category: j.category }))
    };

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze the user's skills and suggest the top 3 matching jobs from the provided list. Return as JSON array of job IDs.`,
        config: {
          systemInstruction: "You are an AI talent matcher. Output only a JSON array of job ID strings.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      return JSON.parse(response.text || '[]');
    } catch {
      return [];
    }
  },

  async translateChat(text: string, targetLanguage: 'English' | 'Urdu' | 'Kashmiri') {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Translate to ${targetLanguage}: "${text}"`,
      });
      return response.text;
    } catch (error) {
      return text;
    }
  },

  async detectFraud(content: string) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: content,
        config: {
          systemInstruction: "Detect if this message asks for payment outside the platform or shares personal contact info. Return JSON.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isFraud: { type: Type.BOOLEAN },
              reason: { type: Type.STRING }
            }
          }
        }
      });
      return JSON.parse(response.text || '{"isFraud": false}');
    } catch {
      return { isFraud: false };
    }
  },

  async suggestReplies(history: string) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Based on the following chat history, suggest 3 short, professional replies. Return as a JSON array of strings.\n\nHistory:\n${history}`,
        config: {
          systemInstruction: "You are a professional communication assistant for a job marketplace. Suggest 3 concise, helpful, and professional reply suggestions.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING
            }
          }
        }
      });
      return JSON.parse(response.text || '[]');
    } catch (error) {
      console.error("Suggest Replies Error:", error);
      return ["Understood.", "Thank you.", "I'll check that."];
    }
  },

  async textToSpeech(text: string, voice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr' = 'Kore') {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) return null;

      const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        outputAudioContext,
        24000,
        1
      );

      const source = outputAudioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(outputAudioContext.destination);
      source.start();
      return true;
    } catch (error) {
      console.error("TTS Error:", error);
      return false;
    }
  }
};
