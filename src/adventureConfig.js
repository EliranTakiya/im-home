// Fixed public sites must never encode the hidden destination.
export const adventureConfig = {
  house:'beginner-house', attempts:3, failure:'exhausted', maxHealth:100,
  symbols:['◆','☀','☾','✿'], repeats:2,
  sites:[
    {id:'lamp', name:'פנס הכניסה', type:'checkpoint', x:9,y:10, challenge:'pattern'},
    {id:'fork', name:'צומת הדרכים', type:'choice', x:9,y:9},
    {id:'seal', name:'חותם האחוזה', type:'checkpoint', x:9,y:7, challenge:'sum'},
    {id:'oak',name:'תיבת האלון',type:'chest',x:8,y:9,loot:{item:'brass',steps:3}},
    {id:'ring',name:'מפתח הכסף',type:'key',x:10,y:9,loot:{item:'silver'}},
    {id:'vault',name:'תיבת הפליז',type:'chest',x:11,y:9,key:'brass',loot:{item:'tonic',steps:4}},
    {id:'gallery',name:'דלת הגלריה',type:'door',x:8,y:8,to:{x:9,y:8},key:'silver'},
  ],
  puzzles:{sum:{min:2, range:7},pattern:{length:3}},
  rewards:{
    checkpoint:[{id:'heal',health:20},{id:'walk',steps:5},{id:'ward',item:'ward'}],
    choice:[{id:'pace',steps:7,health:-10},{id:'rest',health:30,steps:-2},{id:'careful',steps:2}],
  },
  caps:{health:30,steps:7},
  items:{
    brass:{name:'מפתח פליז',icon:'⚿',description:'פותח את תיבת הפליז ונצרך בפתיחה.',scope:'visit',rarity:'common',use:'chest',consume:true,limit:1},
    silver:{name:'מפתח כסף',icon:'⚿',description:'פותח את דלת הגלריה ונשאר בתיק.',scope:'visit',rarity:'common',use:'door',consume:false,limit:1},
    tonic:{name:'שיקוי מרפא',icon:'✚',description:'לשימוש מתוך התיק לאחר פגיעה.',scope:'visit',rarity:'uncommon',use:'heal',health:25,limit:1},
    ward:{name:'קמע הגנה',icon:'◈',description:'סופג פגיעה אחת ממלכודת אחרי מגן החירום.',rarity:'common',scope:'visit',use:'trapDamage',limit:1}},
  objectives:[
    {id:'room',name:'פתרון חדרי החידות',type:'room'},
    {id:'timed',name:'אתגרי שעון החול',type:'timed'},
    {id:'chest',name:'פתיחת התיבות',type:'chest'},
    {id:'key',name:'איסוף מפתח הכסף',type:'key'},
    {id:'door',name:'פתיחת דלת הגלריה',type:'door'},
    {id:'destination',name:'הגעה ליעד',mandatory:true},
    {id:'home',name:'חזרה לכניסה',mandatory:true,requires:['destination']},
    {id:'checkpoint',name:'השלמת תחנות הביקורת',type:'checkpoint'},
    {id:'choice',name:'בחירה בצומת',type:'choice'},
  ],
  trail:{steps:4,risk:10},
  noticeMs:3400,
}

export function siteGlyph(s) {
  if(s.status!=='done'){
    if(s.type==='timed') return '◷'
    if(s.type==='room') return '◇'
    if(s.type==='secret') return '✦'
    if(s.type==='door') return '▥'
    if(s.type==='key') return '⚿'
    if(s.type==='chest') return s.key?'▣':'▤'
  }
  return s.status==='done'?'✓':s.status==='exhausted'?'×':s.type==='choice'?'⇄':'⚑'
}
