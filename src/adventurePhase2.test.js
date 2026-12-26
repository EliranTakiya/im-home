import test from 'node:test'
import assert from 'node:assert/strict'
import {createChallengeCompound} from './challenges/houses.js'
import {loadActiveChallenge,saveActiveChallenge} from './challenges/progress.js'
import {createVisit,advanceVisit,resolvePendingTrap,calculateVisitScore} from './visitEngine.js'
import {createVisitEquipment,createEquipmentStore} from './equipment.js'
import {availableSite,interact,missingKey,startAdventure,adventureStats} from './adventure.js'
import {validatePlan} from './adventurePlan.js'
import {protectionSince,paintProtection,auraMs} from './adventureEffects.js'
import {moveOnFloor} from './manorDirections.js'
import {findShortestPath,listReachableDestinationCandidates} from './navigation.js'
import {portraitDock,noticePages} from './visitNotificationLayout.js'

const houseId='beginner-house'
const compound=createChallengeCompound(houseId)
const fresh=()=>createVisit(compound,{visitType:'challenge',houseId,id:'test'})
const move=(v,d='north')=>moveOnFloor(compound,v,d)
const act=(v,type='open',value)=>{
  const site=availableSite(v)
  return interact(compound,v,{id:site?.id,type,attempt:site?.attempts,value})
}
const path=(v,...directions)=>directions.reduce(move,v)
const fork=()=>move(move(fresh()))
function ward(){
  const v=act(move(fresh()),'start')
  return act(act(v,'answer',availableSite(v).puzzle.answer),'reward','ward')
}
function reload(visit){
  let saved
  const store={setItem:(_,value)=>saved=value,getItem:()=>saved}
  assert.ok(saveActiveChallenge({houseId,compound,visit},store))
  return loadActiveChallenge(store).visit
}
const sites=v=>v.adventure.sites
const items=v=>v.adventure.inventory.items
const stats=v=>adventureStats(v.adventure)
const hits=v=>v.adventure.journal.filter(e=>e.type==='protection')

test('ward survives safe turns and absorbs only the first gas damage, with unchanged score rules',()=>{
  const safe=reload(move(ward()))
  assert.equal(items(safe).ward.quantity,1)
  const first=move(safe)
  assert.equal(first.guest.health,100)
  assert.equal(items(first).ward.quantity,0)
  assert.equal(calculateVisitScore(first).total,525)
  const next=move(reload(first))
  assert.equal(next.guest.health,90)
  assert.equal(next.guest.damageTaken,10)
  assert.equal(calculateVisitScore(next).total,505)
  assert.deepEqual(hits(next).map(e=>e.kind),['ward'])
})

test('mask reduction occurs before ward, with only one equipment use for continuing gas',()=>{
  const v=move(ward())
  v.equipment=createVisitEquipment(createEquipmentStore(),['gas-mask'])
  const pending=move(v)
  assert.equal(hits(pending).length,0)
  const first=resolvePendingTrap(compound,pending,true,'gas-mask')
  assert.equal(first.guest.health,100)
  assert.deepEqual(hits(first).map(e=>e.kind),['equipment','ward'])
  const second=move(first)
  assert.equal(second.guest.health,95)
  assert.equal(second.equipment.tools['gas-mask'].uses.length,1)
  assert.equal(hits(second).at(-1).kind,'equipment')
  assert.match(hits(first)[0].text,/נוצל שימוש/)
  assert.match(hits(second).at(-1).text,/ללא חיוב נוסף/)
  assert.equal(calculateVisitScore(second).equipment,50)
})

test('a mask cancelling all damage preserves the ward and the emergency perk',()=>{
  const v=move(ward())
  v.equipment=createVisitEquipment({...createEquipmentStore(),upgrades:{'gas-mask':1}},['gas-mask'])
  v.perks.active.guest.push('emergency-shield')
  const first=resolvePendingTrap(compound,move(v),true,'gas-mask')
  assert.equal(first.guest.health,100)
  assert.deepEqual(hits(first).map(e=>e.kind),['equipment'])
  assert.equal(items(first).ward.quantity,1)
  assert.ok(first.perks.active.guest.includes('emergency-shield'))
})

test('shield precedes ward and each flash uses a new journal id, never replaying on remount',()=>{
  const v=move(ward())
  v.perks.active.guest.push('emergency-shield')
  const first=move(v), second=move(first)
  assert.deepEqual(hits(second).map(e=>e.kind),['shield','ward'])
  assert.equal(items(first).ward.quantity,1)
  const fx=protectionSince(second,first.adventure.journal.length)
  assert.deepEqual(fx.colors,['#ffcf45'])
  assert.equal(protectionSince(reload(second),second.adventure.journal.length),null)
  let strokes=0
  const c=new Proxy({stroke(){strokes++}},{get:(o,k)=>o[k]??(()=>{})})
  paintProtection(c,[0,0],fx,100)
  paintProtection(c,[0,0],fx,auraMs)
  assert.equal(strokes,1)
})

