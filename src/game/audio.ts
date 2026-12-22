import type { BgmTrack } from './types'

type SfxName = 'quack' | 'crit' | 'trombone' | 'printer' | 'boom' | 'click' | 'win' | 'lose'

const TRACK_URLS: Record<BgmTrack, string> = {
  lofi: '/assets/audio/bgm-lofi.mp3',
  rush: '/assets/audio/bgm-rush.mp3',
  funk: '/assets/audio/bgm-funk.mp3',
}

let audioCtx: AudioContext | null = null
let isMuted = false
let isBgmMuted = false
let activeTrack: BgmTrack = 'lofi'
let bgmAudio: HTMLAudioElement | null = null
let currentVoice: HTMLAudioElement | null = null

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

export function unlockAudio(): void {
  getCtx()
}

export function getMuted(): boolean {
  return isMuted
}

export function setMuted(muted: boolean): void {
  isMuted = muted
  if (muted) {
    stopVoice()
    stopBgm()
  } else if (!isBgmMuted) {
    startBgm(activeTrack)
  }
}

export function getBgmMuted(): boolean {
  return isBgmMuted
}

export function setBgmMuted(muted: boolean): void {
  isBgmMuted = muted
  if (muted) {
    stopBgm()
  } else if (!isMuted) {
    startBgm(activeTrack)
  }
}

export function getBgmTrack(): BgmTrack {
  return activeTrack
}

export function startBgm(track: BgmTrack = activeTrack): void {
  activeTrack = track
  if (isMuted || isBgmMuted || typeof window === 'undefined') return

  const targetSrc = TRACK_URLS[track]
  if (bgmAudio && bgmAudio.dataset.track === track && !bgmAudio.paused) return

  stopBgm()
  const el = new Audio(targetSrc)
  el.dataset.track = track
  el.loop = true
  el.volume = 0.24
  bgmAudio = el
  el.play().catch(() => {
    if (bgmAudio === el) bgmAudio = null
  })
}

export function stopBgm(): void {
  if (bgmAudio) {
    bgmAudio.pause()
    bgmAudio.currentTime = 0
    bgmAudio = null
  }
}

function duckBgm(ducked: boolean): void {
  if (bgmAudio) {
    bgmAudio.volume = ducked ? 0.08 : 0.24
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
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(540, now)
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.045)
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.055)
    return
  }

  if (name === 'quack') {
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(320, now)
    osc.frequency.linearRampToValueAtTime(420, now + 0.05)
    osc.frequency.linearRampToValueAtTime(260, now + 0.14)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(950, now)
    filter.Q.setValueAtTime(4, now)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    osc.connect(filter).connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.17)
    return
  }

  if (name === 'printer') {
    const notes = [880, 1174.66]
    notes.forEach((f, i) => {
      const start = now + i * 0.09
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.16, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.27)
    })
    return
  }

  if (name === 'boom') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(140, now)
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.36)
    gain.gain.setValueAtTime(0.38, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.42)
    return
  }

  if (name === 'crit') {
    const freqs = [523.25, 659.25, 783.99, 1046.5]
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, now + i * 0.045)
      gain.gain.setValueAtTime(0.14, now + i * 0.045)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.045)
      osc.stop(now + i * 0.045 + 0.24)
    })
    return
  }

  if (name === 'trombone') {
    const notes = [293.66, 277.18, 261.63, 246.94]
    notes.forEach((f, i) => {
      const start = now + i * 0.16
      const dur = i === 3 ? 0.42 : 0.14
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f, start)
      if (i === 3) osc.frequency.linearRampToValueAtTime(f - 18, start + dur)
      gain.gain.setValueAtTime(0.09, start)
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
      const start = now + i * 0.08
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.16, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.32)
    })
    return
  }

  if (name === 'lose') {
    const notes = [220, 196, 174.61]
    notes.forEach((f, i) => {
      const start = now + i * 0.12
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.14, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.26)
    })
  }
}

export function stopVoice(): void {
  if (currentVoice) {
    currentVoice.pause()
    currentVoice = null
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
  duckBgm(false)
}

export function speakLine(text: string, useLiveTts = false): void {
  if (isMuted || !text.trim()) return
  stopVoice()
  duckBgm(true)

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
    currentVoice = audio
    audio.onended = () => {
      URL.revokeObjectURL(url)
      duckBgm(false)
    }
    await audio.play()
  } catch {
    speakBrowser(text)
  }
}

function speakBrowser(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    duckBgm(false)
    return
  }
  const utter = new SpeechSynthesisUtterance(text)
  utter.rate = 1.1
  utter.pitch = 0.95
  utter.onend = () => duckBgm(false)
  utter.onerror = () => duckBgm(false)
  const voices = window.speechSynthesis.getVoices()
  const preferred = voices.find((v) => v.lang.startsWith('en') && !v.name.includes('Zira'))
  if (preferred) utter.voice = preferred
  window.speechSynthesis.speak(utter)
}
