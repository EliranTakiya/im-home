import { siteFor } from '../expedition.js'

const worlds=[
  ['pyramid','Ancient Pyramid','הפירמידה העתיקה','פענחו את כתובות השמש וחפשו את חדר הקבורה.','#ffc05d','☥','floor fire electric','room',4,4],
  ['ice','Ice Palace','היכל הקרח','עקבו אחר סימני הכפור בין אולמות הבדולח.','#92eeff','❄','ice electric ice','checkpoint',5,4],
  ['fire','Fire Fortress','מבצר האש','חצו את כבשני הבזלת לפני ששעון החול יתרוקן.','#ff6439','♨','fire floor fire','timed',6,4],
  ['lab','Secret Laboratory','המעבדה הסודית','חשבו את קוד המערכת ועקפו את הלייזרים.','#38ffd8','⚛','laser electric laser','room',4,5],
  ['haunted','Haunted Mansion','אחוזת הרוחות','בחרו עסקה עם הרוחות בגלריית הדיוקנאות.','#bb96f7','☾','floor gas ice','choice',5,5],
  ['jungle','Jungle Temple','מקדש הג׳ונגל','גלו מנהרה בין שורשי העצים ועקפו את גז הרעל.','#94db61','♣','gas floor fire','checkpoint',6,5],
  ['prison','Underground Prison','הכלא התת־קרקעי','אספו מפתחות והתגנבו דרך אגפי השמירה.','#b4c1ca','⚿','door electric laser','room',4,6],
  ['tower','Wizard Tower','מגדל הקוסם','פתחו שער נסתר בין הכוכבים.','#cb7aff','✧','ice laser floor','timed',5,6],
  ['castle','Master Castle','טירת האדון','פתרו את צפני הכתר בין שערי המצודה.','#ffc788','♛','fire laser ice electric floor','timed',6,6],
]

export const newHouses=worlds.map(([id,name,title,description,accent,glyph,types,puzzle,left,right],index)=>{
  const order=index+4
  const rooms=[]
  const passages=[]
  const room=(x,y,w,h,label)=>rooms.push({id:id+'-'+rooms.length,x,y,w,h,label})
  const link=(x,y,width,height)=>passages.push({id:id+'-link-'+passages.length,x,y,width,height})
  for(const y of [0,7]){
    room(0,y,left,4,y?'אגף המערב':title)
    room(left+2,y,16-left-right,4,y?'שער הכניסה':'אולם הסמלים')
    room(20-right,y,right,4,y?'מחסן':'חדר האוצר')
    link(left,y+1,2,2)
    link(18-right,y+1,2,2)
  }
  link(left-3,4,2,3)
  link(21-right,4,2,3)
  if(index%3!==1) link(9,4,2,3)
  if(index%3!==2) link(left-1,5,22-right-left,1)
  const adventureSites=[
    siteFor('key',8,9),siteFor('door',11,8),siteFor('chest',2,9),siteFor('vault',17,1),
    {...siteFor(puzzle,9,2,index>5?20:35),name:title+' · '+glyph},
    {...siteFor('secret',1,1),name:'שריד '+title,exit:{x:left-3,y:5}},
    siteFor('event',17,8),
  ]
  if(index>=6) adventureSites.push(siteFor('choice',3,2),siteFor('room',16,9))
  const positions=[[2,7],[16,2],[10,3],[18,9],[1,2]]
  const traps=types.split(' ').map((trapType,i)=>({
    id:id+'-trap-'+i,trapType,x:positions[i][0],y:positions[i][1],visibility:'visible',
    effect:{strength:1+Math.floor(index/4),...(trapType==='floor'?{kind:'delay'}:{})},
  }))
  const entrance={x:9,y:11}
  const shade=n=>'#'+accent.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*n).toString(16).padStart(2,'0')).join('')
  return {id,order,name,title,description,version:2,objective:'מצאו את היעד וחזרו אל הכניסה.',difficulty:index<3?'מתקדמים':'מומחים',
    guardianDifficulty:index<3?'normal':'hard',guardianPerks:index<3?['trap-reinforcement']:['trap-reinforcement','spectator-control'],
    medalThresholds:{gold:1,silver:1.45},theme:{id,accent,lamp:accent,frame:shade(.55),wall:shade(.14),room:shade(.25),corridor:shade(.32),floor:shade(.19),grain:id},
    decor:rooms.map(r=>({x:r.x,y:r.y,glyph,label:r.label})),traps,
    map:{width:20,height:12,rooms,passages,walls:[],entrances:[entrance],exits:[{...entrance}],adventureSites}}
})
