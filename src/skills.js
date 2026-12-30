// Discovery and completion milestones pay once across retries.
export const paths=[
 ['חוקר','שני צעדים נוספים','הארכת חידה מתוזמנת או צעד נוסף'],
 ['מומחה מלכודות','ספיגת 3 נזק מהפגיעה הראשונה','הפחתת עוד 2 נזק באותה פגיעה'],
 ['לוחם','שתי יחידות כוח בקרב','הגנה נוספת באימון קרב'],
 ['אסטרטג','ניסיון נוסף בחידה הראשונה','רמז נוסף בחידה הראשונה'],
 ['צייד אוצרות','רמז כיוון חינם למעבר','תוספת צעד לאיסוף תיבה']
]
export const level=p=>1+Math.floor((p.xp??0)/50)
export function milestones(p,v){
  p.badges??={}
  p.xp??=0
  const grant=(id,xp)=>{
    if(Object.hasOwn(p.badges,id))return
    p.badges[id]=v.id
    p.xp+=xp
  }
  const a=v.adventure
  for(const s of a?.sites??[])if(s.status==='done')grant('site-'+s.id,s.puzzle?30:15)
  if(a?.trail?.status==='done')grant('investigation',40)
  if(v.outcome==='completed'){
    grant('victory',50)
    if(v.guest?.damageTaken===0)grant('clean',35)
    if(v.guardian?.difficulty==='hard')grant('hard',50)
  }
}
export function train(p,index){
  if(!paths[index])return p
  const ranks=p.ranks??{}
  const rank=ranks[index]??0
  if(rank>=2||level(p)-1<=Object.values(ranks).reduce((a,b)=>a+b,0))return p
  return {...p,ranks:{...ranks,[index]:rank+1},path:index}
}
export function deploySkills(v,p){
  const path=p.path,rank=p.ranks?.[path]
  if(!rank||v.skill||!v.relics)return
  v.skill={path,rank}
  const site=v.adventure?.sites.find(s=>s.puzzle?.topic)
  if(path===0){
    v.stepBudget+=2
    const timed=v.adventure?.sites.find(s=>s.seconds)
    if(rank>1){if(timed)timed.seconds+=10;else v.stepBudget++}
  }
  if(path===1)v.skill.armor=rank===2?5:3
  if(path===3&&site){
    site.limit++
    if(rank===2){if(site.maxHints<3)site.maxHints++;else v.stepBudget++}
  }
  if(path===4){
    const secret=v.adventure?.sites.find(s=>s.hidden&&s.type==='secret')
    if(secret)v.skill.clue=secret.x<v.entrance.x?'חפשו מעבר במערב':'חפשו מעבר במזרח'
  }
}
