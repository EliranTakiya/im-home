import {advanceVisit} from './visitEngine.js'
import {interact} from './adventure.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {CHALLENGE_HOUSES,createChallengeCompound} from './challenges/houses.js'
import {prepareJourney} from './challenges/journeys.js'
import {startAdventure} from './challengeVisit.js'
import {minimumVisitSteps,findShortestPath,stepTarget} from './navigation.js'
import {expeditionIssue} from './expedition.js'
import {award,initialProfile,prepareRelics} from './treasures.js'
import {loadActiveChallenge,saveActiveChallenge,recordChallengeAttempt,createChallengeProgress,normalizeChallengeProgress} from './challenges/progress.js'

for(const h of CHALLENGE_HOUSES)test('dynamic visit and recovery '+h.id,()=>{
  const compound=prepareJourney(createChallengeCompound(h.id),h)
  const before=structuredClone(compound)
  const layouts=new Set(), dangers=new Set()
  let seed=445+h.order
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  let previousDestination
  for(const difficulty of ['easy','normal','hard']){
    const target={houseId:h.id,compound,visitType:'challenge',mapSource:'challenge-catalog'}
    const active=startAdventure(target,{id:h.id+difficulty,difficulty,previousDestination,random})
    assert.ok(active)
    const {visit,compound:c}=active
    assert.notDeepEqual(previousDestination,visit.target)
    previousDestination=visit.target
    assert.equal(visit.guardian.difficulty,difficulty)
    assert.equal(expeditionIssue(c),null)
    assert.equal(minimumVisitSteps(c,visit.target).steps,visit.minimumSteps)
    const sites=visit.adventure.sites
    for(const type of ['door','chest','room','timed','secret','event','checkpoint','choice','key'])assert.ok(sites.some(s=>s.type===type),type)
    assert.ok(sites.some(s=>s.exit))
    assert.ok(sites.some(s=>s.puzzle))
    layouts.add(JSON.stringify(sites.map(s=>[s.x,s.y])))
    dangers.add(JSON.stringify(c.items.filter(t=>t.type==='trap')))
    const storage={setItem(k,v){this[k]=v},getItem(k){return this[k]}}
    assert.ok(saveActiveChallenge({...active,houseId:h.id,houseVersion:h.version},storage))
    const loaded=loadActiveChallenge(storage)
    assert.deepEqual(loaded.compound.map.adventureSites,JSON.parse(JSON.stringify(c.map.adventureSites)))
    assert.deepEqual(loaded.visit.adventure,JSON.parse(JSON.stringify(visit.adventure)))
    assert.equal(loaded.visit.minimumSteps,visit.minimumSteps)
    let playing=loaded.visit
    for(const end of [playing.target,c.map.exits[0]??playing.entrance]){
      const path=findShortestPath(c,playing.guest.position,end,playing)
      for(const tile of path.slice(1)){
        const command=['forward','right','backward','left'].find(cmd=>{
          const p=stepTarget(playing.guest.position,playing.guest.facing,cmd).position
          return p.x===tile.x && p.y===tile.y
        })
        assert.ok(command)
        playing=advanceVisit(c,playing,command)
        assert.equal(playing.pendingAction,null)
      }
    }
    assert.equal(playing.outcome,'completed')
    prepareRelics(visit,initialProfile())
    assert.ok(visit.relics)
    const secret=sites.find(s=>s.type==='secret')
    visit.guest.position={x:secret.x,y:secret.y}
    const action={id:secret.id,attempt:0}
    const stay=interact(c,visit,{...action,type:'stay'})
    const pass=interact(c,visit,{...action,type:'pass'})
    assert.deepEqual(stay.guest.position,visit.guest.position)
    assert.equal(stay.guest.health,visit.guest.health)
    assert.deepEqual(pass.guest.position,secret.exit)
    assert.equal(pass.guest.health,visit.guest.health-(secret.risk?10:0))
    for(const result of [stay,pass]){
      assert.equal(result.guest.stepsTaken,visit.guest.stepsTaken)
      assert.ok(result.adventure.journal.some(e=>e.type==='relic'))
      assert.equal(interact(c,result,{...action,type:'pass'}),result)
    }
    visit.adventure=stay.adventure
    const profile=award(initialProfile(),visit)
    assert.ok(Object.keys(profile.owned).length)
    assert.deepEqual(award(profile,visit),profile)
    visit.outcome='completed'
    visit.guest.stepsTaken=visit.minimumSteps
    const won=recordChallengeAttempt(createChallengeProgress(),h.id,visit).progress
    assert.equal(won.houses[h.id].bestMedal,'gold')
    won.houses[h.id].bestMedal=null
    assert.equal(normalizeChallengeProgress(won).houses[h.id].bestMedal,'gold')
    const lost=recordChallengeAttempt(won,h.id,{...visit,id:'lost',outcome:'dead'}).progress
    assert.equal(lost.houses[h.id].bestMedal,'gold')
  }
  assert.equal(layouts.size,3)
  assert.equal(dangers.size,3)
  assert.deepEqual(compound,before)
  const key=compound.map.adventureSites.find(s=>s.type==='key')
  compound.map.adventureSites=compound.map.adventureSites.filter(s=>s!==key)
  assert.equal(expeditionIssue(compound).site.type,'door')
})

test('recovery requires medal evidence or a complete compatible winning record',()=>{
  const h=CHALLENGE_HOUSES[0]
  const old=createChallengeProgress()
  old.history.push({houseId:h.id,houseVersion:h.version,outcome:'completed'})
  assert.deepEqual(normalizeChallengeProgress(old).houses,{})
  Object.assign(old.history[0],{minimumSteps:20,stepsTaken:20,remainingHealth:55})
  assert.equal(normalizeChallengeProgress(old).houses[h.id].bestMedal,'gold')
  old.history[0].outcome='dead'
  assert.deepEqual(normalizeChallengeProgress(old).houses,{})
  old.rewardLedger.push({houseId:h.id,medal:'silver'})
  assert.equal(normalizeChallengeProgress(old).houses[h.id].bestMedal,'silver')
})
