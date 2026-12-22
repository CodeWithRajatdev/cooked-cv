type SfxName = 'boom' | 'crit' | 'trombone' | 'click' | 'win' | 'lose'

let audioCtx: AudioContext | null = null
let isMuted = false
let isBgmMuted = false
let currentAudio: HTMLAudioElement | null = null
let bgmAudio: HTMLAudioElement | null = null
let bgmTimer: number | null = null
let bgmStep = 0

// 16-step 8-bit retro boss-fight loop (D minor chiptune)
const LEAD_HZ = [
  293.66, 0, 349.23, 440, 523.25, 0, 440, 349.23,
  329.63, 0, 392, 440, 587.33, 523.25, 440, 0,
]
const BASS_HZ = [
  146.83, 146.83, 146.83, 146.83, 116.54, 116.54, 116.54, 116.54,
  130.81, 130.81, 130.81, 130.81, 110, 110, 130.81, 146.83,
]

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
  if (muted) {
    stopVoice()
    stopBgm()
  }
}

export function getMuted(): boolean {
  return isMuted
}

export function setBgmMuted(muted: boolean): void {
  isBgmMuted = muted
  if (muted) {
    stopBgm()
  } else if (!isMuted) {
    startBgm()
  }
}

export function getBgmMuted(): boolean {
  return isBgmMuted
}

export function unlockAudio(): void {
  getCtx()
}

export function startBgm(): void {
  if (isMuted || isBgmMuted || typeof window === 'undefined') return
  if (bgmAudio || bgmTimer !== null) return

  // Prefer user's FlowMusic track at public/assets/bgm.mp3; fall back cleanly to 8-bit chiptune loop
  const track = new Audio('/assets/bgm.mp3')
  track.loop = true
  track.volume = 0.2
  bgmAudio = track
  track.play().catch(() => {
    if (bgmAudio === track) bgmAudio = null
    startChiptuneBgm()
  })
}

function startChiptuneBgm(): void {
  if (isMuted || isBgmMuted || bgmTimer !== null || typeof window === 'undefined') return
  const ctx = getCtx()
  if (!ctx) return

  bgmTimer = window.setInterval(() => {
    if (isMuted || isBgmMuted) return
    const c = getCtx()
    if (!c) return
    const now = c.currentTime
    const lead = LEAD_HZ[bgmStep % LEAD_HZ.length]
    const bass = BASS_HZ[bgmStep % BASS_HZ.length]

    if (lead > 0) {
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(lead, now)
      gain.gain.setValueAtTime(0.032, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
      osc.connect(gain).connect(c.destination)
      osc.start(now)
      osc.stop(now + 0.17)
    }

    if (bass > 0) {
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(bass, now)
      gain.gain.setValueAtTime(0.05, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
      osc.connect(gain).connect(c.destination)
      osc.start(now)
      osc.stop(now + 0.19)
    }

    bgmStep += 1
  }, 220)
}

export function stopBgm(): void {
  if (bgmAudio) {
    bgmAudio.pause()
    bgmAudio.currentTime = 0
    bgmAudio = null
  }
  if (bgmTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(bgmTimer)
    bgmTimer = null
  }
}

export function playSfx(name: SfxName): void {
  if (isMuted) return
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime

  if (name === 'click') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(620, now)
    osc.frequency.setValueAtTime(420, now + 0.03)
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.065)
    return
  }

  if (name === 'boom') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(150, now)
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.42)
    gain.gain.setValueAtTime(0.5, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.5)
    return
  }

  if (name === 'crit') {
    const freqs = [523.25, 659.25, 783.99, 1046.5]
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(f, now + i * 0.045)
      gain.gain.setValueAtTime(0.11, now + i * 0.045)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.045)
      osc.stop(now + i * 0.045 + 0.23)
    })
    return
  }

  if (name === 'trombone') {
    const notes = [293.66, 277.18, 261.63, 246.94]
    notes.forEach((f, i) => {
      const start = now + i * 0.16
      const dur = i === 3 ? 0.44 : 0.14
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f, start)
      if (i === 3) osc.frequency.linearRampToValueAtTime(f - 20, start + dur)
      gain.gain.setValueAtTime(0.11, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + dur + 0.02)
    })
    return
  }

  if (name === 'win') {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
    notes.forEach((f, i) => {
      const start = now + i * 0.08
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.12, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.3)
    })
    return
  }

  if (name === 'lose') {
    const notes = [220, 196, 174.61, 146.83]
    notes.forEach((f, i) => {
      const start = now + i * 0.11
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.11, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.24)
    })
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

export function speakLine(text: string, voiceUrl?: string, useLiveTts = false): void {
  if (isMuted || !text.trim()) return
  stopVoice()

  if (voiceUrl) {
    const audio = new Audio(voiceUrl)
    currentAudio = audio
    audio.play().catch(() => speakBrowser(text))
    return
  }

  if (useLiveTts) {
    void speakViaWorkerTts(text)
    return
  }

  speakBrowser(text)
}

async function speakViaWorkerTts(text: string): Promise<void> {
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 280) }),
    })
    if (!res.ok) throw new Error('TTS unavailable')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    currentAudio = audio
    audio.onended = () => URL.revokeObjectURL(url)
    await audio.play()
  } catch {
    speakBrowser(text)
  }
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
