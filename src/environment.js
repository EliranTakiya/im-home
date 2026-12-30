export const reactions={
 water:{name:'מים',targets:['fire','spike'],label:'כיבוי אש או חסימת דוקרנים'},
 frost:{name:'קרח',targets:['walls','laser','magnet','floor'],label:'הקפאת מנגנון'},
 spark:{name:'חשמל',targets:['door','field','electric'],label:'הפעלת מפסק מעקף'},
 antidote:{name:'נוגדן',targets:['gas','poison'],label:'טיהור רעל'},
 sun:{name:'אור',targets:['ice','dark','curse','illusion'],label:'פיזור כישוף או הפשרת קרח'}
}
export const compatible=(element,trap)=>trap?.type==='trap'&&trap.visibility!=='hidden'&&reactions[element]?.targets.includes(trap.trapType)
export function reactAt(c,v,s,log){
 const trap=c.items.find(t=>t.id===s.link)
 const state=v.trapStates[s.link]
 if(!state||!compatible(s.element,trap)||s.status!=='ready'||state.triggered||state.ignored)return false
 // A single direct link with no dispatch to another station.
 state.ignored=true
 s.status='done'
 log(v,'reaction',reactions[s.element].label+' · '+trap.name,s)
 return true
}
