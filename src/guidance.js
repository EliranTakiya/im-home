import {findShortestPath} from './navigation.js'
export function guidance(c,v){
 const mode=c.map.guidance
 if(!['partial','clear'].includes(mode)||!v.adventure)return ''
 const options=v.adventure.sites.filter(s=>!s.hidden&&!s.visited&&(!s.requires||s.requires.every(id=>v.adventure.sites.some(t=>t.id===id&&t.status==='done'))))
 const paths=options.map(s=>({s,path:findShortestPath(c,v.guest.position,s,v)})).filter(t=>t.path.length>1)
 paths.sort((a,b)=>a.path.length-b.path.length)
 if(!paths.length)return ''
 const {s,path}=paths[0],next=path[1],p=v.guest.position
 const direction=next.x>p.x?'מזרח':next.x<p.x?'מערב':next.y>p.y?'דרום':'צפון'
 return 'תחנה מוצעת · '+s.name+' · '+direction+(mode==='clear'?' · '+(path.length-1)+' צעדים · '+String.fromCharCode(65+s.x)+(s.y+1):'')
}
export function checkChain(sites){
 const seen=new Set()
 for(const s of sites){
   if(s.link&&seen.has(s.link))return false
   if(s.link)seen.add(s.link)
   if(s.requires?.some(id=>!sites.some(t=>t.id===id&&t.challenge)))return false
 }
 return true
}
