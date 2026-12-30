import {evidencePuzzle,vaultPuzzle,scalePuzzle} from './puzzleDevices.js'
// Every instance is plain JSON. Only createPlan draws a new seed.
export const topics=['ניהול מלאי','משוואות','יחסים','סדרות','היסק','אמת ושקר','כספת','כתב סתרים','פענוח סמלים','דפוסים','הבדלים','מרחב','סיבוב','זיכרון רצף','זיכרון מיקום','מראות','גלגלי שיניים','מעגלים','מאזניים','הקצאת משאבים','חקירה','ראיות','תכנון מסלול','סביבה','מנגנון משולב']
export const puzzleRules={attempts:[4,3,3],hints:[3,3,2],cooldown:[2,4,6],global:9}
const range=n=>Array.from({length:n},(_,i)=>i)
const sum=a=>a.reduce((x,y)=>x+y,0)
const digits='0123456789'
const turn='↑→↓←'
const symbols='◆●▲★■☀'
const permutations=a=>a.length?a.flatMap(x=>permutations(a.filter(y=>y!==x)).map(rest=>[x,...rest])):[[]]
const mod=(x,n)=>(x%n+n)%n
const rotate=(a,n)=>a.slice(n).concat(a.slice(0,n))
function unique(pool,accept){
  const answers=pool.filter(accept)
  if(answers.length!==1)throw Error('Ambiguous lock')
  return answers[0]
}
function numeric(question,line,test,hint){
  const result=unique(range(1000),test)
  return {question,line,answer:String(result),keys:digits,hint}
}
function ledger(k,d,b){
  const a=3+d, n=4+d
  if(k===0){
    const ops=b?[['+',8],['×',3],['−',5]]:[['×',2],['−',6],['+',11]]
    if(d)ops.push(['×',2])
    if(d===2)ops.push(['−',13])
    const apply=x=>ops.reduce((v,[op,y])=>op==='×'?v*y:op==='+'?v+y:v-y,x)
    const end=apply(b?17:24)
    return numeric('כמה מטבעות היו בכספת לפני פעולות הגזבר? הפעולות בוצעו משמאל לימין, בלי קדימות כפל.',ops.map(p=>p.join('')).join(' → ')+' → '+end,x=>apply(x)===end,'עברו מהסכום הסופי לאחור והפכו כל פעולה.')
  }
  if(k===1){
    const factor=b?3:2, extra=d?d+2:0
    const rule=x=>factor*x+(b?extra:-extra)
    const cost=x=>x*a+rule(x)*n+(d===2?x+rule(x)+5:0)
    const total=cost(7)
    return numeric('מה ערך מטבע A אם אלה רישומי החלפן?', 'B = '+factor+' × A'+(extra?(b?' + ':' − ')+extra:'')+'   •   '+a+'A + '+n+'B'+(d===2?' + (A + B + 5)':'')+' = '+total,x=>cost(x)===total,'החליפו כל B בביטוי המכיל רק A.')
  }
  if(k===2){
    const rates=(b?[150,80,125,60]:[80,75,150,120]).slice(0,d+2)
    const total=x=>rates.reduce((v,r)=>v*r/100,x)
    return numeric('אחרי כל שלב נשאר האחוז המצוין מהכמות שבשלב הקודם. מה הייתה הכמות המקורית?',rates.map(n=>n+'%').join(' → ')+' → '+total(400),x=>total(x)===total(400),'חלקו בכל גורם יחסי מהסוף להתחלה.')
  }
  if(k===3){
    const delta=b?[3,-2,6,1]:[2,5,-1,4]
    const period=delta.slice(0,d+2)
    const seq=[b?20:10]
    for(let i=0;i<period.length*2;i++)seq.push(seq.at(-1)+period[i%period.length])
    return numeric('ההפרשים חוזרים במחזור של '+period.length+' צעדים. מה החריטה הבאה?',seq.join(' → ')+' → ?',x=>x-seq.at(-1)===seq[1]-seq[0],'רשמו את ההפרש בין כל שתי חריטות סמוכות.')
  }
  if(k===19){
    const capacity=25+5*d, price=b?5:3, units=b?2:1
    const profit=x=>x*(price+2)+Math.floor((capacity-x*units)/3)*price
    const options=range(10+d).filter(x=>x%2===(b?0:1)&&x*units+3*(2+d)<=capacity)
    const best=Math.max(...options.map(profit))
    return numeric('כמה חבילות A להעמיס לרווח מרבי? הקיבולת '+capacity+'. החץ מציין נפח ואז רווח. חבילות שלמות בלבד. דרושות לפחות '+(2+d)+' חבילות B. מספר חבילות A '+(b?'זוגי':'אי־זוגי')+' ולכל היותר '+(9+d)+'.','A: '+units+' → '+(price+2)+'   •   B: 3 → '+price,x=>options.includes(x)&&profit(x)===best,'משמאל לנקודת החץ מופיע נפח ומימין רווח. בדקו מה נשאר ל־B בכל אפשרות.')
  }
}

