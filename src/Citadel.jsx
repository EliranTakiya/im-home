import {memo,useId} from 'react'

function Citadel({house}){
  const key=useId().replace(/:/g,'')
  const n=house?.order??0
  const color=house?.theme.accent??'#99d8ff'
  const url=name=>'url(#'+key+name+')'
  const pyramid=n===4, city=n===7||n===10
  // Heights measured from the same ridge, with gaps for bridges and courtyards.
  const skyline=[
    [140,190,215,278,215,190,140],[0,122,144,178,144,122,0],
    [195,105,235,128,126,251,112],[98,193,96,238,96,193,98],[],
    [97,183,145,243,145,183,97],[166,112,225,176,225,112,166],
    [84,145,113,236,113,145,84],[0,204,118,186,262,90,0],
    [75,126,165,219,165,126,75],[190,130,130,130,130,130,190],
    [0,0,113,271,113,0,0],[165,134,247,210,247,134,165]
  ][n]
  const towers=skyline.map((_,i)=>i-3).filter(i=>skyline[i+3])
  const flat=[2,6,9,10].includes(n)
  const crown=n===9?'M-44 0V-18H-30V-34H30V-18H44V0Z':
    n===7?'M-38 0A38 38 0 0 1 38 0Z':
    'M-39 0V-23H-25V-10H-9V-23H9V-10H25V-23H39V0Z'
  return <svg className="citadel" aria-hidden="true" viewBox="0 0 960 560" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id={key+'sky'} cx=".47" cy=".42" r=".66">
        <stop stopColor={color}/><stop offset=".38" stopColor={n?color:'#7965b0'} stopOpacity=".62"/><stop offset="1" stopColor="#040918"/>
      </radialGradient>
      <linearGradient id={key+'wall'}><stop stopColor="#030716"/><stop offset=".65" stopColor="#182342"/><stop offset="1" stopColor={color} stopOpacity=".54"/></linearGradient>
      <linearGradient id={key+'light'} x2="0" y2="1"><stop stopColor="#fff6c5"/><stop offset="1" stopColor="#f59146"/></linearGradient>
      <radialGradient id={key+'mist'}><stop stopColor={color} stopOpacity=".48"/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient>
      <pattern id={key+'stars'} width="141" height="85" patternUnits="userSpaceOnUse"><path stroke="#fff" d="M11 32h1M76 12h2M103 69h1M54 40h1M19 72h1"/></pattern>
      <pattern id={key+'windows'} width="18" height="40" patternUnits="userSpaceOnUse"><path d="M4 26V13Q8 2 12 13V26Z" fill={url('light')}/><path stroke="#27182f" d="M8 7v19m-4-9h8"/></pattern>
      <path id={key+'fir'} d="M0 0L-15 52L-7 48L-26 89L-15 83L-37 131L-4 120V160H4V120L35 131L16 83L24 90L9 46L15 51Z"/>
    </defs>
    <rect width="960" height="560" fill="#080e24"/><rect width="960" height="560" fill={url('sky')}/>
    <rect width="960" height="320" fill={url('stars')} opacity=".7"/>
    <circle cx="380" cy="166" r="100" fill={url('mist')}/><circle cx="380" cy="166" r="71" fill="#fffbe5" opacity=".89"/>
    {[0,1,2].map(i=><path key={i} transform={'translate(0 '+i*58+')'} fill={['#222449','#141a36','#090e21'][i]} opacity=".73" d="M0 162L89 234L138 176L207 252L276 203L434 315L573 271L720 189L792 224L893 120L960 184V560H0Z"/>)}
    <ellipse className="fog" cx="420" cy="300" rx="490" ry="74" fill={url('mist')}/>
    <g transform="translate(462 417)">
      {pyramid?<><path fill={url('wall')} d="M-255 0L0 -278L255 0Z"/><path fill="#171322" d="M0 -278L65 0H255Z"/><path fill={color} d="M-45 -230L0 -278L44 -230Z"/></>:towers.map(i=>{
        const h=skyline[i+3]
        const roof=flat||city?12:n===1?39:i===0?112:55+n*2
        return <g key={i} transform={'translate('+i*58+' '+-h+')'}>
          <rect x="-32" width="66" height={h} fill={url('wall')}/>
          <path d={flat||city?crown:'M-41 2L-22 '+(-roof*.37)+'L0 '+-roof+'L22 '+(-roof*.37)+'L40 2Z'} fill="#090e21" stroke={color} strokeWidth=".7"/>
          {![1,2,7,9,10].includes(n)&&<path d={'M0 '+-roof+'V'+(-roof-25)+'l26 5-26 6'} fill="#391f46" stroke={color} strokeWidth=".8"/>}
          <path stroke="#060817" strokeWidth="6" d="M-37 5h75M-35 51h71M-35 130h71"/>
          <rect x="-18" y="9" width="36" height={h-24} fill={url('windows')} opacity={i%2?.56:.95}/>
        </g>})}
      {n===2&&<g fill="#13182a" stroke={color}><path d="M-151 0L-150 -304H-121L-114 0ZM100 0L110 -263H132L140 0Z"/><path d="M-163 -303H-109M100 -265H141" strokeWidth="8"/></g>}
      {n===3&&<circle cy="-202" r="68" stroke={color} strokeWidth="6" fill={url('mist')}/>}
      {n===11&&<ellipse cy="-293" rx="105" ry="28" fill="none" stroke={color} strokeWidth="5"/>}
      <path fill={url('wall')} d="M-132 2V-95L0 -181L132 -95V2Z"/>
      <path fill="none" stroke="#080a17" strokeWidth="12" d="M-149 -90L0 -184L150 -90"/>
      <circle cy="-118" r="20" fill={url('light')} stroke="#0b1023" strokeWidth="6"/>
      <path d="M-16 -118H16M0 -135V-102" stroke="#161023" strokeWidth="4"/>
      <path fill={url('light')} stroke="#050a15" strokeWidth="7" d="M-24 0V-50Q0 -107 24 -50V0Z"/>
      <rect x="-108" y="-78" width="65" height="68" fill={url('windows')}/><rect x="42" y="-78" width="65" height="68" fill={url('windows')}/>
    </g>
    {n===5&&[212,290,640,720].map((x,i)=><path key={x} transform={'translate('+x+' 445) scale('+(1+i%2*.6)+')'} fill="#95f3ff88" stroke="#acebff" d="M-38 0L-22 -90L0 -151L22 -90L38 0L0 -60Z"/>)}
    {n===6&&<path stroke="#ffaf46" strokeWidth="5" fill="#be382a" d="M0 404L64 356L180 380L240 412L0 490ZM688 420L810 346L960 391V485Z"/>}
    {n===7&&<path stroke={color} strokeWidth="4" fill="none" d="M0 202H180L245 267H299V425M960 231H732L668 296V413M292 321H648"/>}
    {n===8&&<path fill="#080416" d="M194 129q25 -6 37 16q12 -22 35 -16q-21 6 -35 30q-24 -27 -37 -30M280 104q15 -4 24 10q12 -13 28 -10l-28 22Z"/>}
    {n===9&&[215,334,500,691].map(x=><path key={x} transform={'translate('+x+' 14)'} fill="none" stroke="#183838" strokeWidth="13" d="M0 -21Q30 221 155 -34M43 97Q75 220 8 240"/>)}
    {n===10&&<path stroke="#040913" strokeWidth="18" d="M230 0V460M320 0V490M620 0V490M710 0V460"/>}
    {n===11&&<g stroke="#ebbbff" fill="none" strokeWidth="3"><ellipse cx="460" cy="250" rx="265" ry="70" transform="rotate(-18 460 250)"/><ellipse cx="460" cy="250" rx="265" ry="70" transform="rotate(18 460 250)"/></g>}
    {n===12&&<path d="M228 0H281V310L254 269L228 310ZM654 0H707V310L680 269L654 310Z" fill="#771d43" stroke="#f6be65" strokeWidth="5"/>}
    <path fill="#070b1b" d="M0 390L185 460L345 414L580 410L738 448L960 369V560H0Z"/>
    <path fill={url('wall')} d="M444 411H480L568 560H251Z"/>
    {Array.from({length:14},(_,i)=><path key={i} stroke="#aabff3" opacity=".25" d={'M'+(443-i*i)+' '+(412+i*i*.83)+'h'+(38+i*i*1.5)}/>)}
    <ellipse cx="460" cy="433" rx="420" ry="44" fill={url('mist')}/>
    {Array.from({length:24},(_,i)=><use key={i} href={'#'+key+'fir'} fill="#040814" transform={'translate('+(i<12?i*25:960-(i-12)*25)+' 545) scale('+(1+(12-i%12)*.16+Math.sin(i)*.6)+') translate(0 -139)'}/>)}
  </svg>
}
export default memo(Citadel)
