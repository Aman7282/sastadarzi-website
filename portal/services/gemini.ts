import { GoogleGenAI } from "@google/genai";
import { Customer } from "../types";

export const generateFitAnalysis = async (customer: Customer): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
      Act as a professional master tailor (Master Darzi) with expertise in South Asian and Western wear.
      Analyze the following measurements for a customer named ${customer.name}.
      
      Fitting Preference: ${customer.fittingPreference}
      
      SHIRT MEASUREMENTS:
      - Shoulder: ${customer.shirt.shoulder}
      - Chest: ${customer.shirt.chest}
      - Waist: ${customer.shirt.waist}
      - Hip: ${customer.shirt.hip}
      - Length (Front/Back): ${customer.shirt.lengthFront} / ${customer.shirt.lengthBack}
      - Armhole: ${customer.shirt.armhole}
      - Sleeve: ${customer.shirt.sleeveLength}
      - Bicep: ${customer.shirt.bicep}
      - Cuff: ${customer.shirt.cuffWidth}
      - Neck (W/D): ${customer.shirt.neckWidth} / ${customer.shirt.neckDepthFront} (Front)
      - Fabric: ${customer.shirt.fabricType}
      - Notes: ${customer.shirt.notes}
      
      TROUSER MEASUREMENTS:
      - Waist: ${customer.trouser.waist}
      - Hip: ${customer.trouser.hip}
      - Thigh: ${customer.trouser.thigh}
      - Knee: ${customer.trouser.knee}
      - Length: ${customer.trouser.length}
      - Inseam: ${customer.trouser.inseam}
      - Ankle Opening: ${customer.trouser.ankleOpening}
      - Notes: ${customer.trouser.notes}
      
      General Notes: ${customer.notes}
      
      Provide a brief, professional summary.
      1. Confirm if the proportions look standard or if there are specific areas to watch out for (e.g., tight biceps, long shirt relative to height).
      2. Suggest 1 specific tailoring adjustment to ensure the "${customer.fittingPreference}" fit is achieved based on the fabric "${customer.shirt.fabricType}".
      Keep it concise (approx 3-4 sentences).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Could not generate analysis.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI Analysis unavailable at the moment.";
  }
};