// One entry per activated trap. Continuing effects live on the visit snapshot.
export const hazards=[
  ["poison","ענן רעל","☠","#ace94f","מסכת נשימה","☠","נזק מדורג בדריכה ובשני הצעדים הבאים",2],
  ["field","שדה חשמלי","ϟ","#ffe066","חליפה מבודדת","ϟ","פריקה לפי מספר הכלים בתיק",3],
  ["collapse","רצפה קורסת","⛋","#ce8f62","חבל חילוץ","⛋","נפילה ופגיעה מוגברת בדרך חזרה",2],
  ["walls","קירות נעים","⧓","#eaae90","מגן לחץ","⧓","לחץ מוגבר במעבר צר",2],
  ["dark","מלכודת אפלה","☾","#bb99ff","פנס קסום","☾","צריבת צל לפי מספר הצעדים מאז ההתחלה",3],
  ["magnet","שדה מגנטי","∩","#ef709c","מגן מגנטי","∩","משיכה לפי מספר השימושים שנותרו בציוד",3],
  ["spike","רצפת דוקרנים","⋀","#f0dad1","מגפיים משוריינים","⋀","דקירה בעוצמה קבועה לכל דרגה",1],
  ["vortex","מערבולת מאגית","◎","#7deaff","קמע יציבות","◎","סחרור ברבעי סיבוב לפי העוצמה",4],
  ["confusion","בלבול","⇄","#f296ff","מצפן מאגי","⇄","היפוך כיוון המבט ופגיעת בלבול",4],
  ["shock","גל הדף","≋","#67cfed","מגן אנרגיה","≋","נזק ועיכוב כאשר החיים מעל למחצית",4],
  ["curse","קללת חולשה","✧","#d395fb","שיקוי טיהור","✧","מחזקת פגיעה אחת בארבעת הצעדים הבאים",5],
  ["paralysis","שיתוק","⊠","#ff8760","קמע שחרור","⊠","עיכוב ופגיעה עצבית קלה",5],
  ["drain","ניקוז אנרגיה","⊖","#77e7b6","סוללת אנרגיה","⊖","תשישות לפי שיעור ניצול מכסת הצעדים",5],
  ["illusion","אשליה","◈","#91a7ff","משקפי ראיית אמת","◈","פגיעת מראה לפי מספר המלכודות שהופעלו",6],
  ["teleport","שיגור כפוי","⇱","#eaadff","עוגן מאגי","⇱","החזרה למשבצת הקודמת ופגיעת מעבר",6],
  ["deception","רצפת תעתוע","◫","#d7bd86","גלאי רצפה","◫","לוח מתחלף לפי זוגיות הצעד, עיכוב או נזק",6],
  ["time","מלכודת זמן","◷","#ffc76c","קמע הגנת זמן","◷","השהיה מדורגת במחזור של שלושה תורות",7],
]

export function hazardImpact(type,n,v,exits){
  const g=v.guest,tools=Object.values(v.equipment?.tools??{})
  switch(type){
    case 'poison':return {damage:n*2,poison:n}
    case 'field':return {damage:4*n+Math.min(6,2*tools.length)}
    case 'collapse':return {damage:5*n+(v.stage==='returning'?5:0),delay:1}
    case 'walls':return {damage:(exits<3?7:3)*n}
    case 'dark':return {damage:n*3+Math.min(9,Math.floor(g.stepsTaken/3))}
    case 'magnet':return {damage:2*n+Math.min(9,tools.reduce((sum,t)=>sum+t.usesRemaining,0)),delay:tools.length?1:0}
    case 'spike':return {damage:6*n}
    case 'vortex':return {rotate:n}
    case 'confusion':return {rotate:2,damage:3*n}
    case 'shock':return {damage:4*n,delay:g.health>50?1:0}
    case 'curse':return {curse:2*n}
    case 'paralysis':return {delay:n,damage:n}
    case 'drain':return {damage:3*n+Math.min(10,Math.floor(10*g.stepsTaken/v.stepBudget))}
    case 'illusion':return {damage:2*n+Math.min(10,Object.values(v.trapStates).filter(t=>t.triggered).length*2)}
    case 'teleport':return {bounce:true,damage:2*n}
    case 'deception':return g.stepsTaken%2?{delay:n}:{damage:5*n}
    case 'time':return {delay:Math.min(4,n+g.turns%3)}
    default:throw new Error('Unknown hazard '+type)
  }
}
