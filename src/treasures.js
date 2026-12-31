import {getChallengeHouse} from './challenges/houses.js'
import {advanced} from './advancedScore.js'
import {grantOre,loadCrafts} from './crafting.js'
import {deploySkills,milestones} from './skills.js'
export const rarities=['נפוץ','לא נפוץ','נדיר','אפי','אגדי','מיתולוגי']
const catalog=[
 ['מצפן הנשמות','Soul Compass','שריד',2,'✧','המחט שייכת לנווט שמעולם לא חזר מהארכיון.','compass','רמז לכיוון מעבר סודי'],
 ['לב האלמוות','Immortal Heart','מיתולוגיה',5,'♥','טיפה מדמו של שומר האבן פועמת בתוכו.','life','הישרדות עם 10 חיים בפגיעה קטלנית אחת'],
 ['שעון החול האבוד','Lost Hourglass','חפץ קסום',3,'⌛','כל גרגר הגיע משעון אחר במגדל.','time','עוד 15 שניות בחידה פעילה'],
 ['מפתח הצללים','Shadow Key','שריד',4,'⚿','המנעול הראשון הוטבע בצל הדלת.','key','פתיחת דלת כסף אחת'],
 ['גביש אנרגיה','Energy Crystal','אבן חן',2,'◇','בתוך הסדק פועם אור מהכור העתיק.','charge','מילוי מאגר הקרב האישי בלבד'],
 ['עין השומר','Guardian Eye','חפץ קסום',3,'◉','משקיפה מבעד לערפל על מה שנדרך.','eye','זיהוי מלכודות בטווח שתי משבצות לשלושה צעדים'],
 ['כתר האפלה','Crown of Darkness','אגדה',4,'♛','נשמר בחושך עד שהכתר שכח את אדונו.','crown','ביטול חסימת שומר ממתינה אחת'],
 ['קמע עוף החול','Phoenix Amulet','שריד',3,'♨','נמצא מתחת לגחלים הקרות במבצר.','heal','החזרת עד 15 חיים'],
 ['רסיס השחר','Dawn Shard','רסיס',1,'◁','שפת הזהב של מדליון השחר.'],
 ['רסיס הצהריים','Noon Shard','רסיס',2,'◯','בלבו חרוט קו המרידיאן.'],
 ['רסיס הדמדומים','Dusk Shard','רסיס',3,'▷','החלק האחרון בטבעת השמש.'],
 ['מדליון עתיק','Ancient Medallion','אגדה',4,'☼','שלושת חלקי היום התמזגו בשנית.'],
 ['פנינת הנמל','Harbour Pearl','אבן חן',0,'●','הובאה בסירתו של השען.'],
 ['כוס הזכוכית','Glass Cup','אוצר',1,'♜','האור עובר בה בגוון דבש.'],
 ['חותמת השער','Gate Seal','גביע',2,'⚜','ניתנה לראשון שחזר בשלום.'],
 ['מגילת האור','Scroll of Light','אוצר',1,'▤','מילים נראות רק מול אש קרה.'],
 ['צלוחית טל','Dew Vial','מתכלה',0,'♧','נאספה מעלי קיסוס לפני עלות השחר.','dew','ריפוי 8 חיים, מתכלה לצמיתות'],
 ['עורב הכסף','Silver Raven','אוצר',2,'♠','הפסלון מתעד את קולות האורחים בשתיקה.'],
 ['טבעת הליקוי','Eclipse Ring','אוצר',3,'◎','חושלה ביממה שבה לא עלתה השמש.'],
 ['ספיר החורף','Winter Sapphire','אבן חן',1,'❄','פאתו נחתכה בקרחון המלכותי.'],
 ['נזר הירקן','Jade Circlet','אוצר',3,'♕','עלה ירוק מאובן מחבר את קצותיו.'],
 ['מראת העננים','Cloud Mirror','חפץ קסום',2,'◈','המראה זוכרת את השמים מעל הבית הישן.'],
 ['כרוניקת החולות','Sand Chronicle','שריד',1,'▥','בין הדפים מסתתר חול אדום.'],
 ['אצטרובל ארד','Bronze Cone','אוצר',0,'♣','נוצק לזכר היער שנעלם.'],
 ['שושנת הרוחות','Wind Rose','שריד',2,'✥','הוצבה על גג המגדל הראשון.'],
 ['נר הלילה','Night Candle','אוצר',0,'♟','שעוותו נושאת את ריח המסדרון.'],
 ['גביש העומק','Deep Crystal','אבן חן',3,'♦','נכרה מתחת לאגם שאין בו אדוות.'],
 ['פסל האריה','Lion Statue','גביע',2,'♞','סמל מסדר חוקרי החותם.'],
 ['סיכת השושלת','Dynasty Pin','אגדה',4,'✵','שמות המלכים חרוטים בשוליה.'],
 ['שבר הכוכב','Starfall','מיתולוגיה',5,'✶','אחרון האורות שנפלו בחצר המזרחית.'],
]
export const treasures=catalog.map(([name,en,kind,rank,icon,lore,effect,description='לתצוגה בלבד'],i)=>({
 id:'t'+i,name,en,kind,rank,icon,lore,effect,description,uses:effect?1:0,cooldown:'visit',upgrade:effect==='heal'?1:0
}))
export const profileKey='im-home-vault-v1'
export const initialProfile=()=>({version:1,owned:{},claims:{},equipped:[],display:[],used:{}})
export function migrateProfile(value){
  if(value?.version!==1&&value?.version!==2)throw Error('גרסה לא מוכרת')
  const p=structuredClone(value)
  if(!p.owned||!p.used||!p.claims||!Array.isArray(p.display)||!Array.isArray(p.equipped))throw Error('נתוני אוסף חסרים')
  if(p.version===1){
    p.xp??=0
    p.ranks??={}
    p.badges??={}
    p.titles??={}
    p.crafted??={}
    grantOre(p)
    p.version=2
  }
  if(!Number.isSafeInteger(p.xp)||p.xp<0||!Number.isSafeInteger(p.material)||p.material<0)throw Error('נתוני התקדמות שגויים')
  return p
}
export function loadProfile(storage){
  const raw=(storage??globalThis.localStorage).getItem(profileKey)
  if(raw===null||raw===undefined)return initialProfile()
  return migrateProfile(JSON.parse(raw))
}
export function saveProfile(p,storage){
  const db=storage??globalThis.localStorage
  loadProfile(db)
  db.setItem(profileKey,JSON.stringify(migrateProfile(p)))
}
export function choose(p,id,slot){
  const item=treasures.find(t=>t.id===id)
  if(!item||!p.owned[id]||!['equipped','display'].includes(slot))return p
  if(p[slot].includes(id))return {...p,[slot]:p[slot].filter(x=>x!==id)}
  if(p[slot].length>=(slot==='display'?3:2))return p
  if(slot==='equipped'&&(!item.effect||p.used[id]||(['life','heal','dew'].includes(item.effect)&&p.equipped.some(x=>['t1','t7','t16'].includes(x)))))return p
  return {...p,[slot]:[...p[slot],id]}
}

