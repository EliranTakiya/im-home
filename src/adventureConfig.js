// Fixed public sites must never encode the hidden destination.
export const adventureConfig = {
  house:'beginner-house', attempts:3, failure:'exhausted', maxHealth:100,
  symbols:['◆','☀','☾','✿'], repeats:2,
  sites:[
    {id:'lamp', name:'פנס הכניסה', type:'checkpoint', x:9,y:10, challenge:'pattern'},
    {id:'fork', name:'צומת הדרכים', type:'choice', x:9,y:9},
    {id:'seal', name:'חותם האחוזה', type:'checkpoint', x:9,y:7, challenge:'sum'},
  ],
  puzzles:{sum:{min:2, range:7},pattern:{length:3}},
  rewards:{
    checkpoint:[{id:'heal',health:20},{id:'walk',steps:5},{id:'ward',item:'ward'}],
    choice:[{id:'pace',steps:7,health:-10},{id:'rest',health:30,steps:-2},{id:'careful',steps:2}],
  },
  caps:{health:30,steps:7},
  items:{ward:{name:'קמע הגנה',icon:'◈',description:'סופג פגיעה אחת ממלכודת אחרי מגן החירום.',rarity:'common',scope:'visit',use:'trapDamage',limit:1}},
  objectives:[
    {id:'destination',name:'הגעה ליעד',mandatory:true},
    {id:'home',name:'חזרה לכניסה',mandatory:true,requires:['destination']},
    {id:'checkpoint',name:'השלמת תחנות הביקורת',type:'checkpoint'},
    {id:'choice',name:'בחירה בצומת',type:'choice'},
  ],
  noticeMs:3400,
}

export function siteGlyph(s) {
  return s.status==='done'?'✓':s.status==='exhausted'?'×':s.type==='choice'?'⇄':'⚑'
}
