export const tactics={
 blade:{name:'חרב',cost:2,power:5},
 bow:{name:'קשת',cost:2,power:3,range:3},
 spell:{name:'ברק',cost:4,power:8,wait:2},
 guard:{name:'מגן',cost:1,wait:2},
 roll:{name:'חמיקה',cost:2,wait:3},
 leave:{name:'נסיגה',cost:0}
}
export function createCombat(v){
 const difficulty=v.guardian?.difficulty
 if(!v.relics||!difficulty||v.ownerMode!=='ai'||v.visitType!=='challenge')return
 v.combat={energy:v.skill?.path===2?12:10,health:{easy:8,normal:12,hard:16}[difficulty],round:0,cooldowns:{},damage:0}
}
export function distance(v){
 const p=v.guardian?.position,g=v.guest.position
 return p?Math.abs(p.x-g.x)+Math.abs(p.y-g.y):Infinity
}
export function legal(v,key){
 const c=v.combat,t=tactics[key]
 return !!(c&&t&&v.visitType==='challenge'&&v.ownerMode==='ai'&&v.guardian?.phase==='present'&&v.outcome==='active'&&!v.pendingAction&&distance(v)<=(t.range??1)&&c.energy>=t.cost&&c.round>=(c.cooldowns[key]??0)&&!c.finished)
}
export function fight(v,key,round){
 if(!legal(v,key)||round!==v.combat.round)return v
 const next=structuredClone(v),c=next.combat,g=next.guardian,t=tactics[key]
 c.energy-=t.cost
 c.round++
 c.cooldowns[key]=c.round+(t.wait??0)
 let label=t.name
 if(key==='leave'||key==='roll'){
   delete g.post
   g.position={...v.entrance}
   if(key==='leave')c.finished='retreat'
   else c.evade=true
 }else if(key==='guard')c.ward=true
 else{
   const dealt=Math.min(c.health,t.power+(c.ward?2:0))
   c.health-=dealt
   label+=' · '+dealt+' נזק לשומר'
   if(!c.health){
     c.finished='won'
     g.phase='retreated'
     delete g.post
     label+=' · השומר נסוג'
   }else if(distance(v)<=1){
     const hit=c.evade?0:Math.max(0,({easy:3,normal:5,hard:7}[g.difficulty])-(c.ward?4:0)-(v.skill?.path===2&&v.skill.rank===2?1:0))
     const loss=Math.min(next.guest.health,hit)
     next.guest.health-=loss
     next.guest.damageTaken+=loss
     c.damage+=loss
     label+=' · '+loss+' נזק לאורח'
     if(!next.guest.health){
       if(next.relics.items.includes('t1')&&!next.relics.spent.includes('t1')){
         next.relics.spent.push('t1')
         next.guest.health=10
       }else next.outcome='dead'
     }
   }
   c.ward=false
   c.evade=false
 }
 c.last=label
 next.events.push({type:'combat',turn:next.guest.turns,message:label})
 return next
}
