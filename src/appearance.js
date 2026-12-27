export const styles={
  modern:['מודרני','lab','#94dafa'],medieval:['ימי הביניים','slate-foundry','#edb16a'],
  gothic:['גותי','haunted','#cf91ee'],future:['עתידני','lab','#64ffe8'],
  magic:['קסום','tower','#aa8aff'],egypt:['מצרי','pyramid','#ffcf64'],
  ice:['קרח','ice','#86eaff'],fire:['אש','fire','#ff7043'],jungle:['ג׳ונגל','jungle','#86db70'],
  underground:['תת־קרקעי','prison','#afac9f'],luxury:['יוקרתי','castle','#ffda9a'],classic:['קלאסי','old-manor','#ecb579']
}
export const props={books:'ספרייה',chair:'כיסא',lion:'פסל',banner:'דגל',plant:'צמח'}
export const grains={timber:'עץ',stone:'אבן',ice:'קריסטל',lab:'מתכת',fire:'בזלת'}
export function appearance(raw={}){
  const a=raw??{}
  const style=Object.hasOwn(styles,a.style)?a.style:'classic'
  const [,id,tint]=styles[style]
  const color=(value,fallback)=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)?value:fallback
  const accent=color(a.accent,tint)
  const floor=color(a.floor,'#39293a')
  const rooms=Object.fromEntries(Object.entries(a.rooms??{}).slice(0,240).map(([key,value])=>[key,color(value,floor)]))
  return {style,id,accent,rooms,floor,room:floor,wall:color(a.wall,'#251e31'),lamp:accent,frame:accent,corridor:'#453b40',
    grain:Object.hasOwn(grains,a.grain)?a.grain:style==='classic'?'timber':Object.hasOwn(grains,id)?id:'stone',
    masonry:Object.hasOwn(grains,a.masonry)?a.masonry:'stone',door:a.door==='arch'?'arch':'square',
    prop:Object.hasOwn(props,a.prop)?a.prop:id==='jungle'?'plant':'books',
    music:Object.hasOwn(styles,a.music)?a.music:style,ambient:a.ambient!==false,lights:a.lights!==false}
}
