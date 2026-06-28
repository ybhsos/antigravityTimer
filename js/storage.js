export const STORAGE_KEYS = {
  PRESET: 'eye_rest_preset',
  WORK_DURATION: 'eye_rest_work_duration', // in seconds
  REST_DURATION: 'eye_rest_rest_duration', // in seconds
  NOTIFICATIONS: 'eye_rest_notifications_enabled',
  SOUND: 'eye_rest_sound_enabled',
  HISTORY: 'eye_rest_history'
};

// Standard presets definition
export const PRESETS = {
  '20-20-20': {
    work: 20 * 60, // 20 minutes
    rest: 20,      // 20 seconds
    label: '20-20-20 규칙',
    description: '20분 작업 후, 20피트(6m) 먼 곳을 20초간 바라봅니다.'
  },
  '25-5': {
    work: 25 * 60, // 25 minutes
    rest: 5 * 60,  // 5 minutes
    label: '25-5 포모도로',
    description: '25분 작업 후, 5분 동안 편안하게 눈을 감고 휴식합니다.'
  },
  'custom': {
    work: 20 * 60,
    rest: 20,
    label: '사용자 설정',
    description: '원하는 시간만큼 작업하고 휴식합니다.'
  }
};

export function getSetting(key, defaultValue) {
  const value = localStorage.getItem(key);
  if (value === null) return defaultValue;
  try {
    return JSON.parse(value);
  } catch (e) {
    return value;
  }
}

export function saveSetting(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSettings() {
  const preset = getSetting(STORAGE_KEYS.PRESET, '20-20-20');
  
  // Default values based on preset
  const defaultWork = PRESETS[preset] ? PRESETS[preset].work : PRESETS['20-20-20'].work;
  const defaultRest = PRESETS[preset] ? PRESETS[preset].rest : PRESETS['20-20-20'].rest;

  return {
    preset,
    workDuration: getSetting(STORAGE_KEYS.WORK_DURATION, defaultWork),
    restDuration: getSetting(STORAGE_KEYS.REST_DURATION, defaultRest),
    notificationsEnabled: getSetting(STORAGE_KEYS.NOTIFICATIONS, true),
    soundEnabled: getSetting(STORAGE_KEYS.SOUND, true)
  };
}

export function saveAllSettings(settings) {
  saveSetting(STORAGE_KEYS.PRESET, settings.preset);
  saveSetting(STORAGE_KEYS.WORK_DURATION, settings.workDuration);
  saveSetting(STORAGE_KEYS.REST_DURATION, settings.restDuration);
  saveSetting(STORAGE_KEYS.NOTIFICATIONS, settings.notificationsEnabled);
  saveSetting(STORAGE_KEYS.SOUND, settings.soundEnabled);
}

// History API
export function getHistory() {
  return getSetting(STORAGE_KEYS.HISTORY, []);
}

export function addHistoryItem(presetName, workDuration, restDuration) {
  const history = getHistory();
  const newItem = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    presetName,
    presetLabel: PRESETS[presetName]?.label || '사용자 설정',
    workDuration,
    restDuration
  };
  
  // Prepend to history and limit to 50 items
  const updatedHistory = [newItem, ...history].slice(0, 50);
  saveSetting(STORAGE_KEYS.HISTORY, updatedHistory);
  return updatedHistory;
}

export function clearHistory() {
  saveSetting(STORAGE_KEYS.HISTORY, []);
  return [];
}
