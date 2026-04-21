/**
 * Audio alert using Web Audio API — no external .mp3 required.
 * Plays a two-tone descending beep on new high-confidence setup.
 */

let ctx = null

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  return ctx
}

function beep(freq, startTime, duration, gain = 0.25) {
  const c   = getCtx()
  const osc = c.createOscillator()
  const g   = c.createGain()

  osc.connect(g)
  g.connect(c.destination)

  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, startTime)

  g.gain.setValueAtTime(gain, startTime)
  g.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

  osc.start(startTime)
  osc.stop(startTime + duration)
}

export function playAlertBeep() {
  try {
    const c   = getCtx()
    const now = c.currentTime
    beep(880, now,        0.18)
    beep(660, now + 0.20, 0.22)
  } catch {
    // Silent fail — audio may be blocked before first user gesture
  }
}
