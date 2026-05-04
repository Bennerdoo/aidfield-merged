import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { UserSettings, HistoryEntry, ScenarioResult } from '../types';

interface AppState {
  connectivity: { isOnline: boolean; isAIReady: boolean };
  settings: UserSettings;
  history: HistoryEntry[];
  activeScenario: ScenarioResult | null;
  ttsActive: boolean;
}

type Action =
  | { type: 'SET_CONNECTIVITY'; payload: { isOnline: boolean; isAIReady: boolean } }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<UserSettings> }
  | { type: 'ADD_HISTORY'; payload: HistoryEntry }
  | { type: 'SET_SCENARIO'; payload: ScenarioResult | null }
  | { type: 'TOGGLE_TTS'; payload: boolean };

const initialState: AppState = {
  connectivity: { isOnline: true, isAIReady: true },
  settings: {
    language: 'en',
    tts_speed: 0.85,
    ai_enabled: true,
    emergency_numbers: '999,112',
    offline_only_mode: false,
  },
  history: [],
  activeScenario: null,
  ttsActive: false,
};

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_CONNECTIVITY': return { ...state, connectivity: action.payload };
    case 'UPDATE_SETTINGS':  return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'ADD_HISTORY':      return { ...state, history: [action.payload, ...state.history] };
    case 'SET_SCENARIO':     return { ...state, activeScenario: action.payload };
    case 'TOGGLE_TTS':       return { ...state, ttsActive: action.payload };
    default:                 return state;
  }
}

interface AppContextProps { state: AppState; dispatch: React.Dispatch<Action>; }
const AppContext = createContext<AppContextProps | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
