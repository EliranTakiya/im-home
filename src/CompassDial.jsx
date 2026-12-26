import {memo, useId} from 'react'

// Original engravings. Geometry is shared by the two dials, rotated only for the bezel.
const runes=[
  'M-4 5L0-5 4 5M-3 1H3','M-4-5L4 5M4-5L-4 5M0-5V5',
  'M-4 5V-5L4 0Z','M-4-3L0 2 4-3M0-5V5',
  'M0-5L4 0 0 5-4 0Z','M-4-4V1L0 5 4 1V-4M0-5V3',
]
const ring=Array.from({length:24},(_,i)=>i)

function CompassDial({iso}) {
  const id=useId()
  const gold='url(#'+id+'-gold)'
  const stone='url(#'+id+'-stone)'
  return <svg className="arc-dial" aria-hidden="true" viewBox="-120 -120 240 240">
    <defs>
      <linearGradient id={id+'-gold'} x2=".45" y2="1">
        {['#fff3c4','#ae7036','#ffe3a1','#75411e','#b48140','#462414','#f2be69'].map((tone,i)=>
          <stop key={tone} offset={i/6} stopColor={tone}/>)}
      </linearGradient>
      <radialGradient id={id+'-stone'}>
        <stop stopColor="#060810"/><stop offset=".55" stopColor="#24323b"/>
        <stop offset=".88" stopColor="#141823"/><stop offset="1" stopColor="#070912"/>
      </radialGradient>
    </defs>
    <circle r="118" fill="#140f14" stroke="#502d16" strokeWidth="3"/>
    <circle r="115" fill={gold} stroke="#ffdf9d" strokeWidth="1.6"/>
    <circle r="110" fill="#2b1c19" stroke="#170d08" strokeWidth="3"/>
    <circle r="108" fill="none" stroke={gold} strokeWidth="2"/>
    <circle r="106" fill="none" stroke="#946439" strokeDasharray="1 3" strokeWidth="2"/>
    {ring.map(i=><path key={i} d={runes[i%6]} transform={'rotate('+i*15+') translate(0 -101)'}
      stroke={i%3?'#d0a165':'#fff0c4'} strokeWidth="1.8" fill="none"/>)}
    <circle r="94" fill={stone} stroke={gold} strokeWidth="4"/>
    <g transform={iso?undefined:'rotate(45)'}>
      {[0,90,180,270].map(a=><g key={a} transform={'rotate('+a+')'}>
        <path d="M5-90A90 90 0 0 1 90-5L39-4A39 39 0 0 0 4-39Z" fill={stone} stroke="#9b673b" strokeWidth="1.5"/>
        <path d="M14-84A85 85 0 0 1 84-14L43-9A44 44 0 0 0 9-43Z" fill="currentColor" opacity=".09"/>
        <path d="M0-115L10-94 4-78 0-33-4-78-10-94Z" fill={gold} stroke="#160d10" strokeWidth="2"/>
        <path d="M0-108L5-94 0-82-5-94Z" fill="currentColor" stroke="#3d2013" strokeWidth="2"/>
        <path d="M0-107L0-84-4-94Z" fill="white" opacity=".52"/>
        <path d="M10-87Q29-86 42-75M75-42Q86-29 87-10" fill="none" stroke="#e5b771" strokeWidth="2"/>
        <path d="M0-74V-40" stroke="currentColor" strokeWidth="1.4"/>
      </g>)}
    </g>
    <circle r="38" fill="#0c0e17" stroke={gold} strokeWidth="5"/>
    <g className="arc-orbit" fill="none" stroke="currentColor">
      <circle r="90" strokeDasharray="7 11 1 122.37" strokeWidth="2.5"/>
      <circle r="32" strokeDasharray="11 4 2 8.13" strokeWidth="2"/>
    </g>
    <g className="arc-crystal">
      <path d="M0-30L20-11 18 11 0 30-18 11-20-11Z" fill="currentColor" stroke="#fff7cb" strokeWidth="1.6"/>
      <path d="M0-30L-8-7-20-11ZM-8-7L0-30 8-7Z" fill="white" opacity=".72"/>
      <path d="M0-30L20-11 8-7ZM-8-7L0 30-18 11ZM8-7L18 11 0 30Z" fill="#080c22" opacity=".52"/>
      <path d="M-8-7L8-7 0 12Z" fill="white" opacity=".55"/>
      <path d="M-9-11L-6-17-3-11 3-8-3-6-6 2-8-6-16-8Z" fill="white"/>
    </g>
  </svg>
}

export default memo(CompassDial)
