// A mirror chain can be explored one reflection at a time without submitting.
export function mirrorSteps(incoming,mirrors){
  const directions='↑→↓←'
  const result=[incoming]
  for(const mirror of mirrors){
    const table=mirror==='/'?'→↑←↓':'←↓→↑'
    result.push(table[directions.indexOf(result.at(-1))])
  }
  return result
}

export function evidencePuzzle(d,b,draw){
  const names=['הגנן','הרופא','השען','הנפח','הסוחר'].slice(0,d+3)
  const roles=['אודם','ספיר','שוהם','ענבר','ירקן'].slice(0,names.length)
  const n=names.length
  const keys='ABCDE'.slice(0,n)
  const order=[]
  const left=Array.from(keys)
  while(left.length)order.push(left.splice(draw(left.length),1)[0])
  const owner=x=>names[keys.indexOf(x)]
  const lines=[]
  for(let i=0;i<n-1;i++){
    const pair=[order[i],order[i+1]]
    if((i%2===0)!==b)pair.reverse()
    lines.push(roles[i]+' נמצאה אצל '+owner(pair[0])+' או אצל '+owner(pair[1]))
  }
  lines.push(roles.at(-1)+' אינה אצל '+owner(order.at(-2)))
  // Exclude the first candidate for the last gem through a second independent clue.
  const permitted=new Set([order.at(-1),order.at(-2)])
  lines.push(roles.at(-1)+' הועברה לידי '+[...permitted].sort().map(owner).join(' או '))
  return {keys,answer:order.join(''),evidence:lines,
    question:'לכל חשוד אבן שונה. רשמו את אותיות המחזיקים לפי סדר האבנים הבא · '+roles.join(' · '),
    line:names.map((name,i)=>keys[i]+' = '+name).join(' · '),rtl:true,
    hint:'הצליבו את שתי העדויות על האבן האחרונה ואז חזרו לאחור.'}
}

// Handwritten logical clues. Exhaustively check every candidate, including zero prefixes.
export function vaultPuzzle(d,b){
  const n=d+3
  const digits='012345'.slice(0,n+1)
  const clues=[
    ['הספרה הראשונה זוגית וחיובית.',a=>a[0]>0&&a[0]%2===0],
    ['הספרה השנייה קטנה מהראשונה.',a=>a[1]<a[0]],
    ['הספרה השלישית היא סכום שתי הראשונות.',a=>a[2]===a[0]+a[1]],
  ]
  if(b){
    clues[0]=['הספרה הראשונה היא הגדולה מבין הספרות הזמינות.',a=>a[0]===n]
    clues[1]=['הספרה השנייה היא ההפרש בין הגדולה ביותר הזמינה לבין 1.',a=>a[1]===n-1]
    clues[2]=['השלישית משלימה את השנייה לסכום השווה לראשונה.',a=>a[2]+a[1]===a[0]]
  }
  if(d===2&&!b)clues.push(['הספרה הראשונה אינה מתחלקת ב־4.',a=>a[0]%4!==0])
  if(d)clues.push(['הרביעית קטנה מכל הספרות הקודמות.',a=>a[3]<Math.min(...a.slice(0,3))])
  if(d===2)clues.push(['החמישית היא הגדולה מבין הספרות שנותרו.',a=>a[4]===Math.max(...[0,1,2,3,4,5].filter(x=>!a.slice(0,4).includes(x)))])
  const valid=[]
  function visit(a){
    if(a.length===n){
      if(clues.every(([,check])=>check(a)))valid.push(a.join(''))
      return
    }
    for(const ch of digits)if(!a.includes(+ch))visit([...a,+ch])
  }
  visit([])
  if(valid.length!==1)throw Error('ambiguous vault')
  return {keys:digits,answer:valid[0],question:'כספת בעלת '+n+' גלגלים. כל ספרה מותרת פעם אחת לכל היותר. קראו משמאל לימין.',line:clues.map(c=>c[0]).join(' '),rtl:true,hint:'התחילו בספרות הראשונות. אל תשכחו להשאיר ספרה אחת מחוץ לקוד.'}
}

export function scalePuzzle(d,b){
  const labels='ABCDE'.slice(0,d+3)
  const weights=[...labels].map((_,i)=>2**i)
  const left=b?weights[0]+weights[1]:weights.at(-1)
  const goal=b?weights.at(-1)+1:weights.at(-1)-1
  const more=b?goal-left:left-goal
  const clues=[...labels].slice(1).map((c,i)=>c+' = 2 × '+labels[i])
  const valid=[]
  for(let bits=1;bits<2**labels.length;bits++){
    const pans=weights.map((_,i)=>bits>>i&1)
    const total=weights.reduce((v,w,i)=>v+w*pans[i],0)
    if(total+(b?0:more)===left+(b?more:0))valid.push(pans.join(''))
  }
  if(valid.length!==1)throw Error('scale')
  return {question:'אבן A שוקלת גרם. בחרו משקולות לאיזון '+(b?'האבנים A ו־B ועוד '+more+' גרם שמונחים יחד בכף הנגדית.':'אבן '+labels.at(-1)+' כשבכף שלכם כבר יש '+more+' גרם.')+' יש עותק אחד מכל משקולת. הקלידו 1 לבחירה ו־0 לדילוג לפי הסדר '+labels+'.',line:clues.join('  /  '),keys:'01',answer:valid[0],hint:'חשבו את ההפרש הדרוש ובחרו תחילה במשקולת הגדולה שאינה חורגת ממנו.'}
}
