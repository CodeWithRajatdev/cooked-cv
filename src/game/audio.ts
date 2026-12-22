import type { BgmTrack } from '../world/types'

type SfxName = 'chime' | 'packet' | 'bark' | 'council' | 'click'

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
  if (bgmAudio && bgmAudio.dataset.track === track && !bgmAudio.paused) return

  stopBgm()
  const el = new Audio(TRACK_URLS[track])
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
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.04)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.05)
    return
  }

  if (name === 'packet') {
    const notes = [587.33, 880]
    notes.forEach((f, i) => {
      const start = now + i * 0.06
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.11, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.17)
    })
    return
  }

  if (name === 'bark') {
    [0, 0.11].forEach((offset) => {
      const start = now + offset
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(340, start)
      osc.frequency.exponentialRampToValueAtTime(520, start + 0.035)
      osc.frequency.exponentialRampToValueAtTime(240, start + 0.08)
      gain.gain.setValueAtTime(0.14, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.095)
    })
    return
  }

  if (name === 'council') {
    const notes = [523.25, 659.25, 783.99]
    notes.forEach((f, i) => {
      const start = now + i * 0.07
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.1, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.26)
    })
    return
  }

  if (name === 'chime') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(783.99, now)
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.18)
    gain.gain.setValueAtTime(0.1, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.25)
  }
}
