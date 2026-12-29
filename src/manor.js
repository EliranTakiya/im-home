import {materialFor,inlay,windowPane} from './materials.js'
import { isWalkableTile } from './navigation.js'

export const project = ({x,y}) => [800 + (x-y)*64, 150 + (x+y)*32]

export function floorPlan(compound) {
  const {width,height,rooms} = compound.map
  const open = (x,y) => isWalkableTile(compound,{x,y})
  const tiles = []
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    if(!open(x,y)) continue
    const room = rooms.findIndex(r=>x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h)
    tiles.push({x,y,room,north:!open(x,y-1),west:!open(x-1,y),south:!open(x,y+1),east:!open(x+1,y)})
  }
  return tiles.sort((a,b)=>a.x+a.y-b.x-b.y)
}

export function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g
  c.fillRect(x-r,y-r,2*r,2*r)
}

// Silhouettes in the supplied 1672 x 941 painting. Feet are anchored at bottom center.
const art = {
  coffer:[231,227,111,99,'M234 267 Q246 231 277 231 L309 240 Q334 251 334 291 L281 321 241 302Z'],
  guest:[552,493,147,211,'M553 628 L591 574 610 540 601 525 607 521 621 536 631 530 Q645 477 674 505 L674 530 666 539 681 556 682 568 696 600 684 613 677 602 679 625 664 626 670 665 651 675 642 637 622 672 612 698 598 702 594 686 611 645 598 637 580 648 570 621Z'],
  guardian:[1276,148,160,187,'M1278 277 L1287 232 1280 221 1298 188 1313 180 Q1330 121 1350 176 L1362 173 1381 191 1383 204 Q1421 224 1434 268 L1415 261 1392 288 1361 281 1358 330 1346 333 1337 303 1327 282 1315 310 1295 314 1311 277 1297 290 1287 264Z'],
  books:[343,146,165,217,'M345 165 L408 147 505 197 505 357 467 338 435 356 346 318Z'],
  plant:[964,204,88,116,'M965 230 L992 230 1004 205 1021 228 1051 237 1037 264 1021 266 1024 308 Q1006 326 993 310 L989 270Z'],
  chair:[311,551,134,149,'M313 602 L340 589 Q339 531 425 563 L439 581 428 673 387 699 319 666Z'],
  lion:[910,360,95,165,'M912 506 L915 466 938 455 930 424 936 403 929 393 Q951 336 983 380 L1001 449 1001 499 962 524Z'],
  banner:[688,201,79,210,'M691 232 L765 203 749 351 711 408 693 369Z'],
  hearth:[743,273,160,181,'M746 321 L872 275 902 286 902 385 772 451 747 435Z'],
  door:[1013,332,134,222,'M1015 477 L1016 383 Q1069 285 1143 406 L1143 551Z'],
}
const sheets=new WeakMap()
// Cache the front illustration at sprite resolution, anchored between the boots.
export function frontSprite(image) {
  const cut=document.createElement('canvas')
  cut.width=192
  cut.height=266
  const brush=cut.getContext('2d')
  brush.scale(.2,.2)
  brush.translate(-30,-110)
  brush.clip(new Path2D('M86 962 Q-10 750 144 679 L222 656 360 547 380 515 368 500 390 469 Q359 409 510 350 L410 203 Q412 166 452 177 L539 284 565 267 Q543 128 645 118 Q724 100 787 215 L767 315 851 447 830 486 880 602 935 817 909 872 862 889 854 794 770 638 786 858 748 739 767 901 707 960 753 1168 744 1184 783 1336 855 1399 753 1437 691 1410 665 1265 607 1150 598 1044 563 984 462 1116 469 1170 505 1248 449 1264 402 1231 355 1138 463 929 304 973 271 1042 188 987 176 917 125 880Z'))
  brush.drawImage(image,0,0)
  return cut
}

export function sprite(c,image,name,x,y,h,flip=false,stride=0) {
  if(name==='front') return drawPose(c,image,name,x,y,h,flip,stride)
  const [u,v,w,height,path]=art[name]
  if(!sheets.has(image)) sheets.set(image,{})
  const sheet=sheets.get(image)
  if(!sheet[name]){
    const cut=document.createElement('canvas')
    cut.width=w
    cut.height=height
    const brush=cut.getContext('2d')
    brush.translate(-u,-v)
    brush.clip(new Path2D(path))
    brush.drawImage(image,0,0)
    sheet[name]=cut
  }
  drawPose(c,sheet[name],name,x,y,h,flip,stride)
}

function drawPose(c,cut,name,x,y,h,flip,stride) {
  const {width:w,height}=cut
  c.save()
  c.translate(x,y)
  c.scale((flip?-1:1)*h/height,h/height)
  c.translate(name==='front'?-114:-w/2,-height)
  if(stride){
    const knee=name==='front'?186:name==='guest'?155:144
    const split=name==='front'?107:name==='guest'?80:53
    for(const side of [-1,1]){
      const left=side<0?0:split
      const width=side<0?split:w-split
      c.save()
      c.translate(split,knee)
      c.rotate(side*stride*.32)
      c.translate(-split,-knee)
      c.drawImage(cut,left,knee-3,width,height-knee+3,left,knee-3,width,height-knee+3)
      c.restore()
    }
    c.drawImage(cut,0,0,w,knee,0,0,w,knee)
  } else c.drawImage(cut,0,0)
  c.restore()
}

