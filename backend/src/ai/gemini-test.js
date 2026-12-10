import 'dotenv/config';
import {GoogleGenAI} from '@google/genai';

const formatPlainText = (text) => text
  .replace(/```(?:[a-zA-Z0-9_-]+)?/g, "")
  .replace(/`([^`]*)`/g, "$1")
  .replace(/^\s{0,3}#{1,6}\s*/gm, "")
  .replace(/\*\*(.*?)\*\*/gs, "$1")
  .replace(/__(.*?)__/gs, "$1")
  .replace(/(^|[\s(])\*([^*\n]+)\*(?=$|[\s).,!?:;])/g, "$1$2")
  .replace(/\*\*/g, "")
  .replace(/__/g, "")
  .trim();

export async function analyzeContent(content) {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const ai = new GoogleGenAI({apiKey: GEMINI_API_KEY});
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: content,
  });
  return formatPlainText(response.text ?? "");
}
