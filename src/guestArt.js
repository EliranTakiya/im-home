import {actorScale} from './manorScale.js'

// Pivots and garment boundaries in the original 1536 × 1024 turnaround.
// Both views share a waist origin and a projected ground between the soles.
const front = {
  waist:[420,500], floor:986,
  coat:'M210 280L155 413 244 420 257 338 319 326 323 521 437 533 544 520 529 299 509 175 520 100 520 0 190 0Z',
  near:{
    shoulder:[316,228], elbow:[268,390], hip:[392,495], knee:[349,663],
    sleeve:'M293 186Q380 194 355 300L313 394 234 408 239 348 266 282 270 204Z',
    glove:'M239 367L317 389 297 461 300 501 334 566 328 590 335 620 237 620 221 428Z',
    thigh:'M334 480L450 480L423 585 390 699 289 703 316 612Z',
    boot:'M319 631L396 650 367 790 399 960 422 1016 253 1017 269 782Z',
  },
  far:{
    shoulder:[513,225], elbow:[555,372], hip:[473,495], knee:[482,659],
    sleeve:'M485 166L575 204 597 381 524 407 494 306Z',
    glove:'M510 361L584 330 628 569 556 608 539 492Z',
    thigh:'M430 468L530 455 537 591 507 694 427 692 433 589Z',
    boot:'M435 635L525 636 519 802 608 916 592 972 421 967Z',
  },
}
const rear = {
  waist:[1101,500], floor:997,
  coat:'M900 109L1002 0 1211 0 1221 172 1243 264 1198 370 1231 495 1097 521 984 500 997 456 960 437 921 349Z',
  near:{
    shoulder:[1216,241], elbow:[1244,401], hip:[1158,491], knee:[1162,674],
    sleeve:'M1233 201Q1156 207 1188 320L1205 404 1298 425 1292 350 1252 212Z',
    glove:'M1203 397L1286 373 1331 512 1301 614 1233 613 1253 495Z',
    thigh:'M1085 488L1210 487 1223 681 1112 699Z',
    boot:'M1114 648L1216 649 1214 886 1291 946 1277 1017 1110 1017Z',
  },
  far:{
    shoulder:[974,260], elbow:[938,387], hip:[1044,495], knee:[1038,667],
    sleeve:'M941 255L997 244 980 395 908 425 900 321Z',
    glove:'M907 377L980 387 955 474 990 570 899 578Z',
    thigh:'M1002 484L1114 484L1065 695 968 693Z',
    boot:'M977 644L1074 648 1053 890 1081 924 1068 998 944 1002Z',
  },
}

// Rasterize each independent garment once. The overlapping cuffs and folds
// cover the pivots as the forearms and lower legs rotate.
function prepareView(image,view){
  function piece(mask){
    const coords=mask.match(/\d+/g).map(Number)
    const xs=coords.filter((_,i)=>i%2===0), ys=coords.filter((_,i)=>i%2)
    const x=Math.min(...xs), y=Math.min(...ys)
    const cut=document.createElement('canvas')
    cut.width=Math.ceil((Math.max(...xs)-x)/2)
    cut.height=Math.ceil((Math.max(...ys)-y)/2)
    const b=cut.getContext('2d')
    b.setTransform(.5,0,0,.5,-x/2,-y/2)
    b.clip(new Path2D(mask))
    b.drawImage(image,0,0)
    return c=>c.drawImage(cut,x,y,cut.width*2,cut.height*2)
  }
  const limb=part=>({
    ...part, sleeve:piece(part.sleeve), glove:piece(part.glove),
    thigh:piece(part.thigh), boot:piece(part.boot),
  })
  return {...view,coat:piece(view.coat),near:limb(view.near),far:limb(view.far)}
}

function pivot(c,[x,y],angle){
  c.translate(x,y)
  c.rotate(angle)
  c.translate(-x,-y)
}

