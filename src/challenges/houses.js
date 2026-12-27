import {newHouses} from './worlds.js'
import { createCompoundData } from '../compound.js'
import { createTrapData } from '../traps.js'

export const CHALLENGE_HOUSE_VERSION = 2
export const CHALLENGE_HOUSES = Object.freeze([
  Object.freeze({
    id: 'beginner-house', version: CHALLENGE_HOUSE_VERSION, name: 'Beginner House', title: 'האחוזה הישנה', order: 1, guardianDifficulty: 'easy', guardianPerks: Object.freeze([]),
    difficulty: 'מתחילים', description: 'הכירו את המתחם, קראו את המעברים ותכננו את הדרך חזרה.', objective: 'הגיעו לחדר הרחוק ביותר וחזרו לכניסה בחיים.',
    medalThresholds: { gold: 1, silver: 1.25 },
    theme: Object.freeze({ id: 'old-manor', wall: '#211c18', room: '#393127', corridor: '#514330', floor: '#29251f', frame: '#51412e', lamp: '#c99a58', accent: '#d8ae70', grain: 'timber' }),
    decor: Object.freeze([{ x: 2, y: 1, glyph: '▤', label: 'ספרייה' }, { x: 9, y: 1, glyph: '▧', label: 'ארון' }, { x: 2, y: 6, glyph: '▱', label: 'שטיח' }]),
    map: Object.freeze({ width: 20, height: 12,
      rooms: [{ id: 'b-library', x: 1, y: 1, w: 5, h: 3, label: 'ספרייה' }, { id: 'b-north-gallery', x: 8, y: 1, w: 4, h: 2, label: 'גלריה צפונית' }, { id: 'b-sunroom', x: 14, y: 1, w: 5, h: 3, label: 'חדר שמש' }, { id: 'b-west-parlor', x: 1, y: 6, w: 5, h: 3, label: 'חדר אורחים' }, { id: 'b-east-conservatory', x: 14, y: 6, w: 5, h: 3, label: 'חממה' }, { id: 'b-foyer', x: 8, y: 8, w: 4, h: 2, label: 'מבואת הבית' }],
      passages: [{ id: 'b-upper-link-west', x: 6, y: 2, width: 2, height: 1 }, { id: 'b-upper-link-east', x: 12, y: 2, width: 2, height: 1 }, { id: 'b-cross-hall', x: 0, y: 4, width: 20, height: 2 }, { id: 'b-gallery-stair', x: 9, y: 3, width: 1, height: 2 }, { id: 'b-foyer-link', x: 9, y: 6, width: 1, height: 2 }, { id: 'b-entry-link', x: 9, y: 10, width: 1, height: 1 }], walls: [], entrances: [{ x: 9, y: 11 }], exits: [{ x: 9, y: 11 }] }),
    traps: [
      { id: 'b-electric', trapType: 'electric', x: 7, y: 4, visibility: 'visible' },
      { id: 'b-floor', trapType: 'floor', x: 3, y: 5, visibility: 'visible' },
      { id: 'b-door', trapType: 'door', x: 13, y: 5, visibility: 'visible' },
      { id: 'b-gas', trapType: 'gas', x: 10, y: 7, visibility: 'hidden', effect: { radius: 1, strength: 1, durationTurns: 2 } },
    ],
  }),
  Object.freeze({
    id: 'advanced-house', version: CHALLENGE_HOUSE_VERSION, name: 'Advanced House', title: 'בית הזוויות השבורות', order: 2, guardianDifficulty: 'normal', guardianPerks: Object.freeze(['trap-reinforcement']),
    difficulty: 'מתקדם', description: 'אגפים נפרדים, ציר מרכזי ומעברים צדדיים דורשים תכנון מסלול.', objective: 'הגיעו ליעד וחזרו לכניסה בלי לבזבז צעדים מיותרים.',
    medalThresholds: { gold: 1, silver: 1.35 },
    theme: Object.freeze({ id: 'slate-foundry', wall: '#1d2022', room: '#303233', corridor: '#403a32', floor: '#252626', frame: '#554334', lamp: '#bb8152', accent: '#ce9564', grain: 'stone' }),
    decor: Object.freeze([{ x: 1, y: 0, glyph: '▥', label: 'ארון תצוגה' }, { x: 8, y: 0, glyph: '▦', label: 'מדפים' }, { x: 1, y: 6, glyph: '▤', label: 'שולחן עבודה' }, { x: 10, y: 6, glyph: '▱', label: 'שטיח' }]),
    map: Object.freeze({ width: 20, height: 12,
      rooms: [{ id: 'a-west-north', x: 0, y: 0, w: 5, h: 3, label: 'אגף המלאכה' }, { id: 'a-center-north', x: 8, y: 0, w: 4, h: 3, label: 'אולם המראות' }, { id: 'a-east-north', x: 15, y: 0, w: 5, h: 3, label: 'ארכיון' }, { id: 'a-west-mid', x: 1, y: 5, w: 4, h: 3, label: 'חדר מכונות' }, { id: 'a-east-mid', x: 15, y: 5, w: 4, h: 3, label: 'אגף האבן' }, { id: 'a-south-west', x: 0, y: 9, w: 5, h: 2, label: 'מחסן מערבי' }, { id: 'a-south-center', x: 8, y: 8, w: 4, h: 2, label: 'חדר הבקרה' }, { id: 'a-south-east', x: 15, y: 9, w: 5, h: 2, label: 'כספת מזרחית' }],
      passages: [{ id: 'a-north-west-link', x: 5, y: 1, width: 3, height: 1 }, { id: 'a-north-east-link', x: 12, y: 1, width: 3, height: 1 }, { id: 'a-west-shaft', x: 2, y: 3, width: 1, height: 2 }, { id: 'a-east-shaft', x: 17, y: 3, width: 1, height: 2 }, { id: 'a-mid-cross', x: 3, y: 4, width: 14, height: 1 }, { id: 'a-center-shaft', x: 9, y: 3, width: 1, height: 2 }, { id: 'a-west-lower-link', x: 2, y: 8, width: 1, height: 1 }, { id: 'a-east-lower-link', x: 17, y: 8, width: 1, height: 1 }, { id: 'a-control-link', x: 9, y: 5, width: 1, height: 3 }, { id: 'a-entry-link', x: 9, y: 10, width: 1, height: 1 }], walls: [], entrances: [{ x: 9, y: 11 }], exits: [{ x: 9, y: 11 }] }),
    traps: [
      { id: 'a-gas', trapType: 'gas', x: 6, y: 4, visibility: 'hidden', effect: { radius: 1, strength: 1, durationTurns: 2 } },
      { id: 'a-door', trapType: 'door', x: 9, y: 3, visibility: 'visible', effect: { lockDuration: 2, openMode: 'automatic' } },
      { id: 'a-electric', trapType: 'electric', x: 13, y: 4, visibility: 'visible', effect: { strength: 2, durationTurns: 1 } },
      { id: 'a-floor', trapType: 'floor', x: 17, y: 4, visibility: 'visible' },
      { id: 'a-gas-east', trapType: 'gas', x: 9, y: 7, visibility: 'hidden', effect: { radius: 2, strength: 1, durationTurns: 2 } },
      { id: 'a-electric-south', trapType: 'electric', x: 6, y: 8, visibility: 'visible', effect: { strength: 2, durationTurns: 1 } },
    ],
  }),
  Object.freeze({
    id: 'expert-house', version: CHALLENGE_HOUSE_VERSION, name: 'Expert House', title: 'מבוך בית האופל', order: 3, guardianDifficulty: 'hard', guardianPerks: Object.freeze(['trap-reinforcement', 'spectator-control']),
    difficulty: 'מומחים', description: 'חמשת האגפים מחוברים בצמתים מסוכנים; ניהול צעדים, חיים וציוד הוא המפתח.', objective: 'השלימו הלוך ושוב והישארו בחיים מול מערך סכנות משולב.',
    medalThresholds: { gold: 1, silver: 1.45 },
    theme: Object.freeze({ id: 'ember-vault', wall: '#1b1918', room: '#332a25', corridor: '#47342c', floor: '#211f1d', frame: '#704b31', lamp: '#cf7b43', accent: '#e09a58', grain: 'cut-stone' }),
    decor: Object.freeze([{ x: 1, y: 0, glyph: '▤', label: 'ארון עתיק' }, { x: 5, y: 0, glyph: '◇', label: 'ויטרינה' }, { x: 10, y: 0, glyph: '▥', label: 'ספרייה' }, { x: 1, y: 6, glyph: '▱', label: 'שטיח' }, { x: 10, y: 6, glyph: '▦', label: 'שולחן' }]),
    map: Object.freeze({ width: 20, height: 12,
      rooms: [{ id: 'e-west-north', x: 0, y: 0, w: 4, h: 3, label: 'ספריית הצללים' }, { id: 'e-upper-west', x: 6, y: 0, w: 3, h: 2, label: 'אולם זכוכית' }, { id: 'e-upper-east', x: 11, y: 0, w: 3, h: 2, label: 'חדר שעונים' }, { id: 'e-east-north', x: 16, y: 0, w: 4, h: 3, label: 'אוצר צפוני' }, { id: 'e-west-mid', x: 1, y: 5, w: 4, h: 3, label: 'מעבדת אש' }, { id: 'e-vault', x: 8, y: 4, w: 4, h: 3, label: 'כספת מרכזית' }, { id: 'e-east-mid', x: 15, y: 5, w: 4, h: 3, label: 'חדר המנגנון' }, { id: 'e-south-west', x: 0, y: 9, w: 4, h: 2, label: 'מחסן תחתון' }, { id: 'e-entry-hall', x: 8, y: 9, w: 4, h: 2, label: 'אולם יציאה' }, { id: 'e-south-east', x: 16, y: 9, w: 4, h: 2, label: 'כספת צדדית' }],
      passages: [{ id: 'e-west-neck', x: 3, y: 3, width: 1, height: 2 }, { id: 'e-east-neck', x: 16, y: 3, width: 1, height: 2 }, { id: 'e-upper-west-shaft', x: 7, y: 2, width: 1, height: 2 }, { id: 'e-upper-east-shaft', x: 12, y: 2, width: 1, height: 2 }, { id: 'e-cross-cut', x: 4, y: 4, width: 12, height: 1 }, { id: 'e-southwest-neck', x: 2, y: 8, width: 1, height: 1 }, { id: 'e-south-east-neck', x: 17, y: 8, width: 1, height: 1 }, { id: 'e-vault-stair', x: 9, y: 7, width: 1, height: 2 }, { id: 'e-south-link', x: 9, y: 8, width: 2, height: 1 }], walls: [], entrances: [{ x: 9, y: 11 }], exits: [{ x: 9, y: 11 }] }),
    traps: [
      { id: 'e-gas-west', trapType: 'gas', x: 4, y: 4, visibility: 'hidden', effect: { radius: 2, strength: 1, durationTurns: 3 } },
      { id: 'e-floor-west', trapType: 'floor', x: 2, y: 4, visibility: 'visible', effect: { kind: 'delay', stopTurns: 2 } },
      { id: 'e-door-west', trapType: 'door', x: 7, y: 3, visibility: 'visible', effect: { lockDuration: 2, openMode: 'automatic' } },
      { id: 'e-electric-north', trapType: 'electric', x: 12, y: 3, visibility: 'hidden', effect: { strength: 2, durationTurns: 2 } },
      { id: 'e-gas-east', trapType: 'gas', x: 15, y: 4, visibility: 'visible', effect: { radius: 2, strength: 1, durationTurns: 3 } },
      { id: 'e-floor-south', trapType: 'floor', x: 6, y: 8, visibility: 'hidden', effect: { kind: 'delay', stopTurns: 2 } },
      { id: 'e-electric-center', trapType: 'electric', x: 10, y: 7, visibility: 'visible', effect: { strength: 2, durationTurns: 2 } },
      { id: 'e-door-east', trapType: 'door', x: 17, y: 4, visibility: 'visible', effect: { lockDuration: 3, openMode: 'automatic' } },
    ],
  }),
  ...newHouses,
])

function createHouseTrap(spec) {
  const defaults = createTrapData(spec.trapType)
  return { id: spec.id, type: 'trap', x: spec.x, y: spec.y, w: 1, h: 1, ...defaults, ...(spec.effect ? { effect: { ...defaults.effect, ...spec.effect } } : {}), visibility: spec.visibility }
}

export function getChallengeHouse(houseId) {
  return CHALLENGE_HOUSES.find((house) => house.id === houseId) ?? null
}

export function createChallengeCompound(houseId) {
  const house = getChallengeHouse(houseId)
  if (!house) return null
  const map = structuredClone(house.map)
  const rooms = house.map.rooms.map((room) => ({ ...room, type: 'room' }))
  return createCompoundData([...rooms, ...house.traps.map(createHouseTrap)], map)
}
