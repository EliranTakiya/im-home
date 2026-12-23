// Original Canvas artwork. All measurements use the same local rig units.
// Palettes run from the unlit edge through the key light to the cool rim.
export const expedition = {
  coat: ['#080f20','#15306a','#3967a4','#9abfed'],
  pants: ['#0c0d19','#272638','#494257','#887161'],
  boot: ['#170f15','#422525','#77442a','#ce9265'],
  hide: ['#2e1611','#703619','#b56a32','#ffc17a'],
  brass: ['#66361c','#ba7630','#ffd077','#fff1bc'],
  wrap: ['#381121','#92212c','#de4d30','#ff9f58'],
  hair: ['#130f16','#322128','#5a3321','#ab7041'],
  face: ['#713826','#bb663d','#f1aa70','#ffda90'],
  roll: ['#0e2129','#20515b','#45918d','#ace0bb'],
}

const paths = new Map()
function shape(c, d, fill, edge = '#130d18', width = 1.1) {
  if (!paths.has(d)) paths.set(d, new Path2D(d))
  const path = paths.get(d)
  c.fillStyle = fill
  c.fill(path)
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke(path)
  }
}

function shade(c, colors, x, width) {
  const g = c.createLinearGradient(x,0,x+width,0)
  g.addColorStop(0,colors[3])
  g.addColorStop(.09,colors[2])
  g.addColorStop(.45,colors[1])
  g.addColorStop(.88,colors[0])
  g.addColorStop(1,colors[2])
  return g
}

function oval(c,x,y,w,h,color) {
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}

function link(c,a,b,radius,colors) {
  c.save()
  c.translate(...a)
  const dx=b[0]-a[0], dy=b[1]-a[1]
  c.rotate(Math.atan2(-dx,dy))
  const length=Math.hypot(dx,dy)
  c.lineCap='round'
  c.beginPath()
  c.moveTo(0,0)
  c.lineTo(0,length)
  c.lineWidth=2*radius+1.8
  c.strokeStyle='#140f1a'
  c.stroke()
  c.lineWidth=2*radius
  c.strokeStyle=shade(c,colors,-radius,2*radius)
  c.stroke()
  c.restore()
}

function band(c,a,b,fraction,width,colors) {
  const dx=b[0]-a[0], dy=b[1]-a[1]
  c.save()
  c.translate(a[0]+fraction*dx,a[1]+fraction*dy)
  c.rotate(Math.atan2(-dx,dy))
  c.fillStyle=shade(c,colors,-width,2*width)
  c.fillRect(-width,-1.8,2*width,3.6)
  c.restore()
}

function backpack(c,p) {
  shape(c,'M-16 -17 Q-14 -24 11 -20 L18 -14 17 12 Q12 19 -13 16 L-18 12Z',shade(c,p.hide,-18,36))
  shape(c,'M-13 -12L11 -11 11 12 -13 13Z',shade(c,p.hide,-13,24))
  shape(c,'M-16 -16L12 -15 13 -5 Q1 4 -15 -4Z',shade(c,p.hide,-16,29),'#f3ad61')
  for(const x of [-11,6]){
    c.fillStyle='#48241b'
    c.fillRect(x,-18,3,32)
    c.fillStyle='#ffcc7e'
    c.fillRect(x-.5,-4,4,4)
    c.fillStyle='#602b1b'
    c.fillRect(x+.5,-3,2,2)
  }
  shape(c,'M-17 2L-9 3 -9 13 -17 12Z',shade(c,p.boot,-17,8))
  link(c,[-16,-20],[15,-20],5.8,p.roll)
  oval(c,-16,-20,5,5,'#9bc8b1')
  oval(c,-16,-20,3.6,3.6,'#163638')
  oval(c,-16,-20,2,2,'#57a29a')
  for(const x of [-9,8]){
    c.fillStyle='#5f321c'
    c.fillRect(x,-26,3,12)
    c.fillStyle='#d79652'
    c.fillRect(x,-26,1,11)
  }
}

