import {cues} from './cues.js'
import {Soundtrack} from './soundtrack.js'
export const AUDIO_PREFERENCES_KEY = 'im-home-audio-preferences-v1'
export const DEFAULT_AUDIO_PREFERENCES = Object.freeze({ musicEnabled: true, effectsEnabled: true, musicVolume: 0.3, effectsVolume: 0.6 })

export const SOUND_EVENT_PROFILES = Object.freeze({
  button: { notes: [680, 430], wave: 'triangle', duration: 0.075, level: 0.026, spacing: 0.018 },
  movement: { notes: [190, 145], wave: 'sine', duration: 0.12, level: 0.025, spacing: 0.045 },
  blocked: { notes: [105, 72], wave: 'sine', duration: 0.13, level: 0.032, spacing: 0.025 },
  builderPlace: { notes: [320, 510], wave: 'triangle', duration: 0.18, level: 0.035, spacing: 0.04 },
  builderRemove: { notes: [410, 230], wave: 'square', duration: 0.16, level: 0.022, spacing: 0.035 },
  trap: { notes: [270, 125], wave: 'square', duration: 0.2, level: 0.033, spacing: 0.045 },
  damage: { notes: [150, 88], wave: 'triangle', duration: 0.17, level: 0.04, spacing: 0.035 },
  equipment: { notes: [440, 690], wave: 'sine', duration: 0.22, level: 0.03, spacing: 0.055 },
  guestPerk: { notes: [360, 540, 720], wave: 'sine', duration: 0.32, level: 0.027, spacing: 0.06 },
  hostPerk: { notes: [180, 270, 405], wave: 'triangle', duration: 0.36, level: 0.04, spacing: 0.055 },
  guardian: { notes: [196, 147, 110], wave: 'sine', duration: 0.52, level: 0.03, spacing: 0.1 },
  discovery: { notes: [523, 659, 880], wave: 'sine', duration: 0.5, level: 0.032, spacing: 0.09 },
  victory: { notes: [523.25, 659.25, 783.99], wave: 'sine', duration: 0.42, level: 0.045, spacing: 0.11 },
  defeat: { notes: [392, 329.63, 261.63], wave: 'sine', duration: 0.42, level: 0.04, spacing: 0.11 },
})

export function soundForVisitEvent(event) {
  if (event?.type === 'arrive') return 'discovery'
  if (event?.type === 'complete') return null
  if (event?.type === 'damage' || event?.type === 'death') return 'damage'
  if (event?.type === 'equipment') return 'equipment'
  if (event?.type === 'manual' || event?.type === 'gas' || event?.type === 'door' || event?.type === 'delay' || event?.type === 'restart') return 'trap'
  if (event?.type === 'spectator-block' || event?.type === 'blocked' || event?.type === 'stun') return 'blocked'
  if (event?.type === 'guardian' && event.guardianEvent === 'entered') return 'guardian'
  return null
}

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
    this.score=new Soundtrack()
    this.musicContext = null
    this.currentTrack = null
    this.audio = null
    this.pendingTrack = null
    this.fadeFrame = null
    this.transition = 0
    this.lastClickAt = -Infinity
    this.playedOutcomes = new Set()
    this.playedSoundKeys = new Set()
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
    this.syncScore()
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

  setScene(scene){
    this.scene=scene
    this.syncScore()
  }

  syncScore(){
    this.score.update(this.unlocked?this.context:null,this.scene,this.preferences)
  }

  applyMusicContext() {
    this.syncScore()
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
    this.playSound('button')
  }

  playSound(sound, dedupeKey = null) {
    const profile = SOUND_EVENT_PROFILES[sound]??cues[sound]
    if (!this.preferences.effectsEnabled || !profile) return false
    if (dedupeKey !== null) {
      const key = `${sound}:${dedupeKey}`
      if (this.playedSoundKeys.has(key)) return false
      this.playedSoundKeys.add(key)
      if (this.playedSoundKeys.size > 512) this.playedSoundKeys.delete(this.playedSoundKeys.values().next().value)
    }
    const context = this.createAudioContext()
    if (!context) return false
    const time=context.currentTime
    this.recentVoices=(this.recentVoices??[]).filter(t=>t>time-.16)
    if(this.recentVoices.length>=5 && cues[sound])return false
    this.recentVoices.push(time)
    const play = () => {
      if(!this.preferences.effectsEnabled||!this.preferences.effectsVolume)return
      profile.notes.forEach((frequency, index) => {
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        const startAt = context.currentTime + index * profile.spacing
        const endAt = startAt + profile.duration
        oscillator.type = profile.wave
        oscillator.frequency.setValueAtTime(cues[sound]?frequency*(.985+Math.random()*.03):frequency, startAt)
        gain.gain.setValueAtTime(0.0001, startAt)
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, profile.level * this.preferences.effectsVolume), startAt + Math.min(0.018, profile.duration / 5))
        gain.gain.exponentialRampToValueAtTime(0.0001, endAt)
        oscillator.connect(gain)
        gain.connect(context.destination)
        oscillator.start(startAt)
        oscillator.stop(endAt + 0.01)
      })
    }
    if (context.state === 'suspended') context.resume?.().then(play).catch?.(() => {})
    else play()
    return true
  }

  playOutcome(outcome, visitId) {
    if (!['victory', 'defeat'].includes(outcome)) return
    const key = `${visitId}:${outcome}`
    if (this.playedOutcomes.has(key)) return
    this.playedOutcomes.add(key)
    this.playSound(outcome, key)
  }

  attachLifecycleHandling(documentRef = globalThis.document) {
    if (!documentRef?.addEventListener) return () => {}
    const hide = () => {
      this.score.stop()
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