export function award(p,v){
  if(!getChallengeHouse(v.houseId)||v.visitType!=='challenge')return p
  const sources=(v.adventure?.sites??[]).filter(s=>s.status==='done'&&['secret','chest','room'].includes(s.type)).map(s=>s.id)
  if(v.outcome==='completed')sources.push('victory')
  if(v.adventure?.trail?.status==='done')sources.push('seal')
  const data=structuredClone(p)
  for(const source of sources){
    const token=v.id+'/'+source
    if(data.claims[token])continue
    const item=source==='victory'?'t14':source==='seal'?'t27':treasures.find(t=>!['t11','t14','t27'].includes(t.id)&&!data.owned[t.id])?.id
    if(!item)continue
    data.claims[token]=item
    data.owned[item]??={visit:v.id,source,house:v.houseId,date:v.startedAt}
  }
  if(['t8','t9','t10'].every(id=>data.owned[id]))data.owned.t11??={visit:v.id,source:'שלושת הרסיסים',date:v.startedAt}
  if(v.outcome!=='active'){
    const result=advanced(v)
    if(result){
      data.titles??={}
      for(const name of result.titles)data.titles[name]??=v.id
    }
  }
  milestones(data,v)
  grantOre(data)
  return data
}
export function prepareRelics(v,p){
  if(v.relics||!getChallengeHouse(v.houseId)||v.visitType!=='challenge')return
  v.relics={spent:[],items:p.equipped.filter(id=>p.owned[id]&&!p.used[id]).slice(0,2)}
  deploySkills(v,p)
  loadCrafts(v,p)
}
export function ready(v,id){return v.relics?.items.includes(id)&&!v.relics.spent.includes(id)}
export function activateRelic(current,id,now){
  if(!ready(current,id)||current.pendingAction||current.outcome!=='active')return current
  const v=structuredClone(current),g=v.guest
  const at=v.adventure.sites.find(s=>[s,s.to].some(p=>p&&p.x===g.position.x&&p.y===g.position.y))
  let text=treasures.find(t=>t.id===id)?.name
  if(id==='t7'||id==='t16'){
    if(g.health>=100)return current
    g.health=Math.min(100,g.health+(id==='t7'?(v.crafts?.temper?20:15):8))
  }else if(id==='t2'&&at?.deadline>now)at.deadline+=15000
  else if(id==='t3'&&at?.type==='door'&&at.status==='ready'&&at.key==='silver'&&!at.requires?.length)at.status='done'
  else if(id==='t5')v.relics.detectUntil=g.stepsTaken+3
  else if(id==='t6'&&v.spectator?.blockedMovePending&&v.ownerMode==='ai')v.spectator.blockedMovePending=false
  else if(id==='t4'&&v.combat?.energy<10)v.combat.energy=Math.min(10,v.combat.energy+3)
  else if(id==='t0'){
    const secret=v.adventure.sites.find(s=>s.type==='secret'&&s.hidden)
    if(!secret)return current
    text+=' · '+(Math.abs(secret.x-g.position.x)>Math.abs(secret.y-g.position.y)?secret.x>g.position.x?'מזרחה':'מערבה':secret.y>g.position.y?'דרומה':'צפונה')
  }else return current
  v.relics.spent.push(id)
  v.events.push({type:'relic',turn:g.turns,message:text})
  return v
}
export const detects=(v,t)=>v.relics?.detectUntil>v.guest.stepsTaken&&Math.max(Math.abs(t.x-v.guest.position.x),Math.abs(t.y-v.guest.position.y))<=2