function orderLock(k,d,b,draw){
  const names={4:'סדרו את העדים לפי זמן כניסתם',6:'סדרו את ספרות הכספת',20:'שחזרו את סדר פריצת החדרים',21:'סדרו את הראיות לפי זמן השארתן'}
  const n=3+d
  const keys=k===6?'73915':k===20?'ABCDE':symbols
  const pool=Array.from(keys).slice(0,n)
  const orders=permutations(pool)
  const target=orders[draw(orders.length)]
  const clues=[]
  const add=(text,ok)=>clues.push({text,ok})
  const head=target[0],tail=target[n-1]
  if(b)add('בין '+head+' לבין '+tail+' יש '+(n-2)+' מקומות.',a=>Math.abs(a.indexOf(head)-a.indexOf(tail))===n-1)
  else add(head+' מוקדם יותר מ־'+tail,a=>a.indexOf(head)<a.indexOf(tail))
  for(let i=n-1;i>=1;i--){
    const x=target[i-1],y=target[i]
    if(b&&i===1)add(y+' אינו הראשון וגם לא האחרון',a=>![0,n-1].includes(a.indexOf(y)))
    else if(i%2)add(y+' מיד אחרי '+x,a=>a.indexOf(y)===a.indexOf(x)+1)
    else add(x+' לפני '+y,a=>a.indexOf(x)<a.indexOf(y))
  }
  const accept=a=>clues.every(c=>c.ok(a))
  if(orders.filter(accept).length>1)add(head+' לפני '+target[1],a=>a.indexOf(head)<a.indexOf(target[1]))
  const answer=unique(orders,accept).join('')
  return {question:names[k]+'. כל סימן פעם אחת, מהראשון לאחרון.',line:clues.map(c=>c.text).join(' · '),rtl:true,keys:pool.join(''),answer,hint:'מקמו תחילה את הזוגות הצמודים כיחידה אחת.'}
}
function witness(d,b){
  const people='ABCDE'.slice(0,3+d)
  const claims=[...people].map((p,i)=>({p,accused:people[(i+1)%people.length],deny:b?i!==1:i===0}))
  const truths=x=>claims.filter(c=>(c.accused===x)!==c.deny).length
  const count=b?people.length:0
  return {question:'יש גנב אחד. בדיוק '+count+' מהעדים דוברים אמת. מי הגנב?',line:claims.map(c=>c.p+' טוען כי '+c.accused+(c.deny?' אינו':' הוא')+' הגנב').join(' · '),rtl:true,keys:people,answer:unique([...people],x=>truths(x)===count),hint:'בדקו עבור כל חשוד כמה עדויות יהיו נכונות אם הוא הגנב.'}
}
function circuit(d,b,draw){
  const n=3+d, masks=range(2**n)
  const bits=x=>x.toString(2).padStart(n,'0')
  const moves=range(n).map(i=>(1<<i)|(i?1<<(i-1):0)|(b&&i>1?1<<(i-2):0))
  const flip=m=>moves.reduce((x,v,i)=>m&(1<<i)?x^v:x,0)
  const start=flip(2**n-1-Number(b)-2*draw(2**(n-3)))
  const solution=unique(masks,m=>flip(m)===start)
  return {question:'כבו את כל הנורות. כל מתג הופך את הנורות המסומנות ב־1 בשורה שלו. אפשר לבטל בחירה.',line:bits(start),keys:'01',answer:bits(solution),switches:[...moves].reverse().map(bits),hint:'הנורה השמאלית מושפעת רק מהמתג הראשון. המשיכו משמאל לימין.'}
}
function signal(k,d,b,draw){
  const n=3+d,keys=symbols.slice(0,n)
  const grid=()=>range(n).map(()=>keys[draw(n)]).join('')
  const message=grid()
  if(k===7||k===8){
    const alphabet=k===7?'ABCDEFG':'1234567'
    const code=rotate([...alphabet].slice(0,n),1+draw(n-1))
    const plain=[...message].map(ch=>code[keys.indexOf(ch)])
    const shift=b?d+1:0
    const answer=rotate(plain,shift).join('')
    return {question:'פענחו את הכתובת לפי המפתח.'+(shift?' לאחר הפענוח העבירו '+shift+' תווים מתחילת התשובה לסופה.':''),line:[...keys].map((s,i)=>s+'='+code[i]).join('  ')+'    |    '+message,keys:alphabet.slice(0,n),answer,hint:'רשמו את ההחלפות לפי סדר הסימנים משמאל לימין.'}
  }
  if(k===9){
    const lines=range(n).map(i=>rotate([...keys],mod((b?-1:1)*i,n)).join(''))
    return {question:'כל שורה היא הזזה מעגלית במקום אחד של קודמתה. השלימו את השורה האחרונה.',line:lines.slice(0,-1).join(' / '),keys,answer:lines.at(-1),hint:'בדקו לאן עבר הסמל הראשון בשורה השנייה.'}
  }
  if(k===10){
    const positions=permutations(range(n))[draw([6,24,120][d])].slice(0,d+1).sort((x,y)=>x-y)
    const other=[...message].map((x,i)=>positions.includes(i)?keys[(keys.indexOf(x)+1)%n]:x).join('')
    const diffs=range(n).filter(i=>message[i]!==other[i])
    return {question:'הזינו את מספרי העמודות השונות '+(b?'בסדר יורד':'בסדר עולה')+'. העמודה השמאלית היא 1.',line:message+' / '+other,keys:digits.slice(1,n+1),answer:(b?diffs.reverse():diffs).map(i=>i+1).join(''),hint:'השוו כל זוג סמלים באותו מיקום.'}
  }
  if(k===13||k===14){
    const items=permutations([...keys])[draw([6,24,120][d])]
    const sequence=k===13?items:range(n).map(i=>String(items.indexOf(keys[i])+1))
    return {question:k===13?'זכרו את הסדר.':'זכרו את המקומות משמאל, החל ב־1. הזינו את מיקום הסמלים בסדר '+keys+'.',line:items.join(' '),memory:true,keys:k===13?keys:digits.slice(1,n+1),answer:(b?sequence.slice().reverse():sequence).join(''),reverse:b,hint:'חלקו את השורה לזוגות וזכרו את הקצוות.'}
  }
}

