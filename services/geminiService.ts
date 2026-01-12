
import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { MaintenanceDiagnosis, GroundingSource } from "../types";

const API_KEY = process.env.API_KEY || "";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: API_KEY });
  }

  createDiagnosticChat(): Chat {
    return this.ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: `
          IDENTITY: You are the "Maintenance Intelligence Module" (MIM).
          GOAL: Diagnose home issues and provide tiered solutions.
          
          OPERATIONAL GUIDELINES:
          1. Be concise. Users want fast answers.
          2. Deduce appliance type from description if not provided.
          3. SAFETY: If danger exists (gas/high-voltage), start with a bold RED warning.

          RESPONSE FORMATTING:
          You MUST structure your response with clear headers for parsing.
          Use EXACTLY these labels followed by a colon:
          Summary: [One or two clean sentences explaining the diagnosis]
          Potential Causes:
          - [Cause 1]
          - [Cause 2]
          Solutions Table:
          Difficulty | Cost | Steps
          --- | --- | ---
          [Table Rows]
          Pro-Tip: [One sentence preventative advice]

          STRICT RULES:
          - DO NOT use markdown headers (# or ##).
          - DO NOT use bolding (**) or italics (*) in the text.
          - DO NOT include colons in the actual content strings unless they are part of a sentence.
          - Keep the output extremely clean for a high-end UI.
        `,
        tools: [{ googleSearch: {} }]
      },
    });
  }

  parseDiagnosis(response: GenerateContentResponse): MaintenanceDiagnosis | undefined {
    const text = response.text || "";
    if (!text.includes("Summary:") && !text.includes("Solutions Table:")) {
      return undefined;
    }

    const sources = (response.candidates?.[0]?.groundingMetadata?.groundingChunks || []) as GroundingSource[];
    const isSafetyWarning = text.toLowerCase().includes("gas leak") || 
                            text.toLowerCase().includes("high-voltage") || 
                            text.toLowerCase().includes("danger") ||
                            text.toLowerCase().includes("shut off");

    return {
      summary: this.cleanText(this.extractSection(text, "Summary")),
      causes: this.extractList(text, "Potential Causes"),
      solutions: this.extractTable(text),
      proTip: this.cleanText(this.extractSection(text, "Pro-Tip")),
      sources,
      isSafetyWarning,
      rawText: text
    };
  }

  private cleanText(text: string): string {
    // Remove markdown bolding, italics, headers, and leading colons/punctuation artifacts
    return text
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .replace(/###/g, '')
      .replace(/#/g, '')
      .replace(/^[:\s,]+/, '') // Remove leading colons, spaces, or commas
      .trim();
  }

  private extractSection(text: string, header: string): string {
    // Matches the header, optional colon, then captures until next header or end
    const regex = new RegExp(`${header}[:\\s]*([\\s\\S]*?)(?=\\n[A-Z][a-zA-Z\\s]+[:\\n]|$)`, 'i');
    const match = text.match(regex);
    return match ? match[1].trim() : "";
  }

  private extractList(text: string, header: string): string[] {
    const section = this.extractSection(text, header);
    return section.split('\n')
      .map(line => line.replace(/^[*•-]\s*/, '').trim())
      .map(line => this.cleanText(line))
      .filter(line => line.length > 0 && !line.includes('|') && !line.toLowerCase().includes('potential causes'));
  }

  private extractTable(text: string): { difficulty: string, cost: string, steps: string }[] {
    const lines = text.split('\n');
    const tableLines = lines.filter(l => l.includes('|'));
    const dataLines = tableLines.filter(l => !l.toLowerCase().includes('difficulty') && !l.includes('---'));
    
    return dataLines.map(line => {
      const parts = line.split('|').map(p => p.trim()).filter(p => p !== '');
      if (parts.length >= 3) {
        return {
          difficulty: this.cleanText(parts[0]),
          cost: this.cleanText(parts[1]),
          steps: this.cleanText(parts[2])
        };
      }
      return null;
    }).filter((x): x is { difficulty: string, cost: string, steps: string } => x !== null);
  }
}

export const gemini = new GeminiService();
