export const AUDIO_PREFERENCES_KEY = 'im-home-audio-preferences-v1'
export const DEFAULT_AUDIO_PREFERENCES = Object.freeze({ musicEnabled: true, effectsEnabled: true, musicVolume: 0.3, effectsVolume: 0.6 })

// No soundtrack files are currently shipped with the project. Add licensed,
// optimized loop files here when they are available; null keeps playback silent.
export const AUDIO_ASSETS = Object.freeze({
  music: Object.freeze({ home: null, regularVisit: null, challengeEasy: null, challengeNormal: null, challengeHard: null }),
})

function browserStorage() {
  try { return globalThis.localStorage } catch { return null }
}

export function sanitizeAudioPreferences(value = {}) {
  const volume = (candidate, fallback) => Number.isFinite(Number(candidate)) ? Math.min(1, Math.max(0, Number(candidate))) : fallback
  return {
    musicEnabled: typeof value.musicEnabled === 'boolean' ? value.musicEnabled : DEFAULT_AUDIO_PREFERENCES.musicEnabled,
    effectsEnabled: typeof value.effectsEnabled === 'boolean' ? value.effectsEnabled : DEFAULT_AUDIO_PREFERENCES.effectsEnabled,
    musicVolume: volume(value.musicVolume, DEFAULT_AUDIO_PREFERENCES.musicVolume),
    effectsVolume: volume(value.effectsVolume, DEFAULT_AUDIO_PREFERENCES.effectsVolume),
  }
}

export function readAudioPreferences(storage = browserStorage()) {
  try {
    return sanitizeAudioPreferences(JSON.parse(storage?.getItem(AUDIO_PREFERENCES_KEY) ?? '{}'))
  } catch {
    return sanitizeAudioPreferences()
  }
}

export function musicTrackForContext(context) {
  if (context === 'home' || context === 'builder') return 'home'
  if (context === 'regular-visit') return 'regularVisit'
  if (context === 'challenge-easy') return 'challengeEasy'
  if (context === 'challenge-normal') return 'challengeNormal'
  if (context === 'challenge-hard') return 'challengeHard'
  return null
}

export function musicContextForScreen(screen, difficulty = 'normal') {
  if (screen === 'home' || screen === 'builder') return 'home'
  if (screen === 'visit') return 'regular-visit'
  if (screen === 'challenge-visit' && ['easy', 'normal', 'hard'].includes(difficulty)) return `challenge-${difficulty}`
  return null
}

function browserAudioFactory(source) {
  if (typeof globalThis.Audio !== 'function') return null
  const audio = new globalThis.Audio(source)
  audio.preload = 'none'
  audio.loop = true
  return audio
}

function browserAudioContextFactory() {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext
  return Context ? new Context() : null
}

export class AudioManager {
  constructor({ storage = browserStorage(), audioFactory = browserAudioFactory, audioContextFactory = browserAudioContextFactory } = {}) {
    this.storage = storage
    this.audioFactory = audioFactory
    this.audioContextFactory = audioContextFactory
    this.preferences = readAudioPreferences(storage)
    this.listeners = new Set()
    this.context = null
    this.unlocked = false
    this.musicContext = null
    this.currentTrack = null
    this.audio = null
    this.pendingTrack = null
    this.fadeFrame = null
    this.transition = 0
    this.lastClickAt = -Infinity
    this.playedOutcomes = new Set()
  }

  getPreferences() { return { ...this.preferences } }

