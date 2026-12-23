import {PersonRig} from './personRig'
import {people,type Person} from './people'
import * as T from 'three'
import {bosses,type Boss} from './bosses'
import {Press,Stamp,silver,rust,brass,salt,violet} from './press'
import {plates} from './plates'
import {Rig,type KnightType,type Pose} from './rig'
import {attack,stats,phase,type Attack,type Move} from './combat'
import {weapon,shield,weaponIds,shieldIds} from './kit'
import {Impressions,motifs} from './impressions'
import {body} from './collision'

// Loaded by F4 only. The transparent backdrop shows the active district.
export function gallery(){
  const dialog=document.createElement('dialog')
  dialog.style.cssText='background:transparent;color:wheat;max-width:96vw;width:700px;padding:0;border:1px solid peru;z-index:9999'
  document.body.append(dialog)
  const controls=document.createElement('div')
  controls.style.cssText='display:flex;flex-wrap:wrap;gap:5px;padding:10px;background:#211b17'
  dialog.append(controls)
  dialog.addEventListener('keydown',event=>event.stopPropagation())
  function menu(label:string,options:string[]){
    const field=document.createElement('select')
    field.ariaLabel=field.title=label
    for(const item of options)field.add(new Option(item))
    field.onchange=reset
    controls.append(field)
    return field
  }
  function button(text:string,fn:()=>void){
    const b=document.createElement('button')
    b.textContent=text
    b.onclick=fn
    controls.append(b)
  }
  const asset=menu('Plate',Object.keys(plates))
  const role=menu('Actor',['player','warden','spear','armiger','lamp','hook','bow','duelist','radan',...Object.keys(bosses),...Object.keys(people).filter(p=>p!=='radan')])
  const facing=menu('Facing',['right','left'])
  const pose=menu('Pose',['plate','idle','stride','jump','fall','land','guard','parry','light','charge','release','dash','dash cut','chain','launch','hurt','death','damaged','broken','yield'])
  const arm=menu('Weapon',['from plate',...weaponIds])
  const guard=menu('Shield',['default','none',...shieldIds])
  const palette=menu('Ink',['original','silver','rust','gold','verdigris','violet'])
  const size=menu('Scale',['close','720p'])
  const ground=menu('Ground',['soot','lit','campaign'])
  const inspect=menu('Inspect',['shaded','regions','patterns','UV'])
  const rain=menu('Weather',['dry','soaked'])
  const light=menu('Light',['neutral','firelight','shade'])
  const bones=menu('Joints',['art','anchors'])
  const fx=menu('Effect',['no impact',...Object.keys(motifs)])
  const speed=menu('Speed',['paused','0.25x','0.5x','1x'])
  button('Step 1/120',()=>{speed.value='paused';draw(1/120)})
  button('Restart',()=>reset(true))
  button('Export plate',()=>{
    const file=document.createElement('a')
    file.download=asset.value.replace(':','-')+'.json'
    file.href='data:application/json,'+encodeURIComponent(JSON.stringify(plates[asset.value],null,2))
    file.click()
  })
  button('Close',()=>dialog.close())
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.setSize(700,500,false)
  const overlay=document.createElement('canvas')
  overlay.width=700;overlay.height=500
  renderer.domElement.style.cssText='display:block;width:100%;height:auto'
  overlay.style.cssText='position:absolute;left:0;bottom:0;width:100%;height:auto;pointer-events:none'
  dialog.append(renderer.domElement,overlay)
  const ctx=overlay.getContext('2d')!
  const press=new Press()
  const scene=new T.Scene()
  const effects=new Impressions(scene)
  const camera=new T.OrthographicCamera(-3.5,3.5,2.5,-2.5,.1,60)
  camera.position.z=21
  const dims=new T.Vector2(700,500)
  const origin=body(0,0,.94,2.21)
  const pos=new T.Vector3()
  let person:PersonRig|undefined
  let rig:Rig|undefined,solo:Stamp|undefined,action:Attack|null=null
  let elapsed=0,played=false,clock=0,request=0
  function reset(start:boolean|Event=false){
    person?.dispose();person=undefined;rig?.dispose();solo?.removeFromParent()
    rig=undefined;solo=undefined;action=null;elapsed=0;played=false
    effects.reset()
    const id=asset.value,a=plates[id],state=pose.value
    const colors=[silver,silver,rust,brass,salt,violet][palette.selectedIndex]
    camera.zoom=size.selectedIndex?7.2/13.4:1
    camera.updateProjectionMatrix()
    if(state==='plate'){
      solo=new Stamp(id,colors)
      solo.position.y=(a.rows.length/2-a.pivot[1])*a.cell
      solo.scale.x=facing.selectedIndex?-1:1
      scene.add(solo)
    }else if(role.value!=='radan'&&Object.hasOwn(people,role.value)){
      person=new PersonRig(role.value as Person)
      person.root.position.y=-1.25
      scene.add(person.root)
    }else{
      const boss=Object.hasOwn(bosses,role.value)?role.value as Boss:undefined
      const who=boss?bosses[boss].type:role.value==='radan'?'duelist':role.value as KnightType
      rig=new Rig(who,boss?bosses[boss].faction:who==='lamp'?'lamp':role.value==='radan'?'pale':'iron',!!boss,role.value==='radan',boss)
      rig.root.scale.x=facing.selectedIndex?-1:1
      if(palette.selectedIndex)rig.root.traverse(o=>{if(o instanceof Stamp)o.colors=colors})
      scene.add(rig.root)
      if(['light','charge','release','dash cut'].includes(state)){
        const kind:Move=who==='bow'?'bolt':who==='spear'?'thrust':who==='armiger'?'slam':
          who==='duelist'?'counter':who!=='player'?'slash':state==='light'?'light':state==='charge'?'heavy':'charge'
        action=attack(kind,who==='player'?weapon(arm.value)??weapon(id)??'mace':undefined)
        if(start!==true&&!speed.selectedIndex)elapsed=state==='charge'&&who==='player'?.56:stats(action).wind*(state==='charge'?.94:1.14)
      }
    }
    draw(0)
  }
  function draw(dt:number){
    const state=pose.value,id=asset.value
    const sign=facing.selectedIndex?-1:1
    const m=action&&stats(action)
    elapsed+=dt
    if(elapsed>(m?m.wind+m.active+m.recover+.14:1.6)){
      elapsed=0;played=false;effects.reset()
    }
    effects.update(dt,true)
    press.solid.inspect=inspect.selectedIndex
    press.solid.ambient=light.value==='firelight'?.85:0
    press.lighting.brightness=light.value==='shade'?.5:1.12
    press.lighting.time=elapsed
    if(solo)solo.wet=rain.selectedIndex
    person?.weather(rain.selectedIndex,60)
    person?.pose(elapsed,true,sign)
    if(rig){
      const player=rig.type==='player'
      const w=weapon(arm.value)?arm.value:weapon(id)?id:'mace'
      const g=guard.value==='default'?shield(id)?id:'buckler':guard.value
      if(action&&m){
        action.time=state==='charge'?Math.min(m.wind-.018,elapsed):elapsed
        action.charge=state==='charge'?Math.min(.72,elapsed):0
      }
      const damage=state==='damaged'||state==='broken'?state:undefined
      const frame:Pose={time:elapsed,dt,velocity:state==='stride'?7:0,upward:state==='fall'?-4:5,
        grounded:!['jump','fall','launch','chain'].includes(state),landing:state==='land'?.16:0,
        dodge:state.startsWith('dash')?1:0,hurt:state==='hurt',death:state==='death'?.4:0,action,ready:false,
        guarding:state==='guard'||state==='parry',yielding:state==='yield',
        zip:state==='launch',parry:state==='parry',parryAccent:state==='parry'?1:0,
        spear:rig.type==='spear'?damage:undefined,shield:rig.type==='warden'?damage??'intact':undefined,
        helmet:damage,traversal:state==='chain'?'chain':'free',climb:1,
        wield:player?weapon(w):undefined,equipped:player?w:null,
        carried:player?shield(g):undefined,guardId:player&&shield(g)?g:null}
      origin.x=(state==='death'?1.1:weapon(w)==='spear'||rig.type==='spear'?-1.35:-.68)*sign
      origin.y=-1.38
      rig.root.position.set(origin.x,origin.y,0)
      if(state==='stride'){
        rig.motion.phase=(elapsed*7/2.32+.17)%1
        rig.motion.speed=1
      }
      rig.pose(frame)
      rig.soak(rain.selectedIndex)
      effects.trace(rig,action,origin,sign,false)
    }
    if(fx.selectedIndex&&!played&&(!m||elapsed>=m.wind)){
      const def=motifs[fx.value]
      if(rig)rig.impact(origin.x+.26*sign,origin.y+1.45,state==='guard'?'shield':'chest',1)
      effects.emit(fx.value,rig?origin.x+1.61*sign:1.24*sign,rig?origin.y+(def.origin==='foot'?.08:1.16):0,sign)
      played=true
    }
    Press.previewWorld=ground.value==='campaign'
    renderer.setClearColor(ground.value==='lit'?0x947752:0x100f10,ground.value==='campaign'?0:1)
    renderer.clear()
    scene.updateMatrixWorld()
    press.draw(renderer,scene,camera,null,dims)
    ctx.clearRect(0,0,700,500)
    if(bones.selectedIndex&&rig){
      ctx.strokeStyle='#81fbff';ctx.fillStyle='#ffd06a';ctx.lineWidth=1.25
      for(const path of rig.skeleton()){
        ctx.beginPath()
        for(const node of path){
          node.getWorldPosition(pos).project(camera)
          const x=(1+pos.x)*350,y=(1-pos.y)*250
          ctx.lineTo(x,y);ctx.fillRect(x-2.5,y-2.5,5,5)
        }
        ctx.stroke()
      }
    }
    ctx.font='14px monospace';ctx.fillStyle='#ffe5b7'
    ctx.fillText((action?phase(action):state)+'  '+Math.round(elapsed*120)+' ticks',14,480)
  }
  speed.onchange=()=>{if(speed.selectedIndex)reset(true)}
  function animate(now:number){
    const dt=Math.min(.06,(now-clock)/1000)
    clock=now
    if(speed.selectedIndex)draw(dt*parseFloat(speed.value))
    request=requestAnimationFrame(animate)
  }
  dialog.onclose=()=>{
    Press.previewWorld=false
    cancelAnimationFrame(request);effects.dispose();press.dispose();renderer.dispose()
    renderer.forceContextLoss();dialog.remove()
  }
  dialog.showModal()
  reset()
  request=requestAnimationFrame(animate)
}