test('closed gallery has a detour and preserves shortest distances to every possible secret target',()=>{
  const v=fresh()
  for(const {point} of listReachableDestinationCandidates(compound,v.entrance)){
    assert.equal(findShortestPath(compound,v.entrance,point,v).length,findShortestPath(compound,v.entrance,point).length)
  }
  const door=sites(v).find(s=>s.type==='door')
  assert.equal(findShortestPath(compound,door,door.to,v).length,4)
  door.x=9;door.y=10;door.to={x:9,y:11}
  assert.ok(validatePlan(compound,v,sites(v)).includes('bypass'))
})

test('both controls block a locked edge without spending steps, both endpoints unlock with reusable silver key',()=>{
  for(const west of [false,true]){
    const noKey=west?path(fork(),'west','north'):move(fork())
    const dir=west?'east':'west'
    assert.equal(move(noKey,dir),noKey)
    assert.equal(advanceVisit(compound,noKey,west?'right':'left'),noKey)
    assert.ok(missingKey(noKey,availableSite(noKey)))
    assert.equal(act(noKey),noKey)
    const key=act(move(fork(),'east'))
    const near=west?path(key,'west','west','north'):path(key,'west','north')
    const open=reload(act(near))
    assert.equal(items(open).silver.quantity,1)
    assert.equal(stats(open)['דלתות שנפתחו'],1)
    assert.equal(move(open,dir).guest.stepsTaken,near.guest.stepsTaken+1)
    assert.equal(act(open),open)
  }
})

test('chest receipts, consumed key and potion persist across view changes and resume',()=>{
  const oak=act(move(fork(),'west'))
  assert.equal(items(oak).brass.quantity,1)
  assert.equal(oak.stepBudget,fresh().stepBudget+3)
  assert.equal(act(oak),oak)
  const locked=path(oak,'east','east','east')
  const opened=reload(act(locked))
  assert.equal(opened.stepBudget,fresh().stepBudget+7)
  assert.equal(items(opened).brass.quantity,0)
  assert.equal(items(opened).tonic.quantity,1)
  assert.equal(stats(opened)['תיבות שנפתחו'],2)
  assert.ok(opened.adventure.objectives.some(o=>o.id==='chest' && o.status==='done'))
  assert.equal(act(opened),opened)
  const drink={type:'drink',id:'tonic',receipt:1}
  assert.equal(interact(compound,opened,drink),opened)
  opened.guest.health=85
  const healed=reload(interact(compound,opened,drink))
  assert.equal(healed.guest.health,100)
  assert.equal(items(healed).tonic.quantity,0)
  assert.deepEqual(healed.equipment,opened.equipment)
  assert.equal(interact(compound,healed,drink),healed)
})

test('wrong key, remote opening and spoofed direct rewards are rejected',()=>{
  const silver=act(move(fork(),'east'))
  const locked=move(silver,'east')
  assert.equal(act(locked),locked)
  assert.equal(items(locked).silver.quantity,1)
  assert.equal(act(locked,'reward','walk'),locked)
  assert.equal(interact(compound,silver,{id:'vault',attempt:0,type:'open'}),silver)
  const invalid=sites(locked).filter(s=>s.id!=='oak')
  assert.ok(validatePlan(compound,locked,invalid).includes('key'))
})

test('phase one save gains only new sites and objectives, without changing its ledger or puzzles',()=>{
  const v=ward()
  v.adventure.version=1
  v.adventure.sites=sites(v).slice(0,3)
  v.adventure.objectives=v.adventure.objectives.filter(o=>!['key','door','chest'].includes(o.type))
  const upgraded=startAdventure(compound,reload(v))
  assert.deepEqual(sites(upgraded).slice(0,3),sites(v))
  assert.deepEqual(upgraded.adventure.inventory,v.adventure.inventory)
  assert.deepEqual(upgraded.adventure.journal,v.adventure.journal)
  assert.equal(sites(upgraded).length,7)
  assert.equal(startAdventure(compound,upgraded),upgraded)
})

test('portrait notices respect safe viewport, stay above journal and leave zoom buttons clear',()=>{
  const overlay={left:6,top:40,right:314,bottom:540}
  const map={left:10,top:150,right:310,bottom:370}
  const toolbar={right:183}
  for(const tools of [toolbar,null]){
    const dock=portraitDock(map,tools,overlay)
    assert.ok(dock.left+overlay.left>toolbar.right)
    assert.ok(dock.width>110)
    assert.ok(dock.bottom+overlay.top<map.bottom)
  }
})

test('long notifications break into bounded readable pages without losing words',()=>{
  const text='מסכת הגז הפחיתה חמש נקודות נזק וההגנה ממשיכה ללא שימוש נוסף בציוד'
  const parts=noticePages(text)
  assert.ok(parts.length>1 && parts.every(p=>p.length<=30))
  assert.equal(parts.join(' '),text)
})
