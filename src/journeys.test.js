import {test} from 'node:test'
import assert from 'node:assert/strict'
import {CHALLENGE_HOUSES} from './challenges/houses.js'
import {createChallengeProgress,recordChallengeAttempt,saveActiveChallenge,loadActiveChallenge} from './challenges/progress.js'
import {selectChallengeVisitTarget} from './visitSelection.js'
import {createChallengeVisit} from './challengeVisit.js'
import {createVisit,advanceVisit,resolvePendingTrap} from './visitEngine.js'
import {isWalkableTile,findShortestPath,listReachableDestinationCandidates} from './navigation.js'
import {validSites} from './expedition.js'

let progress=createChallengeProgress()
for(const house of CHALLENGE_HOUSES){
  const target=selectChallengeVisitTarget(progress,house.id)
  test(house.id+' public journey, dependencies, save and round trip',()=>{
    const c=target.compound,sites=c.map.adventureSites
    const traps=c.items.filter(t=>t.type==='trap')
    assert.ok(traps.every(t=>isWalkableTile(c,t)))
    assert.equal(new Set(traps.map(t=>t.x+','+t.y)).size,traps.length)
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
      assert.equal(steps,2*(findShortestPath(c,visit.entrance,point).length-1))
      const path=findShortestPath(safe,visit.entrance,point,visit)
      assert.ok(path.length && 2*(path.length-1)<=Math.ceil(1.5*steps),JSON.stringify(point))
    }
    for(let i=0;i<150&&visit.outcome==='active';i++)
      visit=visit.pendingAction?resolvePendingTrap(c,visit):advanceVisit(c,visit)
    assert.equal(visit.outcome,'completed')
  })
  progress=recordChallengeAttempt(progress,house.id,{id:house.id,outcome:'completed',minimumSteps:1,guest:{health:100,stepsTaken:1,damageTaken:0},perks:{selections:{owner:[],guest:[]}}}).progress
}

import {siteFor} from './expedition.js'
import {createChallengeCompound} from './challenges/houses.js'
test('editor rejects conflicting shortcuts and accepts gated loot and directional doors',()=>{
  const c=createChallengeCompound('beginner-house')
  const room=siteFor('room',9,7)
  const box={...siteFor('chest',1,2),requires:[room.id],hidden:true}
  const door={...siteFor('door',10,8),to:{x:10,y:9}}
  const sites=[room,box,door,siteFor('key',9,10),siteFor('relic',14,6)]
  assert.ok(validSites(c,sites))
  assert.equal(validSites(c,sites.slice(1)),false)
  for(const exit of [box,door.to,{x:12,y:0},c.map.entrances[0]]){
    assert.equal(validSites(c,[...sites,{...siteFor('secret',2,3),exit}]),false)
  }
})

import {evaluateGuardian,createGuardianState} from './guardianAI.js'
import {applySelectedPerkEffect} from './perkEffects.js'
import {PERK_CATALOG} from './perks.js'
test('guardian matrix and one blocked input across challenge reload',()=>{
  for(const house of CHALLENGE_HOUSES){
    const target=selectChallengeVisitTarget(progress,house.id)
    const c=target.compound
    for(const difficulty of ['easy','normal','hard']){
      const visit=createVisit(c,{id:house.id+difficulty,visitType:'challenge',houseId:house.id,mapSource:'challenge-catalog',ownerMode:'ai',perkSelection:{owner:house.guardianPerks}})
      visit.guardian=createGuardianState(visit.id,difficulty)
      const present={...createGuardianState(visit.id,difficulty),phase:'present',retreatAt:40000}
      const decision=evaluateGuardian(present,c,visit,{now:1000})
      if(decision.action?.perkId) assert.ok(house.guardianPerks.includes(decision.action.perkId))
      assert.equal(evaluateGuardian(decision.guardian,c,visit,{now:1100}).action,null)
      if(!house.guardianPerks.includes('spectator-control'))continue
      const perk=PERK_CATALOG.find(p=>p.id==='spectator-control')
      const stopped=applySelectedPerkEffect(visit,perk,{activationId:'pause',now:1100})
      assert.ok(stopped.ok)
      let data
      const store={getItem:()=>data,setItem:(_,v)=>{data=v}}
      assert.ok(saveActiveChallenge({...target,visit:stopped.visit},store))
      const restored=loadActiveChallenge(store).visit
      assert.equal(restored.spectator.energy,25)
      const blocked=advanceVisit(c,restored,'forward')
      assert.deepEqual(blocked.guest.position,visit.entrance)
      assert.equal(blocked.guest.stepsTaken,1)
      assert.equal(blocked.spectator.blockedMovePending,false)
      assert.equal(advanceVisit(c,blocked,'forward').guest.stepsTaken,2)
    }
  }
})

import {createVisitTrapPlacement} from './trapPlacement.js'
test('runtime placement preserves sites, both door ends and shortcut exits',()=>{
  const target=selectChallengeVisitTarget(progress,'advanced-house')
  const v=createChallengeVisit(target,{difficulty:'normal'})
  for(const s of v.adventure.sites){
    for(const p of [s,s.exit,s.to].filter(Boolean)){
      assert.equal(createVisitTrapPlacement(target.compound,v,p).error,'reserved-tile')
    }
  }
})

import {interact,trackAdventure,availableSite} from './adventure.js'
test('all twelve plans can redeem each optional station once and restore the inventory',()=>{
  for(const h of CHALLENGE_HOUSES){
    const target=selectChallengeVisitTarget(progress,h.id), c=target.compound
    let v=createChallengeVisit(target,{id:'quest-'+h.id,difficulty:h.guardianDifficulty})
    // Isolate dependencies from movement. The route tests separately walk the board.
    const take=(type,value)=>{
      const site=availableSite(v)
      assert.ok(site,h.id)
      const action={id:site.id,attempt:site.attempts,type,value}
      const next=interact(c,v,action,10)
      assert.notEqual(next,v,h.id+' '+site.id)
      if(['open','reward','stay'].includes(type))assert.equal(interact(c,next,action,20),next)
      v=next
    }
    for(const kind of ['checkpoint','choice','room','timed','key','door','chest','secret','event']){
      for(const site of v.adventure.sites.filter(s=>s.type===kind)){
        v.guest.position={x:site.x,y:site.y}
        trackAdventure(v)
        if(site.puzzle){
          take('start')
          take('answer',site.puzzle.answer)
          take('reward','walk')
        }else if(kind==='choice')take('reward','careful')
        else if(kind==='secret')take('stay')
        else if(kind!=='event')take('open')
      }
    }
    assert.ok(v.adventure.sites.every(s=>s.status==='done'),h.id)
    let data
    const store={getItem:()=>data,setItem:(_,x)=>{data=x}}
    assert.ok(saveActiveChallenge({...target,visit:v},store))
    const restored=loadActiveChallenge(store).visit
    assert.deepEqual(restored.adventure,v.adventure)
    assert.equal(restored.adventure.inventory.items.silver.quantity,1)
    assert.equal(restored.adventure.inventory.items.brass.quantity,0)
    assert.equal(restored.adventure.inventory.items.tonic.quantity,1)
  }
})
