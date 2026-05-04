export interface Category {
  id: number;
  name: string;
  name_sw: string;
  icon: string;
  color: string;
  scenario_count: number;
  description?: string;
}

export interface Scenario {
  id: number;
  category_id: number;
  title: string;
  title_sw: string;
  description: string;
  description_sw: string;
  keywords: string;
  urgency_level: 'low' | 'medium' | 'high' | 'critical';
  is_critical: boolean | number;
  step_count: number;
}

export interface Step {
  id: number;
  scenario_id: number;
  step_number: number;
  instruction: string;
  instruction_sw: string;
  duration_seconds: number | null;
  duration_label: string | null;
  urgency_level: string | null;
}

export interface ImprovisedResource {
  id: number;
  scenario_id: number;
  item: string;
  alternative: string;
  notes?: string | null;
}

export interface HistoryEntry {
  id: number;
  scenario_id: number | null;
  query_text: string | null;
  response_type: 'offline' | 'ai' | 'training';
  ai_analysis: string | null;
  started_at: string;
  completed_at: string | null;
  is_bookmarked: boolean | number;
}

export interface UserSettings {
  language: 'en' | 'sw';
  tts_speed: number;
  ai_enabled: boolean;
  emergency_numbers: string;
  offline_only_mode: boolean;
}

export interface ScenarioResult {
  scenario: Scenario;
  steps: Step[];
  resources: ImprovisedResource[];
  score?: number;
}
