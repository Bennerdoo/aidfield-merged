import { GoogleGenerativeAI } from '@google/generative-ai';

const geminiApiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
const openRouterApiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || '';

const genAI = new GoogleGenerativeAI(geminiApiKey);

export async function analyzeSymptoms(symptoms: string, isSwahili: boolean): Promise<string> {
  const systemPrompt = `You are AidField, an emergency first aid assistant.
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

  try {
    if (!geminiApiKey) throw new Error('Gemini API key is missing');
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    const result = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: systemPrompt }] }] });
    return result.response.text();
  } catch (error) {
    if (!openRouterApiKey) {
      throw new Error(`Gemini failed and no OpenRouter fallback key provided. Original error: ${error}`);
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openRouterApiKey}`,
        'HTTP-Referer': 'https://aidfield.app',
        'X-Title': 'AidField',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [{ role: 'user', content: systemPrompt }],
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenRouter fallback failed with status: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('OpenRouter response malformed');
    
    return content;
  }
}

export async function analyzeSymptomsWithTimeout(symptoms: string, isSwahili: boolean): Promise<string> {
  const timeout = new Promise<string>((_, reject) =>
    setTimeout(() => reject(new Error('AI Request Timeout')), 8000)
  );
  return Promise.race([analyzeSymptoms(symptoms, isSwahili), timeout]);
}