function head(c,p,depth) {
  // Swept dark hair, weathered cheeks, beard and brow.
  shape(c,'M-12 5L-15 -5 -12 -14 -15 -16 -7 -15 -5 -20 2 -17 12 -18 10 -15 Q18 -12 12 1L7 10 -8 11Z',shade(c,p.hair,-14,29))
  if(depth>-.29){
    c.save()
    c.translate((1-depth)*6,0)
    c.scale(.7+depth*.3,1)
    shape(c,'M-9 -9L9 -9 11 -1 14 3 10 4 9 10 3 14 -6 10 -10 2Z',shade(c,p.face,-10,24))
    shape(c,'M-10 -5L-6 3 -1 6 5 4 10 6 9 11 3 15 -6 12 -10 6Z','#422023')
    shape(c,'M-11 -2L-12 -11 -6 -16 12 -14 9 -10 1 -7 -5 -7 -7 -2Z',shade(c,p.hair,-12,24))
    oval(c,-8,1,2.6,3.6,'#c47a4b')
    shape(c,'M-5 -4L2 -2 2 0 -5 -2ZM5 -2L10 -4 10 -2 5 0Z','#2d1620',null)
    oval(c,0,.2,1.7,.85,'#fff1d1')
    oval(c,1,.2,.9,1,'#17131a')
    oval(c,8,0,1,.8,'#251521')
    shape(c,'M4 0L7 4 3 3Z','#ffbd77',null)
    shape(c,'M1 8L7 7 5 9Z','#f3a16d',null)
    c.restore()
  }else{
    shape(c,'M-12 -10Q-4 -13 8 -15L-3 -10 -9 -5 1 -9 -7 -2Z','#77432e',null)
    oval(c,10,2,2.5,4,'#c07850')
  }
  shape(c,'M-13 -11L-7 -16 3 -16 -4 -14Z','#e6a269',null)
}

function torso(c,p,pose,dx,depth) {
  const {breath,stride,hit,kneel}=pose
  c.save()
  c.translate(0,-20-breath)
  c.rotate(.06+stride*.075+hit*-.28+kneel*.58)
  const pack=()=>{
    c.save()
    c.translate(-dx*19, -3+stride*2)
    c.scale(.55+Math.abs(depth)*.45,1)
    c.rotate(-.1)
    backpack(c,p)
    c.restore()
  }
  if(depth>=0) pack()
  shape(c,'M-17 -19Q-12 -28 9 -25L18 -18 13 9 17 28 2 32 -1 26 -6 31 -19 26 -13 6Z',shade(c,p.coat,-18,36))
  shape(c,'M-17 23Q-2 30 16 24L16 26Q0 32 -18 25Z','#e0ad60',null)
  if(depth>=0){
    shape(c,'M-12 -21L-8 -23 9 6 5 8Z',shade(c,p.hide,-12,20))
    shape(c,'M13 -20L16 -16 -9 8 -13 6Z',shade(c,p.hide,-13,29))
    shape(c,'M0 -4L5 -9 10 -4 5 1Z','#d99b40')
    oval(c,5,-4,2,2,'#fff4b7')
  }
  shape(c,'M-15 8Q0 12 14 8L15 15Q0 19 -16 14Z',shade(c,p.boot,-15,30))
  shape(c,'M1 10H10V16H1Z','#f5bd66')
  shape(c,'M3 11H8V14H3Z','#694124',null)
  shape(c,'M-15 9L-5 11 -6 21 -17 19Z',shade(c,p.hide,-16,11))
  oval(c,-11,14,1.4,1.4,'#ffe39a')
  if(depth<0) pack()
  c.save()
  c.translate(2,-31+hit*3+kneel*6)
  c.rotate(-.04+hit*.23+kneel*.32)
  head(c,p,depth)
  c.restore()
  shape(c,'M-14 -26 Q0 -20 14 -24L12 -16 4 -12 -15 -20Z',shade(c,p.wrap,-15,30))
  shape(c,'M-12 -23L-24 -19 -30 -9 -20 -13 -13 -17Z',p.wrap[2])
  c.restore()
}

