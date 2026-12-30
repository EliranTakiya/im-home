import {balance} from './advancedScore.js'
import {mirrorSteps} from './puzzleDevices.js'
import {useState,useEffect} from 'react'
import './PuzzlePanel.css'

function Retry({until,children}){
  const [time,setTime]=useState(Date.now)
  useEffect(()=>{
    if(!until)return
    const timer=setInterval(()=>setTime(Date.now()),300)
    return ()=>clearInterval(timer)
  },[until])
  return time<until?<p role="status">ניסיון נוסף בעוד {Math.ceil((until-time)/1000)} שניות</p>:children
}

export default function PuzzlePanel({site,send,remaining,scored}){
  const p=site.puzzle
  const input=p.draft
  const full=input.length===p.answer.length
  const mask=p.switches?.reduce((bits,row,i)=>input[i]==='1'?bits.map((v,j)=>v^Number(row[j])):bits,[...p.line].map(Number))
  return <div className="mind-lock">
    <strong>{p.topic} · {['קל','רגיל','קשה'][p.d]} · נותרו {remaining} ניסיונות בביקור</strong>
    {scored&&<small>רמז עולה {balance.hint} נקודות · כל ניסיון נוסף עולה {balance.retry} נקודות</small>}
    {site.penalty>0&&<p>טעות או תום הזמן עולים עד {site.penalty} חיים. תמיד תישאר לפחות נקודת חיים אחת.</p>}
    {site.status==='ready'?<Retry until={site.retryAt}><button onClick={()=>send('start')}>התחלת האתגר</button></Retry>:<>
      <p>{p.question}</p>
      {(!p.memory||!p.covered)&&<div dir={p.rtl?'rtl':'ltr'} className="mind-line">{p.line.split(' / ').map((row,i)=><div key={i}>{row}</div>)}</div>}
      {p.evidence&&<div>{p.evidence.map((fact,i)=><button key={i} aria-pressed={p.notes?.includes(i)??false} onClick={()=>send('mark',i)}>{fact}</button>)}</div>}
      {p.dial&&<div dir="ltr"><button onClick={()=>send('spin',-1)}>↶</button> {p.dial} <button onClick={()=>send('spin',1)}>↷</button></div>}
      {p.mirrors&&<div>לוח ניסוי · סובבו מראות ובדקו את הכיוון לפני המראה האחרונה. השיבו לפי השורה המקורית.
        <div dir="ltr">{(p.experiment??p.mirrors).map((m,i)=><button key={i} onClick={()=>send('reflect',i)}>{m}</button>)}</div>
        <output dir="ltr">{mirrorSteps(p.incoming,p.experiment??p.mirrors).slice(0,-1).join(' ')} ?</output>
      </div>}
      {p.memory&&!p.covered?<button onClick={()=>send('cover')}>הסתרה ומענה</button>:<>
        {mask?<div dir="ltr"><output>{mask.map(x=>x?'●':'○').join(' ')}</output>
          {p.switches.map((row,i)=><button key={i} aria-pressed={input[i]==='1'} onClick={()=>send('toggle',i)}>{row}</button>)}</div>:<>
          <output dir="ltr" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();send('keypad',e.dataTransfer.getData('text/plain'))}}>{input.padEnd(p.answer.length,'_').split('').join(' ')}</output>
          <div dir="ltr">{[...p.keys].map(key=><button key={key} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',key)} disabled={full} onClick={()=>send('keypad',key)}>{key}</button>)}
          <button disabled={!input} aria-label="מחיקת תו" onClick={()=>send('erase')}>⌫</button></div>
        </>}
        <button disabled={!full} onClick={()=>send('answer',input)}>בדיקת התשובה</button>
      </>}
      {p.revealed<site.maxHints&&<button onClick={()=>send('hint')}>רמז {p.revealed+1}</button>}
      {p.hints.slice(0,p.revealed).map(h=><p key={h}>{h}</p>)}
    </>}
  </div>
}
