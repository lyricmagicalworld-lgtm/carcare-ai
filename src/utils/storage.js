import { createInitialSeedData } from '../data/seedData';

const STORAGE_KEY = 'carcare_ai_state_v1';

export function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedData();
      saveAppState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.vehicles) ||
      parsed.vehicles.length === 0 ||
      !Array.isArray(parsed.treatments) ||
      !Array.isArray(parsed.reminders)
    ) {
      const seed = createInitialSeedData();
      saveAppState(seed);
      return seed;
    }
    return parsed;
  } catch {
    return createInitialSeedData();
  }
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function resetAppStateToDemo() {
  const seed = createInitialSeedData();
  saveAppState(seed);
  return seed;
}
