export const recipes={
 temper:{name:'ליטוש קמע עוף החול · ריפוי נוסף של 5 חיים',cost:3,requires:'t7'},
 guard:{name:'חיזוק כלי מגן · שימוש נוסף לכלי הראשון בביקור',cost:4,requires:'t14'},
 forge:{name:'תבניות מלכודת לסדנה הביתית',cost:2,requires:'t0'},
 amulet:{name:'איחוי מדליון השמש · הגנה נוספת מפגיעה ראשונה',cost:3,requires:'t11'}
}
export function grantOre(p){
 p.material??=0
 p.mined??={}
 for(const id of Object.keys(p.owned)){
   if(p.mined[id])continue
   p.mined[id]=true
   p.material++
 }
}
export function craft(p,key){
 const recipe=recipes[key]
 if(!recipe||!p.owned[recipe.requires]||p.crafted?.[key]||!(p.material>=recipe.cost))return p
 return {...p,material:p.material-recipe.cost,crafted:{...p.crafted,[key]:true}}
}
export function loadCrafts(v,p){
 if(!v.relics||v.crafts)return
 v.crafts={...p.crafted}
 const first=Object.values(v.equipment?.tools??{})[0]
 if(first&&v.crafts.guard)first.usesRemaining++
 if(v.crafts.amulet&&!v.skill?.armor)v.medallion=2
}
