import { EyeRestTimer, TIMER_STATES, TIMER_MODES } from './timer.js';
import { 
  loadSettings, 
  saveAllSettings, 
  PRESETS, 
  getHistory, 
  addHistoryItem, 
  clearHistory 
} from './storage.js';
import { 
  getNotificationPermission, 
  requestNotificationPermission, 
  showNotification, 
  playSoothingChime 
} from './notification.js';

// DOM elements
const elTimerTime = document.getElementById('timer-time');
const elTimerStateLabel = document.getElementById('timer-state-label');
const elTimerSubInfo = document.getElementById('timer-sub-info');
const elProgressCircle = document.getElementById('progress-circle');

const elBtnPlayPause = document.getElementById('btn-play-pause');
const elBtnReset = document.getElementById('btn-reset');
const elBtnSkip = document.getElementById('btn-skip');

const elPreset20 = document.getElementById('preset-20');
const elPreset25 = document.getElementById('preset-25');
const elPresetCustom = document.getElementById('preset-custom');

const elCustomSettings = document.getElementById('custom-settings');
const elInputWork = document.getElementById('input-work');
const elInputRest = document.getElementById('input-rest');

const elToggleNotify = document.getElementById('toggle-notify');
const elToggleSound = document.getElementById('toggle-sound');
const elBtnSoundTest = document.getElementById('btn-sound-test');

const elPermissionBanner = document.getElementById('permission-banner');
const elBtnRequestPermission = document.getElementById('btn-request-permission');

const elTipsTitle = document.getElementById('tips-title');
const elTipsDesc = document.getElementById('tips-desc');

// History & Stats DOM
const elBtnClearHistory = document.getElementById('btn-clear-history');
const elStatTodayCount = document.getElementById('stat-today-count');
const elStatTotalRest = document.getElementById('stat-total-rest');
const elHistoryList = document.getElementById('history-list');

// SVG Path details (circumference for radius = 110: 2 * Math.PI * 110 = 691.15)
let progressCircumference = 691.15;

// State variable
let settings = loadSettings();
let timer = new EyeRestTimer(settings.workDuration, settings.restDuration);

// Initialize App
function init() {
  setupInitialUI();
  setupEventListeners();
  updateProgressCircumference();
  renderHistory();
}

function updateProgressCircumference() {
  // Read actual radius from styling or media query override
  const r = parseFloat(elProgressCircle.getAttribute('r'));
  progressCircumference = 2 * Math.PI * r;
  elProgressCircle.style.strokeDasharray = progressCircumference;
}

function setupInitialUI() {
  // Apply preset active class
  updatePresetButtonsUI();

  // Populate input fields
  elInputWork.value = Math.round(settings.workDuration / 60);
  elInputRest.value = settings.restDuration >= 60 
    ? Math.round(settings.restDuration / 60) 
    : settings.restDuration;
  
  // Custom inputs display toggle
  if (settings.preset === 'custom') {
    elCustomSettings.classList.remove('hidden');
  } else {
    elCustomSettings.classList.add('hidden');
  }

  // Toggles
  elToggleNotify.checked = settings.notificationsEnabled;
  elToggleSound.checked = settings.soundEnabled;

  // Manage Notification Banner
  checkNotificationPermissionUI();

  // Load timer details
  updateUIForMode(timer.mode);
  updateUITick(timer.timeLeft, timer.getCurrentMaxDuration());
}

function updatePresetButtonsUI() {
  [elPreset20, elPreset25, elPresetCustom].forEach(btn => btn.classList.remove('active'));
  if (settings.preset === '20-20-20') elPreset20.classList.add('active');
  else if (settings.preset === '25-5') elPreset25.classList.add('active');
  else if (settings.preset === 'custom') elPresetCustom.classList.add('active');

  // Update Tips content based on preset
  const presetConfig = PRESETS[settings.preset];
  if (presetConfig) {
    elTipsTitle.textContent = presetConfig.label;
    elTipsDesc.textContent = presetConfig.description;
  }
}

function checkNotificationPermissionUI() {
  const perm = getNotificationPermission();
  if (perm === 'default') {
    elPermissionBanner.classList.remove('hidden');
  } else {
    elPermissionBanner.classList.add('hidden');
  }
}

