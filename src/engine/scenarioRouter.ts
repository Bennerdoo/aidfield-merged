import { getAllScenarios } from '../database/db';
import { ScenarioResult } from '../types';

export async function routeQueryOffline(query: string): Promise<ScenarioResult[]> {
  const scenarios = await getAllScenarios();
  const queryLower = query.toLowerCase();
  const words = queryLower.split(/[\s,]+/).filter(w => w.length > 2);

  const scored = scenarios
    .map(sc => {
      const searchText = `${sc.title} ${sc.description} ${sc.keywords}`.toLowerCase();
      let score = 0;
      for (const word of words) {
        if (searchText.includes(word)) score += 1;
        if (sc.title.toLowerCase().includes(word)) score += 2;
        if (sc.keywords.toLowerCase().includes(word)) score += 1;
      }
      if (sc.is_critical) score += 0.5;
      return { scenario: sc, steps: [], resources: [], score };
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 5);
}