// Local forward/lateral distances project onto a 2:1 isometric floor.
// Separate joints allow the near arm to pass in front of the pack.
export function drawAdventurer(c,pose,p=expedition) {
  const {angle,breath,swing,stride,foot,lift,kneel,hit,salute}=pose
  const dx=Math.abs(Math.cos(angle)), depth=Math.sin(angle)
  const hipY=-69-lift+stride*3+kneel*32+hit*4
  const point=(lateral,forward,y)=>[
    lateral*depth+forward*dx,
    hipY+y+(forward*depth-lateral*dx)*.5,
  ]
  c.save()
  c.scale(Math.cos(angle)<0?-1:1,1)
  const leg=side=>{
    const up=side===foot?stride*14:0
    const hip=point(side*8,0,0)
    const knee=point(side*9,4+side*swing*10+up*.7+14*kneel,30-up*.46)
    const ankle=point(side*10,side*(3+swing*20)-kneel*15,61-up-kneel*32-stride*3-hit*4)
    const toe=[ankle[0]+dx*11,ankle[1]+3+depth*5]
    link(c,hip,knee,8.3,p.pants)
    link(c,knee,ankle,6.5,p.boot)
    band(c,knee,ankle,.18,7.7,p.hide)
    band(c,knee,ankle,.76,6.7,p.hide)
    link(c,[ankle[0],ankle[1]+3],[toe[0],toe[1]+2],5.8,p.pants)
    link(c,ankle,toe,5.6,p.boot)
    band(c,ankle,toe,.48,5.8,p.hide)
  }
  const arm=side=>{
    const reach=side===-1?salute:salute*.28
    const shoulder=point(side*17,3+21*kneel-10*hit,-39-breath+8*kneel)
    const elbow=point(side*(21+reach*10),-3-side*swing*10+26*kneel,-17-32*reach+7*kneel)
    const wrist=point(side*(20+10*reach),5-side*swing*21+27*kneel+hit*8,3-73*reach-8*hit)
    link(c,shoulder,elbow,6.9,p.coat)
    band(c,shoulder,elbow,.3,7.7,p.brass)
    link(c,elbow,wrist,5.1,p.boot)
    band(c,elbow,wrist,.23,6,p.hide)
    band(c,elbow,wrist,.8,5.6,p.brass)
    oval(c,...wrist,5.8,6.7,shade(c,p.boot,wrist[0]-6,12))
    oval(c,wrist[0]+3,wrist[1]-2,2,3,p.hide[2])
  }
  leg(1)
  leg(-1)
  arm(1)
  c.save()
  c.translate(0,hipY)
  torso(c,p,pose,dx,depth)
  c.restore()
  arm(-1)
  c.restore()
}

// A single high-resolution transparent surface is reused by both the map
// and the results medal. No second clock or input listener is needed.
export function createGuestPainter(outfit=expedition) {
  const layer=document.createElement('canvas')
  layer.width=264
  layer.height=408
  const brush=layer.getContext('2d')
  let previous
  return (c,[x,y],pose,result)=>{
    const {angle,hit,lift,stride,kneel,salute}=pose
    const breath=Math.round(pose.breath*12)/12
    const changed=!previous || Object.keys(pose).some(key=>
      previous[key] !== (key==='breath'?breath:pose[key]))
    if(changed){
      previous={...pose,breath}
      brush.setTransform(2,0,0,2,132,372)
      brush.clearRect(-66,-186,132,204)
      brush.save()
      brush.lineJoin='round'
      drawAdventurer(brush,previous,outfit)
      if(hit>0){
        brush.globalCompositeOperation='source-atop'
        brush.fillStyle=`rgba(255,78,43,${hit*.74})`
        brush.fillRect(-66,-186,132,204)
        brush.globalCompositeOperation='source-over'
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4
          oval(brush,Math.cos(a)*(56-hit*16),-92+Math.sin(a)*36,2*hit,4*hit,'#ffe0a8')
        }
      }
      if(salute>0){
        for(let i=0;i<9;i++){
          const a=i*.71
          oval(brush,Math.cos(a)*52,-88+Math.sin(a)*62-lift,1.5*salute,3*salute,'#ffe097')
        }
      }
      brush.restore()
    }
    c.save()
    c.translate(x,y)
    c.save()
    c.translate(5+stride*3,3)
    c.scale(1+lift*.009+kneel*.22,.46)
    const shadow=c.createRadialGradient(0,0,3,0,0,43)
    shadow.addColorStop(0,`rgba(5,3,15,${.92-lift*.022})`)
    shadow.addColorStop(1,'rgba(5,3,15,0)')
    oval(c,0,0,43,43,shadow)
    c.restore()
    c.strokeStyle=hit>.1?'#ff7252':'#ffbf43'
    c.shadowColor=c.strokeStyle
    c.shadowBlur=10
    c.lineWidth=2.5
    c.beginPath()
    c.ellipse(0,0,39,18,0,0,Math.PI*2)
    c.stroke()
    c.shadowBlur=0
    c.save()
    c.scale(1,.5)
    c.rotate(angle)
    shape(c,'M62 0L44 -12 48 0 44 12Z','#fff1ae',null)
    c.restore()
    c.drawImage(layer,-66,-186,132,204)
    c.restore()
    if(result && changed){
      const target=result.getContext('2d')
      target.clearRect(0,0,result.width,result.height)
      target.drawImage(layer,0,0)
    }
  }
}
