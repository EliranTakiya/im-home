import {test} from 'node:test'
import assert from 'node:assert/strict'
import {CHALLENGE_HOUSES} from './challenges/houses.js'
import {createChallengeProgress,recordChallengeAttempt,saveActiveChallenge,loadActiveChallenge} from './challenges/progress.js'
import {selectChallengeVisitTarget} from './visitSelection.js'
import {createChallengeVisit} from './challengeVisit.js'
import {advanceVisit,resolvePendingTrap} from './visitEngine.js'
import {findShortestPath,listReachableDestinationCandidates} from './navigation.js'
import {validSites} from './expedition.js'

let progress=createChallengeProgress()
for(const house of CHALLENGE_HOUSES){
  const target=selectChallengeVisitTarget(progress,house.id)
  test(house.id+' public journey, dependencies, save and round trip',()=>{
    const c=target.compound,sites=c.map.adventureSites
    assert.ok(validSites(c,sites))
    const boxes=sites.filter(s=>s.type==='chest')
    assert.ok(Math.abs(boxes[0].x-boxes[1].x)>8)
    const cycle=structuredClone(sites)
    cycle.find(s=>s.loot?.item==='brass').requires=[cycle.find(s=>s.key==='brass').id]
    assert.equal(validSites(c,cycle),false)
    let visit=createChallengeVisit(target,{id:house.id,difficulty:house.guardianDifficulty,random:()=>0})
    assert.equal(visit.adventure.sites.length,sites.length)
    let data
    const store={getItem:()=>data,setItem:(_,v)=>{data=v}}
    assert.ok(saveActiveChallenge({...target,visit},store))
    const restored=loadActiveChallenge(store)
    assert.deepEqual(restored.visit.adventure,visit.adventure)
    assert.deepEqual(restored.visit.guardian,visit.guardian)
    const safe=structuredClone(c)
    if(house.order>=4) safe.map.walls.push(...c.items.filter(i=>i.type==='trap'))
    for(const site of sites) assert.ok(findShortestPath(safe,visit.entrance,site,visit).length)
    for(const {point,steps} of listReachableDestinationCandidates(c)){
      const path=findShortestPath(safe,visit.entrance,point,visit)
      assert.ok(path.length && 2*(path.length-1)<=Math.ceil(1.5*steps),JSON.stringify(point))
    }
    for(let i=0;i<150&&visit.outcome==='active';i++)
      visit=visit.pendingAction?resolvePendingTrap(c,visit):advanceVisit(c,visit)
    assert.equal(visit.outcome,'completed')
  })
  progress=recordChallengeAttempt(progress,house.id,{id:house.id,outcome:'completed',minimumSteps:1,guest:{health:100,stepsTaken:1,damageTaken:0},perks:{selections:{owner:[],guest:[]}}}).progress
}