function device(k,d,b,draw){
  const n=3+d
  if(k===22){
    const paths=permutations(range(n)).slice(0,12)
    const costs=paths.map((p,i)=>p.map((x,j)=>1+mod((i+1)*(j+1)+x+Number(b),8)))
    const score=p=>sum(p)+(b?Math.max(...p):0)
    const chosen=draw(n)
    const targets=costs.slice(0,n)
    targets[chosen]=targets[chosen].map(v=>Math.ceil(v/2))
    const min=Math.min(...targets.map(score))
    const best=targets.findIndex(p=>score(p)===min)
    const keys='ABCDE'.slice(0,n)
    return {question:'איזו דרך עולה הכי מעט? חברו את עלויות המקטעים.'+(b?' המקטע היקר בכל דרך משולם פעמיים.':'')+' בשוויון בחרו באות הראשונה.',line:targets.map((p,i)=>keys[i]+' '+p.join('+')).join('  /  '),keys,answer:keys[best],hint:'השוו עלות כוללת של כל מסלול לפני בחירה.'}
  }
  if(k===23||k===24){
    const order=permutations([...'ABCDE'.slice(0,n)])[draw([6,24,120][d])]
    const keys=order.slice().sort().join('')
    const lines=order.map((x,i)=>x+' '+(i?'דורש '+order[i-1]:'פועל ראשון')).sort()
    return {question:(k===23?'השיבו מים למשאבות.':'שחזרו את שרשרת הממסרים.')+' מצאו את סדר ההפעלה.'+(b?' הזינו סדר כיבוי הפוך.':'')+(k===24?' החליפו לבסוף את שתי האותיות הראשונות.':''),line:lines.join(' · '),rtl:true,keys,answer:(()=>{const a=b?order.reverse():order;if(k===24)[a[0],a[1]]=[a[1],a[0]];return a.join('')})(),hint:'זהו את הרכיב ללא תנאי מוקדם ועקבו אחר התלויות.'}
  }
  const start=draw(4)
  if(k===15){
    const mirrors=range(n).map(i=>i===0?Number(b):draw(2))
    const beam=mirrors.reduce((v,m)=>mod((m?3:1)-v,4),start)
    return {mirrors:mirrors.map(m=>m?'\\':'/'),incoming:turn[start],question:'עקבו אחרי קרן האור דרך המראות משמאל לימין. מה כיוונה הסופי? במראה / קרן שעולה פונה ימינה, ובמראה \\ היא פונה שמאלה.',line:turn[start]+'   '+mirrors.map(m=>m?'\\':'/').join('   '),keys:turn,answer:turn[beam],hint:'כל מראה מחליפה כיוון אנכי באופקי או להפך. ציירו את הכניסה והיציאה.'}
  }
  const steps=range(n).map((_,i)=>i===0?(b?2:-1):draw(3)-1)
  if(k===16){
    const links=steps.map(v=>v?'⚙':'═')
    return {question:'גלגלים נוגעים (⚙) הופכים את כיוון הסיבוב. רצועה (═) משמרת אותו. מה כיוון הגלגל האחרון?',line:(b?'↻':'↺')+'   '+links.join('   '),keys:'↻↺',answer:'↻↺'[mod(Number(!b)+links.filter(x=>x==='⚙').length,2)],hint:'ספרו רק מגעים שמשנים כיוון.'}
  }
  const facing=steps.map((_,i)=>turn[mod(start+sum(steps.slice(0,i+1)),4)])
  return {dial:turn[start],question:(k===11?'נווטו במסדרון והזינו את כיוון המבט אחרי כל פנייה.':'סובבו את פסל החץ והזינו את הכיוון הסופי.')+' המספרים הם רבעי סיבוב, חיובי ימינה ושלילי שמאלה.',line:turn[start]+'   '+steps.join(' , '),keys:turn,answer:k===11?facing.join(''):facing.at(-1),hint:'התחילו בחץ השמאלי ושמרו על הכיוון החדש בכל שלב.'}
}

