import {elapsedGameplayMs} from './gameTimer.js'
export const balance={difficulty:{easy:0,normal:50,hard:100},victory:50,energy:2,quick:40,seconds:180,
 puzzle:[35,60,90],retry:4,hint:3,secret:40,treasure:20,trail:60,guardian:15,decision:15,duel:45,record:30}

export function advanced(v){
 if(!v.relics||!v.adventure)return null
 const b=balance,won=v.outcome==='completed',a=v.adventure
 const done=a.sites.filter(s=>s.status==='done')
 const puzzles=done.filter(s=>s.puzzle?.topic)
 const seconds=elapsedGameplayMs(v)/1000
 const quick=won&&seconds>0&&seconds<=b.seconds
 const duel=v.combat?.finished==='won'
 const secrets=done.filter(s=>s.type==='secret').length
 const boxes=done.filter(s=>s.type==='chest').length
 const trail=a.trail?.status==='done'
 const choice=done.some(s=>s.type==='choice')
 const record=won&&v.previousBest>v.guest.stepsTaken
 const lines={
   'ניצחון':won?b.victory:0,
   'קושי':won?b.difficulty[v.guardian?.difficulty]??0:0,
   'כוח אישי':won?b.energy*(v.combat?.energy??0):0,
   'זמן':quick?b.quick:0,
   'חידות':puzzles.reduce((n,s)=>n+b.puzzle[s.puzzle.d],0),
   'ניסיונות חוזרים':-a.sites.reduce((n,s)=>n+Math.max(0,(s.attempts??0)-1)*b.retry,0),
   'רמזים':-a.sites.reduce((n,s)=>n+(s.puzzle?.revealed??0)*b.hint,0),
   'סודות':secrets*b.secret,'תיבות':boxes*b.treasure,'חקירה':trail?b.trail:0,
   'מפגש שומר':won&&v.guardian?.enteredAt!=null?b.guardian:0,
   'בחירה':choice?b.decision:0,'קרב':duel?b.duel:0,'שיא צעדים':record?b.record:0
 }
 const titles={'ניצחון מושלם':won&&!v.guest.damageTaken&&v.guest.stepsTaken===v.minimumSteps,
  'אלוף המהירות':quick,'ללא נזק':won&&!v.guest.damageTaken,'אוצרות':boxes>=2,'חוקר':secrets&&trail,
  'מנצח השומר':duel,'אסטרטג':choice&&won,'אמן חידות':puzzles.length>=2,
  'אמן ההיגיון':puzzles.some(s=>[4,5].includes(Math.floor(s.puzzle.index%50/2))),
  'בלש':trail,'מפענח':puzzles.some(s=>[6,7,8].includes(Math.floor(s.puzzle.index%50/2)))}
 return {lines,bonus:Object.values(lines).reduce((x,y)=>x+y,0),titles:Object.keys(titles).filter(t=>titles[t])}
}
