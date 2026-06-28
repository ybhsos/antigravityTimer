// Web Audio API Sound Synthesizer (Gentle, soothing chime)
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Plays a gentle, organic bell sound using oscillators and envelope gain.
 * Frequencies: E5 (659.25 Hz) followed by A5 (880 Hz) for a relaxing sound.
 */
export function playSoothingChime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Helper to play a single chime note
    const playNote = (frequency, delay, duration) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator(); // Sub-harmonics for warmth
      const gainNode = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(frequency, now + delay);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(frequency / 2, now + delay); // Sub-octave

      // Exponential decay envelope
      gainNode.gain.setValueAtTime(0, now + delay);
      gainNode.gain.linearRampToValueAtTime(0.2, now + delay + 0.05); // Soft attack
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + delay + duration); // Long decay

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start(now + delay);
      osc2.start(now + delay);

      osc1.stop(now + delay + duration);
      osc2.stop(now + delay + duration);
    };

    // Play double bell chime (relaxing Interval)
    playNote(523.25, 0, 1.5);    // C5
    playNote(659.25, 0.2, 1.8);  // E5
    playNote(783.99, 0.4, 2.0);  // G5
  } catch (error) {
    console.error('Audio playback failed:', error);
  }
}

/**
 * Checks Notification permission status
 */
export function getNotificationPermission() {
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * Requests Notification permission
 */
export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  
  const permission = await Notification.requestPermission();
  return permission;
}

/**
 * Displays a system notification
 */
export function showNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  try {
    const notification = new Notification(title, {
      body: body,
      icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%235da881"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>',
      tag: 'eye-rest-timer',
      silent: true // We play our custom audio chime, so suppress system sound
    });

    notification.onclick = function() {
      window.focus();
      this.close();
    };
  } catch (e) {
    // Falls back to service worker registration if direct notification is blocked
    navigator.serviceWorker?.ready.then(registration => {
      registration.showNotification(title, { body });
    });
  }
}