function drawAdventurer(c,views,pose){
  const {angle,breath,stride,swing,foot,hit,lift,salute,kneel}=pose
  const depth=Math.sin(angle), dx=Math.cos(angle)
  const view=depth>0?views.front:views.rear
  const [x,y]=view.waist
  const legHeight=64
  const bob=3*stride+hit*4+kneel*30
  c.save()
  c.scale(dx<0?-1:1,1)
  c.translate(0,-legHeight+ bob-lift)
  // Use the original gait clock and projected forward/lateral axes.
  const turn=Math.abs(dx)
  const width=.158+.011*(1-turn)
  function leg(part,side){
    const raised=side===foot?stride:0
    const step=side*swing
    const bend=raised*.60+kneel*1.38
    const thighAngle=-(step*.32+bend*.5)*turn
    const shinAngle=bend*turn
    // Project the hip-to-ankle chain so the planted sole stays on the floor.
    const [hx,hy]=part.hip, [kx,ky]=part.knee
    const reach=hy-y+(kx-hx)*Math.sin(thighAngle)+(ky-hy)*Math.cos(thighAngle)
      +(view.floor-ky)*Math.cos(thighAngle+shinAngle)
    const legScale=(legHeight-bob-7*raised+4*depth*step)/reach
    c.save()
    c.scale(width,legScale)
    c.translate(-x,-y)
    pivot(c,part.hip,thighAngle)
    part.thigh(c)
    pivot(c,part.knee,shinAngle)
    part.boot(c)
    c.restore()
  }
  function arm(part,side){
    const reach=salute*(side<0 && view===views.front ? 2.55 : side<0 ? -2.45 : -.45)
    c.save()
    pivot(c,part.shoulder,side*swing*.39*turn+reach-kneel*.25+hit*.18)
    part.sleeve(c)
    pivot(c,part.elbow,-stride*.20+.16*reach-.34*hit)
    part.glove(c)
    c.restore()
  }
  leg(view.far,1)
  leg(view.near,-1)
  c.rotate(.055*stride-.22*hit+.61*kneel)
  c.scale(width,.169+.003*breath)
  c.translate(-x,-y)
  arm(view.far,1)
  if(view===views.front){
    // The sleeve covers this side seam in the standing artwork.
    shape(c,'M244 416L260 313 353 285 366 468 317 486 313 423Z','#31263a',null)
  }
  view.coat(c)
  arm(view.near,-1)
  c.restore()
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

function oval(c,x,y,w,h,color) {
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}

// A single high-resolution transparent surface is reused by both the map
// and the results medal. No second clock or input listener is needed.
export function createGuestPainter(image) {
  const views={front:prepareView(image,front),rear:prepareView(image,rear)}
  const layer=document.createElement('canvas')
  layer.width=320
  layer.height=496
  const brush=layer.getContext('2d')
  let previous
  return (c,[x,y],pose,result)=>{
    const {angle,hit,lift,stride,kneel,salute}=pose
    const breath=Math.round(pose.breath*12)/12
    const changed=!previous || Object.keys(pose).some(key=>
      previous[key] !== (key==='breath'?breath:pose[key]))
    if(changed){
      previous={...pose,breath}
      brush.setTransform(2,0,0,2,160,448)
      brush.clearRect(-80,-224,160,248)
      brush.save()
      brush.lineJoin='round'
      drawAdventurer(brush,views,previous)
      if(hit>0){
        brush.globalCompositeOperation='source-atop'
        brush.fillStyle=`rgba(255,78,43,${hit*.74})`
        brush.fillRect(-80,-224,160,248)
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
    c.scale(actorScale,actorScale)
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
    c.drawImage(layer,-80,-224,160,248)
    c.restore()
    if(result && changed){
      const target=result.getContext('2d')
      target.clearRect(0,0,result.width,result.height)
      target.drawImage(layer,0,0,result.width,result.height)
    }
  }
}