  subscribe(listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  publishPreferences() {
    this.listeners.forEach((listener) => listener(this.getPreferences()))
    try { this.storage?.setItem(AUDIO_PREFERENCES_KEY, JSON.stringify(this.preferences)) } catch { /* Keep audio usable when local storage is unavailable. */ }
  }

  setPreferences(patch) {
    const previous = this.preferences
    this.preferences = sanitizeAudioPreferences({ ...this.preferences, ...patch })
    this.publishPreferences()
    if (previous.musicEnabled && !this.preferences.musicEnabled) { this.transition += 1; this.fadeOutMusic(180) }
    else if (!previous.musicEnabled && this.preferences.musicEnabled) { this.transition += 1; this.pendingTrack = null; this.applyMusicContext() }
    else if (previous.musicVolume !== this.preferences.musicVolume && this.audio && this.preferences.musicEnabled && !this.pendingTrack) this.fadeVolume(this.preferences.musicVolume, 180)
    return this.getPreferences()
  }

  restoreDefaults() {
    this.preferences = sanitizeAudioPreferences()
    this.transition += 1
    this.pendingTrack = null
    this.publishPreferences()
    this.applyMusicContext()
    return this.getPreferences()
  }

  setMusicContext(context) {
    const track = musicTrackForContext(context)
    if (!track) return
    this.musicContext = context
    this.applyMusicContext()
  }

  createAudioContext() {
    if (this.context) return this.context
    try { this.context = this.audioContextFactory?.() ?? null } catch { this.context = null }
    return this.context
  }

  unlockFromUserGesture() {
    this.unlocked = true
    const context = this.createAudioContext()
    if (context?.state === 'suspended') context.resume?.().catch?.(() => {})
    this.applyMusicContext()
  }

  applyMusicContext() {
    const track = musicTrackForContext(this.musicContext)
    const source = AUDIO_ASSETS.music[track]
    if (!this.preferences.musicEnabled || !source || !this.unlocked) {
      if (!this.preferences.musicEnabled) { this.transition += 1; this.fadeOutMusic(180) }
      return
    }
    if (this.currentTrack === track && this.audio) {
      if (this.pendingTrack === track) return
      if (this.audio.paused) this.startTrackPlayback(this.audio, track, this.transition)
      else this.fadeVolume(this.preferences.musicVolume, 500)
      return
    }
    const player = this.audio ?? this.audioFactory?.(source)
    if (!player) return
    this.audio = player
    const token = ++this.transition
    const switchSource = () => {
      if (token !== this.transition || !this.preferences.musicEnabled) return
      try {
        player.src = source
        player.loop = true
        player.preload = 'none'
        player.volume = 0
        this.currentTrack = track
        this.startTrackPlayback(player, track, token)
      } catch { this.currentTrack = null }
    }
    if (player.src && !player.paused && this.currentTrack) this.fadeOutMusic(450, switchSource)
    else switchSource()
  }

  startTrackPlayback(player, track, token) {
    this.pendingTrack = track
    let started
    try { started = player.play?.() } catch { this.pendingTrack = null; this.currentTrack = null; return }
    const ready = () => {
      if (token !== this.transition) return
      this.pendingTrack = null
      this.fadeVolume(this.preferences.musicVolume, 550)
    }
    if (started?.then) started.then(ready).catch(() => {
      if (token === this.transition) { this.pendingTrack = null; this.currentTrack = null }
    })
    else ready()
  }

  fadeVolume(target, duration, onComplete) {
    if (!this.audio) { onComplete?.(); return }
    if (this.fadeFrame !== null) globalThis.cancelAnimationFrame?.(this.fadeFrame)
    const audio = this.audio
    const start = audio.volume
    const startedAt = globalThis.performance?.now?.() ?? Date.now()
    const step = (now) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / duration))
      audio.volume = start + (target - start) * progress
      if (progress < 1) this.fadeFrame = globalThis.requestAnimationFrame?.(step) ?? null
      else { this.fadeFrame = null; onComplete?.() }
    }
    if (duration <= 0 || typeof globalThis.requestAnimationFrame !== 'function') {
      audio.volume = target
      onComplete?.()
      return
    }
    this.fadeFrame = globalThis.requestAnimationFrame(step)
  }

  fadeOutMusic(duration = 250, onComplete) {
    if (!this.audio) { onComplete?.(); return }
    const audio = this.audio
    const token = this.transition
    this.fadeVolume(0, duration, () => {
      if (token !== this.transition) return
      this.pendingTrack = null
      audio.pause?.()
      onComplete?.()
    })
  }

  setMusicVolume(volume) {
    if (this.audio && this.preferences.musicEnabled) this.audio.volume = Math.min(1, Math.max(0, volume))
  }

  playUiClick(eventTime = globalThis.performance?.now?.() ?? Date.now()) {
    if (!this.preferences.effectsEnabled || eventTime - this.lastClickAt < 45) return
    this.lastClickAt = eventTime
    const context = this.createAudioContext()
    if (!context) return
    const play = () => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const now = context.currentTime
      const level = 0.035 * this.preferences.effectsVolume
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(720, now)
      oscillator.frequency.exponentialRampToValueAtTime(470, now + 0.065)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), now + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(now)
      oscillator.stop(now + 0.08)
    }
    if (context.state === 'suspended') context.resume?.().then(play).catch?.(() => {})
    else play()
  }

  playOutcome(outcome, visitId) {
    if (!this.preferences.effectsEnabled || !['victory', 'defeat'].includes(outcome)) return
    const key = `${visitId}:${outcome}`
    if (this.playedOutcomes.has(key)) return
    this.playedOutcomes.add(key)
    const context = this.createAudioContext()
    if (!context || context.state === 'suspended') return
    const notes = outcome === 'victory' ? [523.25, 659.25, 783.99] : [392, 329.63, 261.63]
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const startAt = context.currentTime + index * 0.11
      const peak = 0.055 * this.preferences.effectsVolume
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, startAt)
      gain.gain.setValueAtTime(0.0001, startAt)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startAt + 0.035)
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.42)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(startAt)
      oscillator.stop(startAt + 0.44)
    })
  }

  attachLifecycleHandling(documentRef = globalThis.document) {
    if (!documentRef?.addEventListener) return () => {}
    const hide = () => {
      this.audio?.pause?.()
      if (this.context?.state === 'running') this.context.suspend?.().catch?.(() => {})
    }
    const show = () => {
      if (!this.unlocked || documentRef.visibilityState === 'hidden') return
      if (this.context?.state === 'suspended') this.context.resume?.().catch?.(() => {})
      this.applyMusicContext()
    }
    const visibility = () => documentRef.visibilityState === 'hidden' ? hide() : show()
    documentRef.addEventListener('visibilitychange', visibility)
    globalThis.addEventListener?.('pagehide', hide)
    globalThis.addEventListener?.('pageshow', show)
    return () => {
      documentRef.removeEventListener('visibilitychange', visibility)
      globalThis.removeEventListener?.('pagehide', hide)
      globalThis.removeEventListener?.('pageshow', show)
    }
  }
}

export const audioManager = new AudioManager()
