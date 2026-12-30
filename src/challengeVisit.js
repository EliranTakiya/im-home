import { getChallengeHouse } from './challenges/houses.js'
import { createVisit } from './visitEngine.js'
import { createGuardianState, GUARDIAN_DIFFICULTIES } from './guardianAI.js'
import { selectRandomReachableDestination } from './navigation.js'

export function createChallengeVisit(target, { id, difficulty, perkSelection = {}, equipment = null, previousDestination = null, recentPuzzles=[], random = Math.random } = {}) {
  const house = getChallengeHouse(target?.houseId)
  if (!house || target?.visitType !== 'challenge' || target.mapSource !== 'challenge-catalog' || !target.compound || !GUARDIAN_DIFFICULTIES[difficulty]) return null
  const destination = selectRandomReachableDestination(target.compound, { previousDestination, random })
  if (!destination) return null
  // Use a transient selection context. Keep catalog data and old saves untouched.
  const context={...target.compound,puzzleContext:{recentPuzzles,level:['easy','normal','hard'].indexOf(difficulty)}}
  const visit = createVisit(context, {
    id,
    visitType: 'challenge',
    mapSource: 'challenge-catalog',
    houseId: house.id,
    ownerMode: 'ai',
    perkSelection,
    equipment,
    destination,
  })
  visit.houseVersion = house.version
  visit.guardian = createGuardianState(visit.id, difficulty)
  return visit
}
