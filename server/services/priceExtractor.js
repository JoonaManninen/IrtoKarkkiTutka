import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function extractCandyPriceFromImage(buffer, mimeType) {
  const base64Image = buffer.toString("base64");

  const prompt = `
You are analyzing a photo of a Finnish supermarket shelf price tag or shopping receipt for pick-and-mix candy (irtokarkki / irtonamut / lösgodis).
Extract the price per kilogram (€/kg), store name, chain, and brand if visible.

Return ONLY valid JSON with this exact schema:
{
  "pricePerKg": number or null,
  "storeName": string or null,
  "chain": "Prisma" | "K-Citymarket" | "K-Supermarket" | "K-Market" | "S-Market" | "Alepa" | "Sale" | "Lidl" | "Tokmanni" | "R-Kioski" | "Other",
  "brand": string or null,
  "isWeekendPromo": boolean
}
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      { text: prompt },
      {
        inlineData: {
          mimeType,
          data: base64Image,
        },
      },
    ],
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text);
}