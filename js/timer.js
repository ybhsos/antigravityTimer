export const TIMER_STATES = {
  IDLE: 'idle',
  RUNNING: 'running',
  PAUSED: 'paused'
};

export const TIMER_MODES = {
  WORK: 'work',
  REST: 'rest'
};

export class EyeRestTimer {
  constructor(workSeconds, restSeconds) {
    this.workDuration = workSeconds;
    this.restDuration = restSeconds;
    
    this.state = TIMER_STATES.IDLE;
    this.mode = TIMER_MODES.WORK; // Start with work mode
    this.timeLeft = workSeconds;  // Remaining time in seconds
    
    this.timerId = null;
    this.endTime = null;          // Absolute end timestamp
    this.pausedTimeLeft = null;   // Stored duration when paused
    
    // Event listeners
    this.listeners = {
      tick: [],
      stateChange: [],
      modeChange: [],
      complete: []
    };
  }

  // Update timer durations
  updateDurations(workSeconds, restSeconds) {
    this.workDuration = workSeconds;
    this.restDuration = restSeconds;
    if (this.state === TIMER_STATES.IDLE) {
      this.reset();
    }
  }

  // Event Subscription
  addEventListener(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
  }

  emit(event, ...args) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(...args));
    }
  }

  // Timer actions
  start() {
    if (this.state === TIMER_STATES.RUNNING) return;

    this.state = TIMER_STATES.RUNNING;
    
    // Calculate precise end time
    const duration = this.pausedTimeLeft !== null ? this.pausedTimeLeft : this.timeLeft;
    this.endTime = Date.now() + (duration * 1000);
    this.pausedTimeLeft = null;

    this.emit('stateChange', this.state);
    
    // Start interval
    this.tick();
    this.timerId = setInterval(() => this.tick(), 200);
  }

  pause() {
    if (this.state !== TIMER_STATES.RUNNING) return;
    
    this.state = TIMER_STATES.PAUSED;
    clearInterval(this.timerId);
    this.timerId = null;
    
    // Save remaining seconds
    this.pausedTimeLeft = Math.max(0, Math.ceil((this.endTime - Date.now()) / 1000));
    this.timeLeft = this.pausedTimeLeft;

    this.emit('stateChange', this.state);
  }

  reset() {
    clearInterval(this.timerId);
    this.timerId = null;
    this.state = TIMER_STATES.IDLE;
    this.pausedTimeLeft = null;
    this.endTime = null;
    
    // Reset to start of current mode
    this.timeLeft = this.mode === TIMER_MODES.WORK ? this.workDuration : this.restDuration;
    
    this.emit('stateChange', this.state);
    this.emit('tick', this.timeLeft, this.getCurrentMaxDuration());
  }

  switchMode(newMode) {
    if (this.mode === newMode) return;
    
    this.mode = newMode;
    this.reset();
    this.emit('modeChange', this.mode);
  }

  // Core tick logic called every interval
  tick() {
    if (this.state !== TIMER_STATES.RUNNING) return;

    const now = Date.now();
    const diff = this.endTime - now;
    
    if (diff <= 0) {
      // Completed current mode!
      this.timeLeft = 0;
      this.emit('tick', 0, this.getCurrentMaxDuration());
      this.completeMode();
    } else {
      const currentSeconds = Math.ceil(diff / 1000);
      if (currentSeconds !== this.timeLeft) {
        this.timeLeft = currentSeconds;
        this.emit('tick', this.timeLeft, this.getCurrentMaxDuration());
      }
    }
  }

  // Handle visibility change (re-sync timeline)
  syncTimer() {
    if (this.state === TIMER_STATES.RUNNING && this.endTime) {
      const now = Date.now();
      const diff = this.endTime - now;
      if (diff <= 0) {
        this.timeLeft = 0;
        this.emit('tick', 0, this.getCurrentMaxDuration());
        this.completeMode();
      } else {
        this.timeLeft = Math.ceil(diff / 1000);
        this.emit('tick', this.timeLeft, this.getCurrentMaxDuration());
      }
    }
  }

  completeMode() {
    clearInterval(this.timerId);
    this.timerId = null;
    this.state = TIMER_STATES.IDLE;
    
    const completedMode = this.mode;
    
    // Alternate mode
    this.mode = completedMode === TIMER_MODES.WORK ? TIMER_MODES.REST : TIMER_MODES.WORK;
    this.timeLeft = this.mode === TIMER_MODES.WORK ? this.workDuration : this.restDuration;
    this.endTime = null;
    this.pausedTimeLeft = null;

    this.emit('complete', completedMode);
    this.emit('stateChange', this.state);
    this.emit('modeChange', this.mode);
    this.emit('tick', this.timeLeft, this.getCurrentMaxDuration());
  }

  getCurrentMaxDuration() {
    return this.mode === TIMER_MODES.WORK ? this.workDuration : this.restDuration;
  }
}