export function commitDiscovery(v,storage){
  if(!v.relics)return
  const p=loadProfile(storage)
  const next=award(p,v)
  if(v.relics.spent.includes('t16')){
    next.used.t16=true
    next.equipped=next.equipped.filter(x=>x!=='t16')
  }
  if(JSON.stringify(next)!==JSON.stringify(p))saveProfile(next,storage)
}
export function exhibits(c,p){
  return p.display.flatMap((id,i)=>{
    const r=c.map.rooms[i]
    if(!p.owned[id]||!r)return []
    return [{x:r.x,y:r.y,icon:treasures.find(t=>t.id===id)?.icon}]
  })
}

export function collected(visit,entries){
  if(!visit.relics)return []
  try {
    const profile=award(loadProfile(),visit)
    const ids=entries?.map(e=>e.type==='trail'?'seal':e.site)
    const fresh=treasures.filter(t=>profile.owned[t.id]?.visit===visit.id)
    if(!ids)return fresh
    const matching=fresh.filter(t=>ids.includes(profile.owned[t.id].source))
    if(matching.some(t=>['t8','t9','t10'].includes(t.id)))return matching.concat(fresh.filter(t=>t.id==='t11'))
    return matching
  } catch {
    // VisitGame reports storage errors. Never block the results screen.
    return []
  }
}