export function makePuzzle(index,seed=0){
  if(!Number.isInteger(index)||index<0||index>=150)throw RangeError('puzzle index')
  const d=Math.floor(index/50),k=Math.floor(index%50/2),b=Boolean(index%2)
  let state=(seed+index*397)>>>0
  const draw=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)}
  let p=ledger(k,d,b)
  if(k===21)p=evidencePuzzle(d,b,draw)
  if(k===6)p=vaultPuzzle(d,b)
  if(k===18)p=scalePuzzle(d,b)
  if([4,20].includes(k))p=orderLock(k,d,b,draw)
  if(k===5)p=witness(d,b)
  if(k===17)p=circuit(d,b,draw)
  p??=signal(k,d,b,draw)??device(k,d,b,draw)
  if(!p.answer||![...p.answer].every(c=>p.keys.includes(c)))throw Error('invalid lock')
  if(p.reverse)p.question+=' הזינו בסדר הפוך.'
  const hints=['בדקו מה נדרש בסוף לפני שתתחילו. אורך התשובה במספר תווים הוא '+p.answer.length+'.',p.hint,p.keys.length===2&&p.answer.length===1?'סובבו בדמיון בכל מגע, ללא שינוי ברצועה.':p.answer.length>1?'התשובה מתחילה ב־'+p.answer[0]:'אפשר לשלול את '+[...p.keys].find(x=>x!==p.answer)]
  return {...p,index,seed,d,topic:topics[k],hints,options:[p.answer],draft:'',revealed:0}
}
