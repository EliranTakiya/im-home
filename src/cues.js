const tones={
  fire:[210,320,105],ice:[1360,910,1230],laser:[1580,720,245],electric:[110,440,110],gas:[320,270,210],floor:[160,87,53],door:[170,210,125],
  stone:[134,82],timber:[182,131],crystal:[540,360],metal:[284,193],
  heal:[440,554,659],key:[880,1175],chest:[185,370,554],unlock:[260,520,780],
  protection:[330,660,990],relic:[554,740,1108],wind:[215,430],collect:[659,988],use:[740,493],
  start:[220,440],success:[392,494,587],failure:[270,180,120],tick:[830],objective:[440,523,784],
  record:[494,740,988,1480],award:[330,415,494,660],warning:[310,290],select:[390,520],close:[420,280],open:[280,420]
}
export const cues=Object.fromEntries(Object.entries(tones).map(([name,notes])=>[name,{
  notes,wave:['fire','laser','electric','metal','floor'].includes(name)?'triangle':'sine',
  duration:notes.length<3?.11:.28,level:.028,spacing:notes.length<3?.033:.067
}]))
export function journalCue(entry){
  if(entry.type==='use')return entry.site?'use':'heal'
  return ({door:'unlock',redeem:'collect',decision:'select',discover:'open'})[entry.type]??(Object.hasOwn(cues,entry.type)?entry.type:null)
}
export function stepCue(grain){
  return ({timber:'timber',lab:'metal',ice:'crystal',prison:'metal'})[grain]??'stone'
}