function wall(c,img,side,i,m) {
  c.save()
  c.scale(side,1)
  c.transform(1,.5,0,1,0,-32)
  c.fillStyle='#191527'
  c.fillRect(-1,-98,66,99)
  for(let j=0;j<6;j++) for(let k=0;k<2;k++){
    c.drawImage(img,603+(j%2)*4,338+(j*7+i*3)%43,30,17,k*32,-96+j*16,31,15)
  }
  const shade=c.createLinearGradient(0,-96,0,0)
  shade.addColorStop(0,'#171730aa')
  shade.addColorStop(.6,side===1?'#251d3555':'#0d0d26aa')
  shade.addColorStop(1,'#0b0715dd')
  c.fillStyle=shade
  c.fillRect(0,-97,64,98)
  c.fillStyle='#57485a'
  c.fillRect(0,-95,64,4)
  c.fillRect(0,-9,64,5)
  windowPane(c,m,i)
  c.drawImage(img,359,109,39,18,0,-104,64,10)
  c.restore()
}

export function buildManor(compound,img,theme) {
  const m=materialFor(theme)
  const layer=document.createElement('canvas')
  layer.width=2144
  layer.height=1200
  const c=layer.getContext('2d')
  const lights=[]
  const tiles=floorPlan(compound)
  for(const tile of tiles) {
    const [x,y]=project(tile)
    c.save()
    c.translate(x,y)
    const n=tile.x*17+tile.y*13
    for(const side of [-1,1]){
      if(side===1?tile.east:tile.south){
        c.save()
        c.transform(side,-.5,0,1,0,32)
        c.drawImage(img,604,334,28,57,0,0,64,45)
        c.fillStyle='#090923be'
        c.fillRect(0,0,64,46)
        c.restore()
      }
    }
    c.save()
    c.transform(1,.5,-1,.5,0,-32)
    c.fillStyle='#161324'
    c.fillRect(-1,-1,66,66)
    c.drawImage(img,690+n%27,485+n%14,52,37,1,1,62,62)
    c.fillStyle='#16162c58'
    c.fillRect(0,0,64,64)
    c.fillStyle=['#24224070','#692c1844','#3c305753','#cd802439','#61162280','#13494875','#34356d62'][tile.room+1]
    c.fillRect(0,0,64,64)
    c.strokeStyle='#ffc88747'
    c.strokeRect(2,2,60,60)
    const tint=theme?.rooms?.[compound.map.rooms[tile.room]?.id]
    inlay(c,tint?{...m,floor:tint}:m,n)
    if(tile.room===3 || tile.room===5){
      c.strokeStyle='#deb26699'
      c.strokeRect(6,6,52,52)
      c.translate(32,32)
      c.rotate(Math.PI/4)
      c.strokeRect(-12,-12,24,24)
    }
    c.restore()
    if(tile.north) wall(c,img,1,n,m)
    if(tile.west) wall(c,img,-1,n,m)
    if(tile.north || tile.west){
      const side=tile.north?1:-1
      glow(c,side*30,-16,58,'#080616c0')
      if(n%3===0 && m.lights){
        const u=side*32
        c.save()
        c.translate(u,-84)
        c.clip(new Path2D('M-10 15L-6 8 -5 16 0 -1 4 14 8 7 10 25 5 36 0 41 -6 34Z'))
        c.drawImage(img,629,348,28,57,-12,0,24,48)
        c.restore()
        lights.push([x+u,y-75])
        glow(c,u,-54,122,m.accent+'92')
      } else if(tile.room>=0 && !(tile.x===8 && tile.y===9)){
        const sets={
          'slate-foundry':['chair','banner','lion'],'ember-vault':['books','chair','banner'],
          pyramid:['lion','banner'],ice:['lion','chair'],fire:['banner','hearth'],
          lab:['books','chair'],haunted:['chair','books','hearth'],jungle:['plant','plant','lion'],
          prison:['banner','chair','chair'],tower:['books','plant'],castle:['lion','banner','chair']
        }
        const set=sets[m.id]
        const prop=m.prop??set?.[tile.room%set.length]??(m.id==='jungle'?'plant':['books','banner','plant','chair','plant','lion'][tile.room%6])
        sprite(c,img,prop,side*32,-7,prop==='books'?92:68,side<0)
      }
    }
    if(tile.room<0 && tile.west && tile.east && [3,7,10].includes(tile.y)){
      for(const sign of [-1,1]){
        c.save()
        c.translate(sign*55,0)
        c.drawImage(img,607,335,18,80,-9,-88,18,90)
        c.fillStyle='#17122777'
        c.fillRect(-9,-88,18,90)
        c.fillStyle='#100c1c88'
        c.fillRect(-9,-88,6,90)
        c.drawImage(img,580,194,60,36,-13,-94,26,16)
        c.restore()
      }
    }
    if(m.id==='old-manor' && tile.x===1 && tile.y===2 && (tile.north||tile.west)) sprite(c,img,'coffer',-34,-3,47)
    if(m.id==='old-manor' && tile.x===9 && tile.y===8 && (tile.north||tile.west)) sprite(c,img,'hearth',-38,-10,83)
    if(compound.map.entrances.some(p=>p.x===tile.x&&p.y===tile.y)){
      glow(c,0,0,115,'#9656ffaf')
      c.strokeStyle='#efd1ff'
      c.lineWidth=2
      c.beginPath()
      c.ellipse(0,0,46,21,0,0,7)
      c.stroke()
    }
    c.restore()
  }
  const positions=tiles.map(project)
  const extent=(i,before,after)=>{
    const values=positions.map(p=>p[i])
    return [Math.min(...values)-before,Math.max(...values)+after]
  }
  return {layer,lights,bounds:[extent(0,99,99),extent(1,188,93)]}
}
