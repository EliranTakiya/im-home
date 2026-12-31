import {useEffect,useRef} from 'react'
import {adventureConfig} from './adventureConfig.js'
import {rarities,collected} from './treasures.js'
import './Discovery.css'

export default function Discovery({entries,visit,close}){
  const ref=useRef(null)
  const finds=collected(visit,entries)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog className="reward-reveal" dir="rtl" ref={ref} onCancel={close} aria-label="תגליות המסע">
    <h2>✦ תגליות המסע ✦</h2>
    {entries.map(e=>{
      const site=visit.adventure.sites.find(s=>s.id===e.site)
      const item=adventureConfig.items[site?.selected?.item]
      return <section key={e.id}><strong>{item?.icon??'◈'} {e.text}</strong>
        {item&&<p>{item.rarity==='common'?'נפוץ':'לא נפוץ'} · {item.description} לביקור זה בלבד.</p>}
        {e.type==='relic'&&<p>שריד נדיר לאוסף האישי בלבד. אין לו יכולת פעילה.</p>}
      </section>
    })}
    {finds.map(t=><section key={t.id}><strong>{t.icon} {t.name} · {rarities[t.rank]}</strong>
      <p>{t.lore} {t.description} {t.effect?'יש לצייד לפני הביקור · עד הפעלה אחת בביקור':'פריט אוסף'}</p></section>)}
    <button autoFocus onClick={close}>המשך במסע</button>
  </dialog>
}
