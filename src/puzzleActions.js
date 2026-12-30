import {makePuzzle,puzzleRules} from './adultPuzzles.js'

export function adultSite(def,draw,taken){
  const d=def.level??0
  let index=50*d+(def.category==null?draw(50):def.category*2+draw(2))
  if(def.category!=null){
    if(taken.has(index))index=index%2?index-1:index+1
  }else for(let i=0;i<50&&taken.has(index);i++)index=50*d+((index+1)%50)
  taken.add(index)
  const puzzle=makePuzzle(index,draw(1000000))
  return {puzzle,limit:def.limit??puzzleRules.attempts[d],maxHints:def.maxHints??puzzleRules.hints[d]}
}
export function editPuzzle(s,{type,value}){
  const p=s.puzzle
  if(!p?.topic||s.status!=='playing')return false
  if(type==='spin'&&p.dial&&[1,-1].includes(value)){
    p.dial='↑→↓←'[('↑→↓←'.indexOf(p.dial)+value+4)%4]
    return true
  }
  if(type==='mark'&&Number.isInteger(value)&&p.evidence?.[value]){
    p.notes??=[]
    p.notes=p.notes.includes(value)?p.notes.filter(i=>i!==value):[...p.notes,value]
    return true
  }
  if(type==='reflect'&&p.mirrors&&Number.isInteger(value)&&p.mirrors[value]){
    p.experiment??=[...p.mirrors]
    p.experiment[value]=p.experiment[value]==='/'?'\\':'/'
    return true
  }
  if(type==='hint'&&p.revealed<s.maxHints){p.revealed++;return true}
  if(p.memory&&!p.covered){
    if(type!=='cover')return false
    p.covered=true
    return true
  }
  if(p.switches){
    if(type!=='toggle'||!Number.isInteger(value)||!p.switches[value])return false
    const bits=[...p.draft]
    bits[value]=bits[value]==='1'?'0':'1'
    p.draft=bits.join('')
    return true
  }
  if(type==='erase'&&p.draft){p.draft=p.draft.slice(0,-1);return true}
  if(type!=='keypad'||typeof value!=='string'||value.length!==1||!p.keys.includes(value)||p.draft.length>=p.answer.length)return false
  p.draft+=value
  return true
}
export function validAnswer(p,value){
  if(!p?.topic)return p?.options.includes(value)
  return typeof value==='string'&&(!p.memory||p.covered===true)&&value.length===p.answer.length&&[...value].every(x=>p.keys.includes(x))
}
export function countAttempt(v,s,now,correct=false){
  s.attempts++
  if(!s.puzzle.topic)return
  const a=v.adventure
  a.spent=(a.spent??0)+1
  if(!correct&&s.penalty){
    const loss=Math.max(0,Math.min(s.penalty,5,v.guest.health-1))
    v.guest.health-=loss
    v.guest.damageTaken+=loss
    v.events.push({type:'puzzle-penalty',turn:v.guest.turns,message:'טעות בחידה · אבדו '+loss+' חיים'})
  }
  s.retryAt=now+puzzleRules.cooldown[s.puzzle.d]*1000
  s.puzzle.draft=''
  s.puzzle.covered=false
  if(a.spent>=puzzleRules.global){
    for(const other of a.sites){
      if(other.puzzle?.topic&&other!==s&&['playing','ready'].includes(other.status)){
        other.status='exhausted'
        delete other.deadline
      }
    }
    s.limit=s.attempts
  }
}
