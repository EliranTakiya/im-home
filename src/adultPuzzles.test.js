import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makePuzzle,topics,puzzleRules} from './adultPuzzles.js'
import {createChallengeCompound,CHALLENGE_HOUSES} from './challenges/houses.js'
import {prepareJourney} from './challenges/journeys.js'
import {advanceVisit,createVisit} from './visitEngine.js'
import {interact,availableSite} from './adventure.js'
import {validAnswer} from './puzzleActions.js'

test('adult library: 150 distinct default prompts, deterministic across 100 seeds',()=>{
 const seen=new Set()
 for(let index=0;index<150;index++){
   for(let seed=0;seed<100;seed++){
     const p=makePuzzle(index,seed)
     assert.equal(p.topic,topics[Math.floor(index%50/2)])
     assert.equal(p.d,Math.floor(index/50))
     assert.deepEqual(p,makePuzzle(index,seed))
     assert.ok(validAnswer({...p,covered:true},p.answer))
     assert.equal(validAnswer(p,'!'),false)
     if(seed===0)seen.add(JSON.stringify([p.line,p.question,p.switches,p.evidence]))
     if(p.mirrors)assert.equal(mirrorSteps(p.incoming,p.mirrors).at(-1),p.answer)
     if(p.switches){
       const lights=[...p.line].map(Number)
       for(const [i,x] of [...p.answer].entries())if(x==='1')p.switches[i].split('').forEach((bit,j)=>lights[j]^=Number(bit))
       assert.ok(lights.every(x=>!x))
     }
   }
 }
 assert.equal(seen.size,150)
})
function fixture(index){
 const c=prepareJourney(createChallengeCompound('beginner-house'),CHALLENGE_HOUSES[0])
 const v=advanceVisit(c,createVisit(c),'forward')
 const s=availableSite(v)
 s.puzzle=makePuzzle(index)
 const send=(v,type,value,now=1)=>interact(c,v,{id:s.id,attempt:v.adventure.sites[0].attempts,type,value},now)
 return {send,v}
}
test('every lock accepts solution through controls, rejects another input, persists',()=>{
 for(let i=0;i<150;i++){
   const {v,send}=fixture(i)
   let next=send(v,'start')
   const p=availableSite(next).puzzle
   if(p.memory)next=send(next,'cover')
   next=send(next,'hint')
   for(const [j,key] of [...p.answer].entries()){
     if(!p.switches)next=send(next,'keypad',key)
     else if(key==='1')next=send(next,'toggle',j)
   }
   next=JSON.parse(JSON.stringify(next))
   assert.equal(availableSite(next).puzzle.draft,p.answer)
   assert.equal(availableSite(next).puzzle.revealed,1)
   const wrong=[...p.keys].find(x=>x!==p.answer[0])+p.answer.slice(1)
   const failed=send(next,'answer',wrong)
   assert.equal(availableSite(failed).status,'ready')
   assert.equal(send(failed,'start'),failed)
   assert.equal(availableSite(send(next,'answer',p.answer)).status,'won')
 }
})
test('last global attempt remains spent on reload and optional failure preserves movement',()=>{
 const {v,send}=fixture(2)
 v.adventure.spent=puzzleRules.global-1
 const next=send(v,'start')
 const answer=availableSite(next).puzzle.answer
 const failed=send(next,'answer','0'.repeat(answer.length))
 const saved=JSON.parse(JSON.stringify(failed))
 assert.equal(saved.adventure.spent,puzzleRules.global)
 assert.equal(availableSite(saved),undefined)
 assert.equal(saved.outcome,'active')
 assert.equal(send(saved,'start',null,1e6),saved)
})

import {readRecords,recordPuzzles} from './puzzleHistory.js'
import {createChallengeVisit} from './challengeVisit.js'
test('recent puzzle history excludes repeats and respects selected reasoning difficulty',()=>{
 const compound=prepareJourney(createChallengeCompound('beginner-house'),CHALLENGE_HOUSES[0])
 const target={visitType:'challenge',mapSource:'challenge-catalog',houseId:'beginner-house',compound}
 const create=recentPuzzles=>createChallengeVisit(target,{id:'record',difficulty:'hard',recentPuzzles,random:()=>0})
 const first=create([])
 const site=first.adventure.sites[0]
 assert.equal(site.puzzle.d,2)
 site.status='playing'
 let data
 const store={setItem:(_,x)=>{data=x},getItem:()=>data}
 recordPuzzles(first,store)
 recordPuzzles(first,store)
 const entries=readRecords(store)
 assert.equal(entries.length,1)
 const next=create(entries.map(e=>e.index))
 assert.ok(next.adventure.sites.every(s=>s.puzzle?.index!==site.puzzle.index))
})

test('editor penalties apply only to mistakes, never lethal or on success',()=>{
 const {v,send}=fixture(2)
 availableSite(v).penalty=5
 const next=send(v,'start')
 assert.equal(send(next,'answer',availableSite(next).puzzle.answer).guest.health,100)
 next.guest.health=3
 assert.equal(send(next,'answer','0').guest.health,1)
})

import {mirrorSteps} from './puzzleDevices.js'
