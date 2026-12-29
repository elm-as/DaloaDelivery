/**
 * Sonnerie des alertes de course.
 * Les navigateurs refusent tout son tant que la personne n'a pas touché la page :
 * un seul contexte audio est gardé, et débloqué au premier appui.
 */
type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;
let ringTimer: number | null = null;

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext || (window as AudioWindow).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  return ctx;
}

/** À appeler une fois : prépare le son dès le premier appui sur la page. */
export function unlockCourseSoundOnFirstTouch(): () => void {
  const unlock = () => {
    void getContext()?.resume().catch(() => undefined);
  };
  window.addEventListener('pointerdown', unlock, { once: true });
  return () => window.removeEventListener('pointerdown', unlock);
}

export function playCourseSound() {
  const audio = getContext();
  if (audio) {
    void audio.resume().catch(() => undefined);
    // Trois notes montantes, jouées deux fois : reconnaissable dans la rue.
    [0, 0.65].forEach((start) => {
      [587, 784, 1047].forEach((freq, i) => {
        const t = audio.currentTime + start + i * 0.16;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.55, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.22);
        osc.start(t);
        osc.stop(t + 0.24);
      });
    });
  }
  navigator.vibrate?.([500, 200, 500]);
}

/** Sonne toutes les 3 secondes jusqu'à `stopRinging`, 30 secondes au plus. */
export function startRinging() {
  stopRinging();
  let left = 9;
  playCourseSound();
  ringTimer = window.setInterval(() => {
    if (left <= 0) {
      stopRinging();
      return;
    }
    left -= 1;
    playCourseSound();
  }, 3000);
}

export function stopRinging() {
  if (ringTimer !== null) window.clearInterval(ringTimer);
  // Rien à arrêter si rien ne sonne : le navigateur signalait une erreur à chaque page.
  if (ringTimer === null) return;
  ringTimer = null;
  navigator.vibrate?.(0);
}
