import { ScenarioResult, Scenario, Step, ImprovisedResource } from '../types';

export function parseGeminiResponse(rawText: string, originalQuery: string): ScenarioResult | null {
  try {
    let clean = rawText.trim()
      .replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
    const data = JSON.parse(clean);

    const scenario: Scenario = {
      id: Math.floor(Math.random() * 10000) + 1000,
      category_id: 0,
      title: 'AI Analysis',
      title_sw: 'Uchambuzi wa AI',
      description: `Symptoms: ${originalQuery}`,
      description_sw: `Dalili: ${originalQuery}`,
      keywords: '',
      urgency_level: (data.urgency?.toLowerCase() as any) || 'medium',
      is_critical: data.urgency?.toLowerCase() === 'critical',
      step_count: data.steps?.length || 0,
    };

    const steps: Step[] = (data.steps || []).map((st: any, i: number) => ({
      id: i + 1,
      scenario_id: scenario.id,
      step_number: i + 1,
      instruction: st.instruction,
      instruction_sw: st.instruction,
      duration_seconds: null,
      duration_label: st.duration_label || null,
      urgency_level: null,
    }));

    const resources: ImprovisedResource[] = (data.improvised_resources || []).map((res: any, i: number) => ({
      id: i + 1,
      scenario_id: scenario.id,
      item: res.item,
      alternative: res.alternative,
      notes: null,
    }));

    return { scenario, steps, resources };
  } catch (e) {
    console.error('Failed to parse Gemini response:', e);
    return null;
  }
}
