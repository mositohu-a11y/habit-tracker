import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  HABITS: 'habits_v1',
  LOGS: 'logs_v1',
  APP_STATE: 'app_state_v1',
};

export async function loadHabits() {
  const raw = await AsyncStorage.getItem(KEYS.HABITS);
  return raw ? JSON.parse(raw) : null;
}

export async function saveHabits(habits) {
  await AsyncStorage.setItem(KEYS.HABITS, JSON.stringify(habits));
}

export async function loadLogs() {
  const raw = await AsyncStorage.getItem(KEYS.LOGS);
  return raw ? JSON.parse(raw) : {};
}

export async function saveLogs(logs) {
  await AsyncStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
}

export async function loadAppState() {
  const raw = await AsyncStorage.getItem(KEYS.APP_STATE);
  return raw ? JSON.parse(raw) : {
    onboardingComplete: false,
    challengeStartDate: null,
    challengeHabitIds: [],
  };
}

export async function saveAppState(state) {
  await AsyncStorage.setItem(KEYS.APP_STATE, JSON.stringify(state));
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function dateKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

// Returns how many days of the challenge had all challenge habits completed
export function calcChallengeProgress(logs, challengeHabitIds, startDate, challengeDays = 7) {
  if (!startDate || challengeHabitIds.length === 0) return 0;
  let days = 0;
  const start = new Date(startDate);
  for (let i = 0; i < challengeDays; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = dateKey(d);
    const dayLog = logs[key] || {};
    const allDone = challengeHabitIds.every(id => {
      const entry = dayLog[id];
      return entry && entry.done;
    });
    if (allDone) days++;
  }
  return days;
}
