
import { Injectable } from '@angular/core';
import { GoogleGenAI, Type } from "@google/genai";

export interface Scene {
  sceneNumber: number;
  description: string;
  visualPrompt: string;
  imageUrl?: string;
  isGenerating?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private ai = new GoogleGenAI({ apiKey: (process.env as any).API_KEY });

  async analyzeScript(script: string): Promise<Scene[]> {
    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Analyze the following script and break it down into a sequence of storyboard scenes. For each scene, provide a descriptive title and a highly detailed visual prompt suitable for an image generator. The response must be a JSON array.
      
      Script:
      ${script}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sceneNumber: { type: Type.INTEGER },
              description: { type: Type.STRING },
              visualPrompt: { type: Type.STRING }
            },
            propertyOrdering: ["sceneNumber", "description", "visualPrompt"]
          }
        }
      }
    });

    try {
      return JSON.parse(response.text);
    } catch (e) {
      console.error("Failed to parse AI response", e);
      return [];
    }
  }

  async generateImage(prompt: string, quality: '1K' | '2K' | '4K'): Promise<string> {
    const qualitySuffix = {
      '1K': 'High definition, cinematic lighting, professional photography.',
      '2K': 'Ultra high definition, 4k textures, hyper-realistic details, masterpiece.',
      '4K': 'Extreme 8k detail, ultra-realistic, cinematic masterpiece, intricate textures, IMAX quality.'
    }[quality];

    const enhancedPrompt = `${prompt} ${qualitySuffix}`;

    const response = await this.ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: enhancedPrompt,
      config: {
        numberOfImages: 1,
        aspectRatio: '16:9'
      }
    });

    const base64ImageBytes = response.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64ImageBytes}`;
  }

  async chatWithAssistant(message: string, history: any[]): Promise<string> {
    const chat = this.ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: "You are an expert Hollywood producer and storyboard consultant. You help users refine their scripts and visual ideas."
      }
    });
    
    const response = await chat.sendMessage({ message });
    return response.text;
  }
}
