const historyKey='im-home-puzzle-records-v1'
export function readRecords(storage){
  try{
    const value=JSON.parse((storage??globalThis.localStorage)?.getItem(historyKey)??'null')
    return value?.version===1&&Array.isArray(value.entries)?value.entries:[]
  }catch{return []}
}
export function recordPuzzles(v,storage){
  try{
    const target=storage??globalThis.localStorage
    const raw=target?.getItem(historyKey)
    if(raw){
      const value=JSON.parse(raw)
      if(value?.version!==1||!Array.isArray(value.entries))return
    }
    const opened=(v.adventure?.sites??[]).filter(s=>s.puzzle?.topic&&(s.status!=='ready'||s.attempts>0))
    if(!opened.length)return
    const entries=readRecords(target)
    for(const site of opened){
      const index=site.puzzle.index
      const previous=entries.find(e=>e.visit===v.id&&e.site===site.id)
      const entry={visit:v.id,site:site.id,index,attempts:site.attempts,hints:site.puzzle.revealed,solved:['won','done'].includes(site.status)}
      if(previous)Object.assign(previous,entry)
      else entries.push(entry)
    }
    const next=JSON.stringify({version:1,entries})
    if(next!==raw)target?.setItem(historyKey,next)
  }catch{return}
}
