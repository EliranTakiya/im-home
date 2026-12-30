// An optional trail lives entirely inside the visit snapshot.
export function investigation(sites){
  const clues=sites.filter(s=>s.evidence).map(s=>s.id)
  if(clues.length<2)return null
  const fragments=sites.filter(s=>s.fragment).map(s=>s.fragment)
  const seal=fragments.length===3?{code:fragments.join(''),draft:'',attempts:0}:null
  return {version:1,seal,clues,found:[],status:'hidden'}
}
export function investigate(v,site,log){
  const trail=v.adventure.trail
  if(!trail || !site || !trail.clues.includes(site.id) || trail.found.includes(site.id))return
  trail.found.push(site.id)
  trail.status=trail.found.length===trail.clues.length?(trail.seal?'locked':'ready'):'active'
  if(trail.status==='locked')log(v,'lock','נמצאו כל החלקים · הרכיבו את החותם בלשונית המשימות',site)
  log(v,'evidence',site.evidence+' · '+trail.found.length+'/'+trail.clues.length,site)
  if(trail.status==='ready')log(v,'unseal','החותם הושלם · בחרו תגמול במשימות המסע',site)
}
export function settleTrail(current,action,log,collect,config){
  const trail=current.adventure.trail
  if(trail?.status==='locked'&&action.type==='seal'){
    const v=structuredClone(current),t=v.adventure.trail
    if(action.attempt!==t.seal.attempts||action.draft!==t.seal.draft)return current
    if(action.value==='erase')t.seal.draft=t.seal.draft.slice(0,-1)
    else if(['☾','◆','☀'].includes(action.value)&&t.seal.draft.length<3)t.seal.draft+=action.value
    else if(action.value==='check'&&t.seal.draft.length===3){
      t.seal.attempts++
      if(t.seal.draft===t.seal.code)t.status='ready'
      else{
        t.seal.draft=''
        if(t.seal.attempts>=3)t.status='failed'
      }
      log(v,'seal',t.status==='ready'?'החותם הורכב':t.status==='failed'?'החותם נשבר · המשיכו בביקור':'הסדר שגוי',null)
    }else return current
    return v
  }
  if(action.type!=='trail')return current
  if(trail?.status!=='ready'||!['ward','steps'].includes(action.value))return current
  const v=structuredClone(current)
  const a=v.adventure
  if(action.value==='ward'){
    if(!collect(a.inventory,config.items,'ward','trail'))return current
  }else v.stepBudget+=config.trail.steps
  a.trail.status='done'
  a.trail.reward=action.value
  log(v,'trail',action.value==='ward'?'החותם העניק קמע הגנה':'החותם הוסיף '+config.trail.steps+' צעדים')
  return v
}
