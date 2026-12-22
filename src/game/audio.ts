type SfxName = 'boom' | 'crit' | 'trombone' | 'click' | 'win' | 'lose'

let audioCtx: AudioContext | null = null
let isMuted = false
let currentAudio: HTMLAudioElement | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const Ctor = window.AudioContext
    if (!Ctor) return null
    audioCtx = new Ctor()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

export function setMuted(muted: boolean): void {
  isMuted = muted
  if (muted) stopVoice()
}

export function getMuted(): boolean {
  return isMuted
}

export function unlockAudio(): void {
  getCtx()
}

export function playSfx(name: SfxName): void {
  if (isMuted) return
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime

  if (name === 'click') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.05)
    gain.gain.setValueAtTime(0.15, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.06)
    return
  }

  if (name === 'boom') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(140, now)
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42)
    gain.gain.setValueAtTime(0.55, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.5)
    return
  }

  if (name === 'crit') {
    const freqs = [392, 493.88, 587.33, 783.99]
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f, now + i * 0.04)
      gain.gain.setValueAtTime(0.12, now + i * 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.25)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.04)
      osc.stop(now + i * 0.04 + 0.26)
    })
    return
  }

  if (name === 'trombone') {
    const notes = [293.66, 277.18, 261.63, 246.94]
    notes.forEach((f, i) => {
      const start = now + i * 0.17
      const dur = i === 3 ? 0.45 : 0.15
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f, start)
      if (i === 3) osc.frequency.linearRampToValueAtTime(f - 18, start + dur)
      gain.gain.setValueAtTime(0.11, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + dur + 0.02)
    })
    return
  }

  if (name === 'win') {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, i) => {
      const start = now + i * 0.09
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.18, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.32)
    })
    return
  }

  if (name === 'lose') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(160, now)
    osc.frequency.linearRampToValueAtTime(95, now + 0.45)
    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.5)
  }
}

export function stopVoice(): void {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio = null
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

export function speakLine(text: string, voiceUrl?: string): void {
  if (isMuted || !text.trim()) return
  stopVoice()

  if (voiceUrl) {
    const audio = new Audio(voiceUrl)
    currentAudio = audio
    audio.play().catch(() => speakBrowser(text))
    return
  }

  speakBrowser(text)
}

function speakBrowser(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const utter = new SpeechSynthesisUtterance(text)
  utter.rate = 1.12
  utter.pitch = 0.92
  const voices = window.speechSynthesis.getVoices()
  const preferred = voices.find((v) => v.lang.startsWith('en') && !v.name.includes('Zira'))
  if (preferred) utter.voice = preferred
  window.speechSynthesis.speak(utter)
}
