// Original short motifs. Deliberately use the existing manager's single AudioContext.
const scores={
  'beginner-house':[110,730,[0,7,12,15,7,3,10,7]],
  'advanced-house':[98,550,[0,5,3,10,5,7,12,3]],
  'expert-house':[82,470,[0,1,7,13,10,6,3,1]],
  pyramid:[110,620,[0,1,4,7,8,12,8,4]],ice:[165,780,[0,12,19,14,7,10,15,12]],
  fire:[73,380,[0,7,0,3,6,7,10,3]],lab:[123,340,[0,12,6,7,12,15,6,3]],
  haunted:[92,870,[0,3,6,12,11,8,6,3]],jungle:[130,460,[0,5,7,10,12,10,5,3]],
  prison:[65,720,[0,0,7,1,0,5,6,3]],tower:[147,570,[0,4,11,14,19,16,11,7]],
  castle:[87,420,[0,7,12,15,14,10,5,7]],
}
export function scoreFor(id){
  return scores[id]??scores[({'old-manor':'beginner-house','slate-foundry':'advanced-house'})[id]]??scores['beginner-house']
}
export class Soundtrack{
  update(context,scene,prefs){
    if(!context || !scene || !prefs.musicEnabled || !prefs.musicVolume){this.stop();return}
    this.scene=scene
    this.prefs=prefs
    if(this.id===scene.id){
      this.bus.gain.setTargetAtTime(prefs.musicVolume,context.currentTime,.09)
      return
    }
    this.stop()
    this.id=scene.id
    const bus=this.bus=context.createGain()
    bus.connect(context.destination)
    bus.gain.setValueAtTime(.0001,context.currentTime)
    bus.gain.setTargetAtTime(prefs.musicVolume,context.currentTime,.3)
    const [root,beat,notes]=scoreFor(scene.id)
    let step=0
    const tone=(frequency,level,duration,type)=>{
      const now=context.currentTime
      const osc=context.createOscillator(), env=context.createGain()
      osc.type=type
      osc.frequency.value=frequency
      env.gain.setValueAtTime(.0001,now)
      env.gain.exponentialRampToValueAtTime(level,now+duration*.13)
      env.gain.exponentialRampToValueAtTime(.0001,now+duration)
      osc.connect(env)
      env.connect(bus)
      osc.start(now)
      osc.stop(now+duration+.01)
    }
    const play=()=>{
      if(context.state!=='running')return
      const {danger,ambient,challenge}=this.scene
      const s=step++%32
      const base=root*2**([0,3,-2,0][Math.floor(s/8)]/12)
      const note=base*2**(notes[s%8]/12)
      if(s%4===0)tone(base,.085,beat*.004,'sine')
      if(s%8!==7)tone(note*(challenge?4:2),.047,beat*.0017,beat<550?'triangle':'sine')
      if(danger)tone(root*.5,.11,.29,'triangle')
      if(ambient && this.prefs.effectsEnabled && s%6===0 && this.prefs.effectsVolume>0){
        tone(note*3.01,.024*this.prefs.effectsVolume,2.1,'sine')
      }
    }
    play()
    this.timer=setInterval(play,beat)
  }
  stop(){
    if(!this.bus)return
    clearInterval(this.timer)
    const old=this.bus
    old.gain.setTargetAtTime(.0001,old.context.currentTime,.055)
    setTimeout(()=>old.disconnect(),330)
    this.bus=null
    this.id=null
  }
}
