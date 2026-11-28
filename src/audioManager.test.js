import test from 'node:test'
import assert from 'node:assert/strict'
import { AUDIO_PREFERENCES_KEY, AudioManager, DEFAULT_AUDIO_PREFERENCES, musicContextForScreen, musicTrackForContext, readAudioPreferences, sanitizeAudioPreferences, SOUND_EVENT_PROFILES, soundForVisitEvent } from './audioManager.js'

function fakeAudioContext() {
  const created = { oscillators: 0 }
  const parameter = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }
  const context = {
    state: 'running', currentTime: 0, destination: {},
    createOscillator() { created.oscillators += 1; return { frequency: parameter, type: '', connect() {}, start() {}, stop() {} } },
    createGain() { return { gain: parameter, connect() {} } },
  }
  return { context, created }
}

test('audio preferences use requested defaults, clamp volume, and restore invalid fields safely', () => {
  assert.deepEqual(sanitizeAudioPreferences(), { ...DEFAULT_AUDIO_PREFERENCES })
  assert.deepEqual(sanitizeAudioPreferences({ musicEnabled: false, musicVolume: 2, effectsVolume: -1 }), { musicEnabled: false, effectsEnabled: true, musicVolume: 1, effectsVolume: 0 })
  const storage = { getItem: () => '{broken' }
  assert.deepEqual(readAudioPreferences(storage), { ...DEFAULT_AUDIO_PREFERENCES })
})

test('audio preferences persist locally and notify the settings view', () => {
  const values = new Map()
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  const manager = new AudioManager({ storage, audioFactory: null, audioContextFactory: null })
  let published
  const unsubscribe = manager.subscribe((preferences) => { published = preferences })
  manager.setPreferences({ musicEnabled: false, musicVolume: 0.25 })
  assert.equal(JSON.parse(values.get(AUDIO_PREFERENCES_KEY)).musicEnabled, false)
  assert.equal(published.musicVolume, 0.25)
  assert.deepEqual(manager.restoreDefaults(), { ...DEFAULT_AUDIO_PREFERENCES })
  assert.deepEqual(published, { ...DEFAULT_AUDIO_PREFERENCES })
  unsubscribe()
})

test('home and Builder share one soundtrack context while challenge difficulty selects its own track', () => {
  assert.equal(musicContextForScreen('home'), musicContextForScreen('builder'))
  assert.equal(musicContextForScreen('visit'), 'regular-visit')
  assert.equal(musicContextForScreen('challenge-visit', 'hard'), 'challenge-hard')
  assert.equal(musicContextForScreen('challenge-preparation', 'easy'), null)
  assert.equal(musicTrackForContext('home'), musicTrackForContext('builder'))
  assert.equal(musicTrackForContext('settings'), null)
  assert.equal(musicTrackForContext('regular-visit'), 'regularVisit')
  assert.equal(musicTrackForContext('challenge-easy'), 'challengeEasy')
  assert.equal(musicTrackForContext('challenge-normal'), 'challengeNormal')
  assert.equal(musicTrackForContext('challenge-hard'), 'challengeHard')
  assert.equal(musicTrackForContext('challenge-preparation'), null)
})

test('generated button and outcome sounds coalesce duplicate interactions and outcomes', () => {
  const { context, created } = fakeAudioContext()
  const manager = new AudioManager({ storage: null, audioFactory: null, audioContextFactory: () => context })
  manager.playUiClick(100)
  manager.playUiClick(120)
  assert.equal(created.oscillators, SOUND_EVENT_PROFILES.button.notes.length)
  manager.playUiClick(160)
  assert.equal(created.oscillators, SOUND_EVENT_PROFILES.button.notes.length * 2)
  manager.playOutcome('victory', 'visit-one')
  manager.playOutcome('victory', 'visit-one')
  assert.equal(created.oscillators, SOUND_EVENT_PROFILES.button.notes.length * 2 + SOUND_EVENT_PROFILES.victory.notes.length)
})

test('sound event mapping distinguishes movement outcomes and never treats destination discovery as victory', () => {
  assert.equal(soundForVisitEvent({ type: 'arrive' }), 'discovery')
  assert.equal(soundForVisitEvent({ type: 'complete' }), null)
  assert.equal(soundForVisitEvent({ type: 'spectator-block' }), 'blocked')
  assert.equal(soundForVisitEvent({ type: 'damage' }), 'damage')
  assert.equal(soundForVisitEvent({ type: 'equipment' }), 'equipment')
  assert.equal(soundForVisitEvent({ type: 'guardian', guardianEvent: 'entered' }), 'guardian')
  assert.equal(soundForVisitEvent({ type: 'guardian', guardianEvent: 'retreated' }), null)
  assert.equal(soundForVisitEvent({ type: 'unrelated' }), null)
})

test('gameplay sound events deduplicate and respect the persisted effects preference', () => {
  const { context, created } = fakeAudioContext()
  const values = new Map()
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  const manager = new AudioManager({ storage, audioFactory: null, audioContextFactory: () => context })
  manager.playSound('movement', 'visit:turn:1')
  manager.playSound('movement', 'visit:turn:1')
  assert.equal(created.oscillators, SOUND_EVENT_PROFILES.movement.notes.length)
  manager.setPreferences({ effectsEnabled: false })
  manager.playSound('damage', 'visit:damage:1')
  assert.equal(created.oscillators, SOUND_EVENT_PROFILES.movement.notes.length)
  assert.equal(JSON.parse(values.get(AUDIO_PREFERENCES_KEY)).effectsEnabled, false)
  manager.setPreferences({ effectsEnabled: true })
  manager.playSound('damage', 'visit:damage:1')
  assert.equal(created.oscillators, SOUND_EVENT_PROFILES.movement.notes.length + SOUND_EVENT_PROFILES.damage.notes.length)
  assert.equal(Object.keys(SOUND_EVENT_PROFILES).length, 14)
})

test('background lifecycle pauses and resumes the Web Audio context', () => {
  const listeners = new Map()
  let pauses = 0
  let resumes = 0
  const context = { state: 'running', suspend() { pauses += 1; this.state = 'suspended'; return Promise.resolve() }, resume() { resumes += 1; this.state = 'running'; return Promise.resolve() } }
  const documentRef = {
    visibilityState: 'visible',
    addEventListener: (name, handler) => listeners.set(name, handler),
    removeEventListener: (name) => listeners.delete(name),
  }
  const manager = new AudioManager({ storage: null, audioFactory: null, audioContextFactory: () => context })
  manager.unlockFromUserGesture()
  const detach = manager.attachLifecycleHandling(documentRef)
  documentRef.visibilityState = 'hidden'
  listeners.get('visibilitychange')()
  documentRef.visibilityState = 'visible'
  listeners.get('visibilitychange')()
  assert.equal(pauses, 1)
  assert.equal(resumes, 1)
  detach()
  assert.equal(listeners.size, 0)
})
