import {recipes,craft} from './crafting.js'
import {paths,level,train} from './skills.js'
import {useRef,useState} from 'react'
import {choose,loadProfile,saveProfile,rarities,treasures} from './treasures.js'
import './Treasury.css'

export default function Treasury(){
 const dialog=useRef(null)
 const [profile,set]=useState(null)
 const [error,warn]=useState('')
 const [query,search]=useState('')
 const [filter,show]=useState('')
 const [sort,order]=useState('rank')
 const [item,inspect]=useState(null)
 const preview=useRef(null)
 function open(){
   try{set(loadProfile());warn('')}catch{set(null);warn('לא ניתן לקרוא את האוסף. לא בוצע שינוי.')}
   dialog.current.showModal()
 }
 function forge(key){
   try{
     const p=loadProfile(),next=craft(p,key)
     if(p===next)return warn('חומר או פריט נדרש חסר')
     saveProfile(next)
     set(next)
     warn('')
   }catch{warn('לא ניתן לשמור יצירה')}
 }
 function skill(i,select){
   try{
     const p=loadProfile()
     const next=select&&p.ranks?.[i]?{...p,path:i}:train(p,i)
     if(next===p)return warn('אין נקודת מיומנות פנויה')
     saveProfile(next)
     set(next)
     warn('')
   }catch{warn('לא ניתן לשמור התמחות')}
 }
 function update(slot){
   try{
     const p=loadProfile()
     const next=choose(p,item.id,slot)
     if(next===p)return warn('בדקו מקום פנוי. אפשר לקחת פריט התאוששות אחד בלבד.')
     saveProfile(next)
     set(next)
     warn('')
   }catch{warn('שמירת האוסף נכשלה')}
 }
 const owned=profile?.owned??{}
 const list=treasures.filter(t=>(!filter||t.kind===filter||rarities[t.rank]===filter)&&(!query||owned[t.id]&&(t.name+' '+t.en).toLowerCase().includes(query.toLowerCase())))
 list.sort((a,b)=>sort==='rank'?b.rank-a.rank:Number(!!owned[b.id])-Number(!!owned[a.id]))
 return <><button type="button" className="treasury-open" onClick={open}>♛ האוצרות שלי</button>
 <dialog dir="rtl" ref={dialog} className="treasury">
   <header><button onClick={()=>dialog.current.close()}>סגירה</button> האוצרות שלי · {Object.keys(owned).length}/{treasures.length}</header>
   {profile&&<>
     <details><summary>הישגי מסע · {Object.keys(profile.titles??{}).length}/11</summary>{Object.keys(profile.titles??{}).join(' · ')}</details>
     <details><summary>סדנת יצירה · {profile.material??0} יחידות עפרה</summary>
       <p>כל אוצר חדש מעניק יחידה אחת. מתכון מתגלה עם גילוי הפריט הנדרש.</p>
       {Object.entries(recipes).map(([key,r])=><article key={key}>{profile.owned[r.requires]?r.name:'מתכון נסתר'}
         <button disabled={!profile.owned[r.requires]||!!profile.crafted?.[key]||!(profile.material>=r.cost)} onClick={()=>forge(key)}>{profile.crafted?.[key]?'נוצר':r.cost+' עפרה'}</button>
       </article>)}
     </details>
     <details><summary>התמחויות · רמה {level(profile)} · {profile.xp??0} נקודות ניסיון</summary>
       <p>נקודת לימוד בכל 50 נקודות ניסיון. רק התמחות אחת פעילה בביקור הבא. בחירה אחרת מחליפה את יתרונותיה.</p>
       {paths.map(([name,first,second],i)=>{
         const rank=profile.ranks?.[i]??0
         return <article key={name}>{name} · דרגה {rank} {profile.path===i?'✓':''}
           <p>1 · {first} ← 2 · {second}</p>
           {rank<2&&<button onClick={()=>skill(i,false)}>לימוד והפעלה</button>}
           {rank>0&&profile.path!==i&&<button onClick={()=>skill(i,true)}>בחירה</button>}
         </article>
       })}
     </details>
     <p>לביקור באחוזה הישנה · {profile.equipped.map(id=>treasures.find(t=>t.id===id)?.name).join(' · ')||'אין שרידים מצוידים'} ({profile.equipped.length}/2)</p>
     <p>תצוגה בבית · {profile.display.map(id=>treasures.find(t=>t.id===id)?.icon).join(' · ')} ({profile.display.length}/3)</p>
     <input placeholder="חיפוש באוסף" aria-label="חיפוש באוסף" value={query} onChange={e=>search(e.target.value)}/>
     <select aria-label="סינון" value={filter} onChange={e=>show(e.target.value)}><option value="">כל האוצרות</option>{[...new Set([...rarities,...treasures.map(t=>t.kind)])].map(t=><option key={t}>{t}</option>)}</select>
     <select aria-label="מיון" value={sort} onChange={e=>order(e.target.value)}><option value="rank">נדירות</option><option value="owned">נאספו תחילה</option></select>
     {item&&owned[item.id]&&<article ref={preview}>
       <strong>{item.icon}</strong> {item.name} · {item.en} · {rarities[item.rank]} · {item.kind}
       <p>{item.lore} {item.description} {item.uses?'· יש לצייד מראש, עד פעם בביקור':''}</p>
       <small>גילוי · {owned[item.id].source} · {new Date(owned[item.id].date).toLocaleDateString('he-IL')}</small>
       {item.effect&&!profile.used[item.id]&&<button onClick={()=>update('equipped')}>{profile.equipped.includes(item.id)?'להסיר':'לצייד'}</button>}
       <button onClick={()=>update('display')}>{profile.display.includes(item.id)?'הסרה מתצוגה':'הצגה בבית'}</button>
     </article>}
   </>}
   <p role="status">{error}</p>
   <section className="gems">{list.map(t=><button disabled={!owned[t.id]} key={t.id} onClick={()=>{inspect(t);requestAnimationFrame(()=>preview.current?.scrollIntoView({block:"center"}))}}>
     <b>{owned[t.id]?t.icon:'◆'}</b>{owned[t.id]?t.name:'טרם התגלה'} <small>{rarities[t.rank]}</small></button>)}</section>
 </dialog></>
}