// Format duration into readable text (e.g. "20초", "5분")
function formatDuration(seconds) {
  if (seconds >= 60) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins}분 ${secs}초` : `${mins}분`;
  }
  return `${seconds}초`;
}

// History & Statistics rendering
function renderHistory() {
  const history = getHistory();
  const todayStr = new Date().toDateString();

  // Filter for today's logs
  const todayHistory = history.filter(item => {
    return new Date(item.timestamp).toDateString() === todayStr;
  });

  // Calculate statistics
  const todayCount = todayHistory.length;
  const todayTotalRestSeconds = todayHistory.reduce((sum, item) => sum + item.restDuration, 0);

  // Update Stats UI
  elStatTodayCount.textContent = todayCount;
  elStatTotalRest.textContent = formatDuration(todayTotalRestSeconds);

  // Update History List UI
  if (history.length === 0) {
    elHistoryList.innerHTML = `
      <li class="history-empty">아직 완료된 휴식 이력이 없습니다. 타이머를 실행해 보세요!</li>
    `;
    return;
  }

  elHistoryList.innerHTML = history.map(item => {
    const date = new Date(item.timestamp);
    const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    
    return `
      <li class="history-item">
        <div class="history-item-left">
          <span class="history-item-icon">
            <svg viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
          </span>
          <span class="history-item-title">${item.presetLabel} 완료</span>
        </div>
        <span class="history-item-time">${timeStr} (${formatDuration(item.restDuration)} 휴식)</span>
      </li>
    `;
  }).join('');
}

function setupEventListeners() {
  // Resizing progress ring adaptation
  window.addEventListener('resize', () => {
    updateProgressCircumference();
    updateUITick(timer.timeLeft, timer.getCurrentMaxDuration());
  });

  // Page visibility sync (to avoid browser throttling drift)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      timer.syncTimer();
    }
  });

  // Play / Pause
  elBtnPlayPause.addEventListener('click', () => {
    if (timer.state === TIMER_STATES.RUNNING) {
      timer.pause();
    } else {
      timer.start();
    }
  });

  // Reset
  elBtnReset.addEventListener('click', () => {
    if (confirm('타이머를 초기화하시겠습니까?')) {
      timer.reset();
    }
  });

  // Skip (Toggle mode)
  elBtnSkip.addEventListener('click', () => {
    const targetMode = timer.mode === TIMER_MODES.WORK ? TIMER_MODES.REST : TIMER_MODES.WORK;
    const modeLabel = targetMode === TIMER_MODES.WORK ? '작업' : '휴식';
    if (confirm(`${modeLabel} 모드로 전환하시겠습니까?`)) {
      timer.switchMode(targetMode);
    }
  });

  // Preset switching
  elPreset20.addEventListener('click', () => selectPreset('20-20-20'));
  elPreset25.addEventListener('click', () => selectPreset('25-5'));
  elPresetCustom.addEventListener('click', () => selectPreset('custom'));

  // Custom setting adjustments
  elInputWork.addEventListener('change', handleCustomTimeChange);
  elInputRest.addEventListener('change', handleCustomTimeChange);

  // Toggle handlers
  elToggleNotify.addEventListener('change', (e) => {
    settings.notificationsEnabled = e.target.checked;
    saveAllSettings(settings);
    if (settings.notificationsEnabled) {
      requestNotificationPermission().then(() => checkNotificationPermissionUI());
    }
  });

  elToggleSound.addEventListener('change', (e) => {
    settings.soundEnabled = e.target.checked;
    saveAllSettings(settings);
  });

  elBtnSoundTest.addEventListener('click', () => {
    playSoothingChime();
  });

  // Notification Banner Request
  elBtnRequestPermission.addEventListener('click', () => {
    requestNotificationPermission().then(permission => {
      checkNotificationPermissionUI();
      if (permission === 'granted') {
        alert('알림 권한이 허용되었습니다.');
      }
    });
  });

  // Clear History
  elBtnClearHistory.addEventListener('click', () => {
    if (confirm('모든 눈 휴식 이력 기록을 삭제하시겠습니까?')) {
      clearHistory();
      renderHistory();
    }
  });

  // Timer Core Events
  timer.addEventListener('tick', (timeLeft, maxDuration) => {
    updateUITick(timeLeft, maxDuration);
  });

  timer.addEventListener('stateChange', (state) => {
    updateUIPlayButton(state);
  });

  timer.addEventListener('modeChange', (mode) => {
    updateUIForMode(mode);
  });

  timer.addEventListener('complete', (completedMode) => {
    handleTimerCompletion(completedMode);
  });
}

// Preset selection
function selectPreset(presetName) {
  if (timer.state !== TIMER_STATES.IDLE) {
    if (!confirm('타이머가 진행 중입니다. 프리셋을 변경하고 타이머를 재시작하시겠습니까?')) {
      return;
    }
  }

  settings.preset = presetName;
  const config = PRESETS[presetName];

  if (presetName === 'custom') {
    elCustomSettings.classList.remove('hidden');
    const work = parseInt(elInputWork.value) * 60 || 20 * 60;
    const rest = parseInt(elInputRest.value) || 20; 
    settings.workDuration = work;
    settings.restDuration = rest;
  } else {
    elCustomSettings.classList.add('hidden');
    settings.workDuration = config.work;
    settings.restDuration = config.rest;
  }

  saveAllSettings(settings);
  updatePresetButtonsUI();

  timer.updateDurations(settings.workDuration, settings.restDuration);
  timer.reset();
}

// Custom input change handler
function handleCustomTimeChange() {
  if (settings.preset !== 'custom') return;
  
  const workMin = Math.max(1, parseInt(elInputWork.value) || 20);
  const restSec = Math.max(1, parseInt(elInputRest.value) || 20);
  
  elInputWork.value = workMin;
  elInputRest.value = restSec;

  settings.workDuration = workMin * 60;
  settings.restDuration = restSec;
  saveAllSettings(settings);

  timer.updateDurations(settings.workDuration, settings.restDuration);
  timer.reset();
}

// UI updates on tick
function updateUITick(timeLeft, maxDuration) {
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const timeString = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  
  elTimerTime.textContent = timeString;
  document.title = `${timeString} - 눈 휴식 타이머`;

  // Draw progress ring
  const progressRatio = timeLeft / maxDuration;
  const offset = progressCircumference * (1 - progressRatio);
  elProgressCircle.style.strokeDashoffset = offset;
}

// Toggle Play/Pause button icons
function updateUIPlayButton(state) {
  if (state === TIMER_STATES.RUNNING) {
    elBtnPlayPause.innerHTML = `
      <svg viewBox="0 0 24 24">
        <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
      </svg>
    `;
    elBtnPlayPause.setAttribute('aria-label', '일시정지');
  } else {
    elBtnPlayPause.innerHTML = `
      <svg viewBox="0 0 24 24">
        <path d="M8 5v14l11-7z"/>
      </svg>
    `;
    elBtnPlayPause.setAttribute('aria-label', '시작');
  }
}

// Dynamic Accent Color Swap
function updateUIForMode(mode) {
  const root = document.documentElement;
  if (mode === TIMER_MODES.WORK) {
    root.style.setProperty('--color-accent', 'var(--color-work)');
    root.style.setProperty('--color-accent-glow', 'var(--color-work-glow)');
    elTimerStateLabel.textContent = '집중 시간';
    elTimerSubInfo.textContent = '화면을 보고 작업하는 시간입니다.';
  } else {
    root.style.setProperty('--color-accent', 'var(--color-rest)');
    root.style.setProperty('--color-accent-glow', 'var(--color-rest-glow)');
    elTimerStateLabel.textContent = '눈 휴식 시간';
    if (settings.preset === '20-20-20') {
      elTimerSubInfo.textContent = '20피트(6m) 밖의 먼 곳을 바라보세요.';
    } else {
      elTimerSubInfo.textContent = '눈을 감고 편안하게 휴식을 취하세요.';
    }
  }
  updateProgressCircumference();
}

// Sound/Notification Trigger and Save History
function handleTimerCompletion(completedMode) {
  if (settings.soundEnabled) {
    playSoothingChime();
  }

  if (settings.notificationsEnabled) {
    if (completedMode === TIMER_MODES.WORK) {
      showNotification('눈 휴식 시간입니다! 🌿', 
        settings.preset === '20-20-20' 
          ? '20초간 먼 곳(6m 이상)을 바라보며 눈의 긴장을 풀어주세요.' 
          : '눈을 감고 편안한 휴식을 취해보세요.'
      );
    } else {
      showNotification('휴식 시간이 끝났습니다! 💼', '다시 화면 작업에 집중할 시간입니다. 힘내세요!');
    }
  }

  // **Save history item when REST phase completes**
  // A complete cycle: Work -> Rest. Once rest completes, save to history.
  if (completedMode === TIMER_MODES.REST) {
    addHistoryItem(settings.preset, settings.workDuration, settings.restDuration);
    renderHistory();
  }
}

// Start execution
document.addEventListener('DOMContentLoaded', init);
