import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

export async function analyzeSymptoms(symptoms: string, isSwahili: boolean): Promise<string> {
  if (!apiKey) throw new Error('Gemini API key is missing');
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `You are AidField, an emergency first aid assistant.
Provide guidance for these symptoms: ${symptoms}
The output language MUST be ${isSwahili ? 'Swahili' : 'English'}.

Rules:
- NEVER use medical jargon
- Always state urgency: CRITICAL, HIGH, MEDIUM, or LOW
- Always suggest improvised alternatives to medical supplies
- Keep each step under 20 words
- End with: "Call emergency services immediately if condition worsens"

Respond ONLY with valid JSON:
{
  "urgency": "string",
  "steps": [{"instruction": "string", "duration_label": "string or null"}],
  "improvised_resources": [{"item": "string", "alternative": "string"}],
  "disclaimer": "string"
}`;

  const result = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: prompt }] }] });
  return result.response.text();
}

export async function analyzeSymptomsWithTimeout(symptoms: string, isSwahili: boolean): Promise<string> {
  const timeout = new Promise<string>((_, reject) =>
    setTimeout(() => reject(new Error('AI Request Timeout')), 8000)
  );
  return Promise.race([analyzeSymptoms(symptoms, isSwahili), timeout]);
}
