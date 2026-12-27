import test from 'node:test'
import assert from 'node:assert/strict'
import {createChallengeCompound} from './challenges/houses.js'
import {createVisit,advanceVisit} from './visitEngine.js'
import {availableSite,interact} from './adventure.js'
import {archiveRelics,siteFor,validSites} from './expedition.js'

test('personal timed challenge has its own deadline and rejects late answers across serialization',()=>{
  const c=createChallengeCompound('beginner-house')
  c.map.adventureSites=[siteFor('timed',9,10)]
  assert.ok(validSites(c,c.map.adventureSites))
  let v=advanceVisit(c,createVisit(c,{visitType:'player-house'}),'forward')
  const timer=structuredClone(v.gameplayTimer)
  const id=availableSite(v).id
  v=interact(c,v,{id,attempt:0,type:'start'},10)
  const answer=availableSite(v).puzzle.answer
  v=interact(c,JSON.parse(JSON.stringify(v)),{id,attempt:0,type:'answer',value:answer},35010)
  assert.equal(availableSite(v).attempts,1)
  assert.equal(availableSite(v).status,'ready')
  assert.deepEqual(v.gameplayTimer,timer)
  assert.equal(v.guardian,undefined)
})
test('hidden room, shortcut, seeded event and personal relic cannot pay twice',()=>{
  const c=createChallengeCompound('beginner-house')
  c.map.adventureSites=[{...siteFor('secret',9,10),exit:{x:9,y:9}},siteFor('event',9,9)]
  const v=createVisit(c,{visitType:'player-house',houseId:'mine'})
  assert.ok(v.adventure.sites.every(s=>s.hidden))
  const next=advanceVisit(c,v,'forward')
  const a={type:'pass',id:availableSite(next).id,attempt:0}
  const end=interact(c,next,a)
  assert.ok(end.stepBudget>v.stepBudget)
  assert.equal(interact(c,end,a),end)
  let data
  const store={getItem:()=>data,setItem:(_,v)=>data=v}
  assert.equal(archiveRelics(end,store).length,1)
  assert.equal(archiveRelics(end,store).length,1)
})

import {normalizeTrapData} from './traps.js'
import {createVisitEquipment} from './equipment.js'
import {resolvePendingTrap} from './visitEngine.js'
for(const type of ['fire','ice','laser']) test(type+' limited encounter and equipment mitigation',()=>{
  const c=createChallengeCompound('beginner-house')
  const trap=normalizeTrapData({type:'trap',id:'new',x:9,y:10,trapType:type,effect:{strength:2}})
  assert.equal(normalizeTrapData({...trap,effect:{strength:999}}).effect.strength,1)
  c.items.push(trap)
  const bare=advanceVisit(c,createVisit(c),'forward')
  const id=type+'-guard'
  const equipment=createVisitEquipment({},[id])
  const pending=advanceVisit(c,createVisit(c,{equipment}),'forward')
  assert.equal(pending.pendingAction?.trapId,'new')
  const defended=resolvePendingTrap(c,JSON.parse(JSON.stringify(pending)),true,id)
  assert.ok(defended.trapStates.new.triggered)
  assert.equal(defended.equipment.tools[id].usesRemaining,0)
  assert.ok(type==='ice'?defended.guest.stunTurnsRemaining<bare.guest.stunTurnsRemaining:defended.guest.health>bare.guest.health)
})

import {newHouses} from './challenges/worlds.js'
import {findShortestPath} from './navigation.js'
for(const house of newHouses) test(house.id+' has accessible sites and a safe route around hazards',()=>{
  const c=createChallengeCompound(house.id)
  const sites=c.map.adventureSites
  assert.ok(validSites(c,sites))
  const v=createVisit(c)
  assert.equal(v.adventure.sites.length,sites.length)
  c.map.walls=house.traps.map(({x,y})=>({x,y,w:1,h:1,width:1,height:1}))
  for(const goal of [...sites,...c.map.rooms]) {
    const path=findShortestPath(c,v.entrance,goal,v)
    assert.ok(path.length)
    assert.ok(!path.some(p=>house.traps.some(t=>t.x===p.x&&t.y===p.y)))
  }
})

import {loadCompound,saveCompound} from './compound.js'
import {appearance,styles} from './appearance.js'
test('personal style is independent of layout and survives normal storage',()=>{
  let data
  const store={getItem:()=>data,setItem:(key,value)=>{data=value}}
  const base=loadCompound(store)
  for(const style of Object.keys(styles)){
    saveCompound({...base,appearance:appearance({style,wall:'invalid'})},store)
    const saved=loadCompound(store)
    assert.equal(saved.appearance.style,style)
    assert.deepEqual(saved.map,base.map)
    assert.deepEqual(saved.items,base.items)
  }
})

