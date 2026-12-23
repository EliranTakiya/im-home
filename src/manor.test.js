import test from 'node:test'
import assert from 'node:assert/strict'
import {createChallengeCompound} from './challenges/houses.js'
import {createVisit,advanceVisit,resolvePendingTrap} from './visitEngine.js'
import {isWalkableTile} from './navigation.js'
import {floorPlan,project} from './manor.js'
import {startScene} from './manorMotion.js'

test('manor projects every engine floor exactly once',()=>{
  const house=createChallengeCompound('beginner-house')
  const points=floorPlan(house).map(tile=>project(tile).join())
  const expected=[]
  for(let y=0;y<house.map.height;y++) for(let x=0;x<house.map.width;x++){
    if(isWalkableTile(house,{x,y})) expected.push(project({x,y}).join())
  }
  assert.deepEqual(points.sort(),expected.sort())
  assert.equal(new Set(points).size,points.length)
})

test('drawing frames between visit commands leaves the entire engine replay unchanged',t=>{
  let frame
  let lastImage, transforms, cuts
  const brush=new Proxy({
    addColorStop(){},
    scale(x,y){transforms?.push([x,y])},
    drawImage(image,x,y,w,h){
      lastImage=image
      if(y===0 && h>400 && x>100) cuts?.push(x)
    },
  },{get:(o,k)=>o[k]??(()=>brush)})
  const canvas={width:844,height:390,getContext:()=>brush}
  const listeners=new Set()
  let pending=0, disconnected=0
  const mocks={
    document:{
      createElement:()=>({...canvas}),
      addEventListener:(name,fn)=>{if(name==='visibilitychange') listeners.add(fn)},
      removeEventListener:(name,fn)=>{if(name==='visibilitychange') listeners.delete(fn)},
    },
    requestAnimationFrame:callback=>{frame=callback;return ++pending},
    cancelAnimationFrame:id=>{assert.equal(id,pending);frame=null},
    ResizeObserver:class {observe(){} disconnect(){disconnected++}},
    Path2D:class {},
  }
  for(const [name,value] of Object.entries(mocks)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{configurable:true,value})
    t.after(()=>{if(old) Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
  }
  const compound=createChallengeCompound('beginner-house')
  const original=structuredClone(compound)
  let visit=createVisit(compound,{visitType:'challenge',ownerMode:'ai'})
  visit.gameplayTimer={elapsedMs:0,runningSince:null}
  let control=structuredClone(visit)
  const stop=startScene(canvas,{},()=>({visit,compound,zoom:3,pan:[0,0]}),{})
  frame(20)
  assert.equal(listeners.size,1)
  mocks.document.hidden=true
  for(const listener of listeners) listener()
  assert.equal(frame,null)
  mocks.document.hidden=false
  for(const listener of listeners) listener()
  assert.equal(typeof frame,'function')
  assert.deepEqual(visit,control)
  const step=(house,state)=>state.pendingAction?resolvePendingTrap(house,state,true):advanceVisit(house,state)
  for(let i=1;i<=120 && control.outcome==='active';i++){
    control=step(original,control)
    visit=step(compound,visit)
    frame(i*300)
    frame(i*300+160)
    assert.deepEqual(visit,control)
    assert.deepEqual(compound,original)
  }
  assert.equal(control.outcome,'completed')
  assert.ok(visit.trapStates['b-gas'].triggered && visit.trapStates['b-door'].triggered)
  stop()
  assert.equal(frame,null)
  assert.equal(listeners.size,0)
  assert.equal(disconnected,1)

  // The rig turns in a shared offscreen layer. Front views draw a face,
  // and the two left-facing views mirror the projected skeleton.
  visit=createVisit(compound)
  const disposePoses=startScene(canvas,{},()=>({visit,compound,zoom:3,pan:[0,0]}),{})
  let time=100
  const poses=new Map()
  for(const facing of ['north','south','east','west']){
    visit={...visit,guest:{...visit.guest,facing}}
    frame(time)
    transforms=[]
    cuts=[]
    frame(time+200)
    poses.set(facing,{image:lastImage,mirror:transforms.some(([x])=>x<0),
      front:cuts.some(x=>x<700)})
    time+=400
  }
  assert.equal(new Set([...poses.values()].map(p=>p.image)).size,1)
  assert.deepEqual([...poses.values()].map(p=>p.front),[false,true,true,false])
  assert.deepEqual([...poses.values()].map(p=>p.mirror),[false,true,false,true])
  disposePoses()

  // Short fixtures exercise the two hazards avoided by the automatic route.
  for(const [x,y,id,outcome] of [[3,6,'b-floor','active'],[7,5,'b-electric','dead']]){
    visit=createVisit(compound,{visitType:'challenge',ownerMode:'ai'})
    visit.guest.position={x,y}
    visit.guest.health=1
    visit.guardian={phase:'present'}
    visit.gameplayTimer={elapsedMs:0,runningSince:null}
    control=structuredClone(visit)
    const dispose=startScene(canvas,{},()=>({visit,compound,zoom:3,pan:[0,0]}),{})
    frame(30)
    const move=(house,state)=>{
      const next=advanceVisit(house,state,'forward')
      return next.pendingAction?resolvePendingTrap(house,next,true):next
    }
    control=move(original,control)
    visit=move(compound,visit)
    frame(110)
    frame(440)
    frame(1200)
    assert.deepEqual(visit,control)
    assert.ok(visit.trapStates[id].triggered)
    assert.equal(visit.outcome,outcome)
    dispose()
  }
  assert.equal(listeners.size,0)
  assert.equal(disconnected,4)
})
