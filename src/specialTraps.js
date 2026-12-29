import {hazards} from './hazards.js'
const specs = [
  ...hazards,
  ['fire','רצפת אש','♨','#ff7238','מגפי אש','♜','נזק חום עולה בכל חמישה צעדים עד לתקרה.',1],
  ['ice','קרח דק','❄','#8efaff','מגפי אחיזה','⛸','עיכוב של תור עד שלושה בלי נזק לחיים.',1],
  ['laser','רשת לייזר','✴','#ff508f','משקפי לייזר','◉','פגיעה של 10% עד 30% מהחיים הנוכחיים.',2],
]
export const specials = {}
export const defenses = {}
for(const [id,name,glyph,color,tool,icon,description,unlock] of specs){
  const index=hazards.findIndex(h=>h[0]===id)
  specials[id]={index,id,name,glyph,color,description,price:140,special:true,
    defaultEffect:{kind:id,strength:1},
    strengthOptions:[1,2,3].map(value=>({value,label:String(value)})),
    defaultActivation:'step',activationOptions:[{value:'step',label:'דריכה'},{value:'manual',label:'ידנית'}]}
  const key=id+'-guard'
  defenses[key]={id:key,name:tool,icon,unlock,type:'protection',description:index>=0?'מנטרל את כל השפעות המלכודת בהפעלה אחת':id==='ice'?'מקצרים את העיכוב בקרח':'מפחיתים נזק מול '+name,
    space:2,usesPerVisit:1,upgradeLevel:0,maxUpgradeLevel:3,compatibleTrapTypes:[id],
    detection:{minUpgradeLevel:1,radius:1},impact:index>=0?{kind:'neutralize'}:id==='ice'?{kind:'thaw',turns:1}:{kind:'reduce-next-damage',amount:10}}
}

export function specialImpact(type,level,guest){
  const strength=[1,2,3].includes(level)?level:1
  if(type==='ice') return {delay:strength}
  if(type==='laser') return {damage:Math.ceil(guest.health*strength/10)}
  return {damage:5*strength+Math.min(10,Math.floor(guest.stepsTaken/5)*2)}
}