import {Soundtrack,scoreFor} from './soundtrack.js'
import {CHALLENGE_HOUSES} from './challenges/houses.js'
test('12 distinct motifs and only one active music bus per scene',()=>{
  assert.equal(new Set(CHALLENGE_HOUSES.map(h=>JSON.stringify(scoreFor(h.id)))).size,12)
  const score=new Soundtrack()
  const ctx={state:'suspended',currentTime:0,createGain:()=>({context:ctx,gain:{setTargetAtTime(){},setValueAtTime(){}},connect(){},disconnect(){}})}
  const prefs={musicEnabled:true,musicVolume:.4}
  try{
    score.update(ctx,{id:'ice'},prefs)
    const first=score.bus
    score.update(ctx,{id:'ice',danger:true},prefs)
    assert.equal(first,score.bus)
    score.update(ctx,{id:'lab'},prefs)
    assert.notEqual(first,score.bus)
    score.update(ctx,{id:'lab'},{...prefs,musicEnabled:false})
    assert.equal(score.bus,null)
  }finally{score.stop()}
})

import {cues,journalCue,stepCue} from './cues.js'
test('audio cues distinguish successful healing, doors and surface steps',()=>{
  assert.equal(journalCue({type:'use'}),'heal')
  assert.equal(journalCue({type:'use',site:'door'}),'use')
  assert.equal(journalCue({type:'door'}),'unlock')
  assert.equal(journalCue({type:'denied'}),null)
  assert.notEqual(stepCue('timber'),stepCue('ice'))
  for(const kind of ['fire','ice','laser','gas','door','electric','floor']) assert.ok(cues[kind])
})

import {safeExpedition} from './expedition.js'
import {walkableNeighbors,VISIT_STEP_MULTIPLIER} from './navigation.js'
import {loadActiveVisit,saveActiveVisit} from './visitEngine.js'

function distances(c,visit){
  const key=p=>p.x+':'+p.y
  const queue=[c.map.entrances[0]]
  const result=new Map([[key(queue[0]),0]])
  for(const p of queue){
    for(const n of walkableNeighbors(c,p,visit)){
      if(result.has(key(n)))continue
      result.set(key(n),result.get(key(p))+1)
      queue.push(n)
    }
  }
  return result
}
test('all new non-trap destinations allow a round trip within budget with every door closed',()=>{
  for(const h of newHouses){
    const c=createChallengeCompound(h.id)
    const open=distances(c)
    c.map.walls=[...c.items]
    const bypass=distances(c,{adventure:{sites:c.map.adventureSites}})
    for(const [k,n] of open){
      if(c.items.some(t=>t.x+':'+t.y===k))continue
      assert.ok(2*bypass.get(k)<=Math.ceil(2*n*VISIT_STEP_MULTIPLIER),h.id+' '+k)
    }
  }
})

test('a special trap on the only entrance cannot be saved as a fair route',()=>{
  const c=createChallengeCompound('ice')
  c.map.destination={x:9,y:1}
  assert.ok(safeExpedition(c))
  for(let x=8;x<=11;x++)c.items.push({type:'trap',trapType:'ice',x,y:10})
  assert.equal(safeExpedition(c),false)
})

test('player-house resume keeps the new styles, sites, equipment and owner boundaries',()=>{
  const c=createChallengeCompound('ice')
  c.appearance=appearance({style:'ice'})
  const v=createVisit(c,{visitType:'player-house',equipment:createVisitEquipment({},['ice-guard'])})
  let data
  const storage={setItem:(_,s)=>{data=s},getItem:()=>data}
  assert.ok(saveActiveVisit(c,v,storage))
  const {compound,session}=loadActiveVisit(storage)
  assert.deepEqual(session.adventure,v.adventure)
  assert.deepEqual(session.equipment,v.equipment)
  assert.deepEqual(compound.appearance,c.appearance)
  assert.equal(session.ownerMode,'absent')
  assert.equal(session.guardian,undefined)
})

import {observeSites} from './worldEffects.js'
test('site animations follow a real state change and are not replayed on mount',()=>{
  const a={sites:[{id:'door',status:'ready'}]}
  const b={sites:[{id:'door',status:'done'}]}
  const seen=new Map()
  observeSites(null,a,seen,1)
  assert.equal(seen.size,0)
  observeSites(a,b,seen,2)
  observeSites(b,b,seen,3)
  assert.equal(seen.get('door'),2)
})
