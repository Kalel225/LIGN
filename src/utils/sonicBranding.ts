/**
 * LIGN Sonic Branding (Doc 02, Section 2):
 * Signature sonore 0,4 s : double impulsion acoustique, mate et nette,
 * simulant le verrouillage mécanique d'un composant de précision.
 */
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function triggerMechanicalPulse(
  ctx: AudioContext,
  startTime: number,
  baseFreq: number,
  gainPeak: number
) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, startTime + 0.065);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, startTime);
  filter.Q.setValueAtTime(1.8, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.085);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + 0.095);
}

export function playLignLockSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // First mechanical detent (0ms) + Second crisp locking impulse (145ms), total decay ~0.4s
  triggerMechanicalPulse(ctx, now, 520, 0.22);
  triggerMechanicalPulse(ctx, now + 0.145, 780, 0.28);
}

export function playKeypadTick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  triggerMechanicalPulse(ctx, now, 380, 0.08);
}

export function formatFCFA(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

export function generateOtpCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateOrderId(): { id: string; magicCode: string } {
  const num = Math.floor(1000 + Math.random() * 8999);
  return {
    id: `LG-${num}`,
    magicCode: `${num}`,
  };
}

export function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
