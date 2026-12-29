const motifs={
  'old-manor':'⚜','slate-foundry':'♜','ember-vault':'☽',pyramid:'☥',ice:'❄',fire:'♨',
  lab:'⌬',haunted:'☾',jungle:'♣',prison:'⊞',tower:'✧',castle:'♛'
}
export function materialFor(theme={}){
  const id=theme.id??'old-manor'
  return {door:theme.door,masonry:theme.masonry,id,glyph:motifs[id]??'◇',accent:theme.accent??'#eeb674',wall:theme.wall??'#402841',
    floor:theme.floor??'#58392c',grain:theme.grain??'timber',prop:theme.prop,lights:theme.lights??true}
}
export function inlay(c,m,n){
  c.fillStyle=m.floor+'79'
  c.fillRect(1,1,62,62)
  c.strokeStyle='#0a08197a'
  if(m.grain==='timber'){
    for(let j=1;j<5;j++){
      c.strokeRect(1,j*12,62,1)
      c.fillStyle='#ffdeaa27'
      c.fillRect((j*n)%30,12*j+3,28,1)
    }
  }else{
    c.strokeStyle=m.accent+'66'
    c.strokeRect(4,4,56,56)
    if(['lab','prison','fire'].includes(m.id)){
      for(let y=10;y<60;y+=m.id==='lab'?20:10)c.strokeRect(6,y,52,2)
    }else if(['ice','tower','ember-vault'].includes(m.id)){
      c.beginPath()
      c.arc(32,32,24,0,Math.PI*2)
      c.stroke()
    }else if(['pyramid','jungle','castle'].includes(m.id)){
      c.strokeRect(9,9,46,46)
      for(const x of [7,49])for(const y of [7,49])c.strokeRect(x,y,8,8)
    }
    if(n%4===0){
      c.fillStyle=m.accent+'aa'
      c.font='30px serif'
      c.textAlign='center'
      c.fillText(m.glyph,32,42)
    }
    if(['ice','fire','lab'].includes(m.grain)){
      c.beginPath()
      c.moveTo(0,32)
      c.lineTo(18,n%32)
      c.lineTo(46,16+n%26)
      c.lineTo(64,32)
      c.stroke()
    }
  }
}
export function windowPane(c,m,i){
  c.fillStyle=m.wall+'8a'
  c.fillRect(0,-91,64,82)
  c.strokeStyle=m.accent+'ab'
  c.lineWidth=1.5
  c.strokeRect(3,-90,58,80)
  if(i%3===0)return
  if(m.masonry && m.masonry!=='stone'){
    c.fillStyle=({ice:'#78eeff55',fire:'#fc501150',timber:'#ad6f3855',lab:'#aaccca66'})[m.masonry]
    for(let x=1;x<64;x+=9)c.fillRect(x,-90,8,78)
  }
  const gate=new Path2D((m.door?m.door==='square':['prison','lab'].includes(m.id))?'M12 -17V-80H52V-17Z':'M12 -17V-53Q12 -72 32 -87Q52 -72 52 -53V-17Z')
  const glass=c.createLinearGradient(0,-84,0,-17)
  glass.addColorStop(0,m.accent)
  glass.addColorStop(.42,m.accent+'66')
  glass.addColorStop(1,'#080817')
  c.fillStyle=glass
  c.fill(gate)
  c.stroke(gate)
  c.save()
  c.clip(gate)
  c.fillStyle='#080815be'
  for(let j=17;j<52;j+=m.id==='prison'?6:14)c.fillRect(j,-85,2,70)
  c.fillRect(12,-59,40,3)
  c.fillStyle='#130f23'
  c.beginPath()
  c.arc(32,-43,14,0,Math.PI*2)
  c.fill()
  c.stroke()
  c.fillStyle=m.accent
  c.font='19px serif'
  c.textAlign='center'
  c.fillText(m.glyph,32,-37)
  c.restore()
}
