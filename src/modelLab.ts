import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Press, Stamp } from './press'
import { Rig } from './rig'
import { roster } from './labRoster'
import { socketMatrix } from './spatialKit'
import { palette, type Role, type Glyph, type Triple } from './spatial'
import { SpatialPrint, previewPose, alphabet, validateRegistry } from './spatialMesh'
import './modelLab.css'

const views:Record<string,Triple>={Front:[0,0,1],Side:[1,0,0],Back:[0,0,-1],'¾':[.78,.38,1]}
const lights = {
  Studio: [0xe0efff,1.75,0xfff0da,2.35,0x94ccff,2.65],
  Dungeon: [0x8bacc9,1.15,0xb6d7ff,1.25,0x78afff,2.5],
  Torch: [0xdad1cc,1.06,0xffae60,3.5,0xff8137,3],
}

export function modelLab(done:()=>void){
  const registry=roster()
  validateRegistry(registry)
  const panel=document.createElement('dialog')
  panel.className='model-lab'
  panel.setAttribute('aria-label','ASCII Model Lab')
  panel.innerHTML=`
    <header><b>[+]</b> ASCII Model Lab <small>DEVELOPMENT</small>
      <button data-close>Close <kbd>Esc</kbd></button></header>
    <main>
      <div class="lab-tools"><div data-views></div><button data-reset>Reset</button>
        <select aria-label="Scale" data-scale><option>Close-up</option><option>Gameplay</option></select>
        <select aria-label="Light" data-light><option>Studio</option><option>Dungeon</option><option>Torch</option></select>
      </div>
      <div class="lab-stage">
        <output data-caption></output>
        <output data-stats></output>
      </div>
      <div class="lab-play">
        <button data-play>Play</button><button data-step title="Step 1/120 second">+1</button>
        <input type="range" min="0" max="240" step="1" value="0" aria-label="Preview time">
        <output data-frame>0 / 240</output>
        <select data-speed aria-label="Playback speed"><option value=".25">¼×</option><option value=".5">½×</option><option selected value="1">1×</option><option value="2">2×</option></select>
      </div>
    </main>
    <aside>
      <h3>Production models</h3><select aria-label="Model" data-assets></select>
      <label>Display <select data-mode><option>Glyphs</option><option>On Miloš</option><option>Live rig</option></select></label>
      <label>Backdrop <select data-bg><option>Neutral</option><option>Pressure Walk</option></select></label>
      <label><input type="checkbox" data-turn> Turntable</label>
      <h3>Inspection</h3>
      <select data-part aria-label="Highlight part"></select>
      <div class="lab-checks">
        <label><input type="checkbox" data-isolate> Isolate</label>
        <label><input type="checkbox" data-wire> Wireframe</label>
        <label><input type="checkbox" data-points> Origins</label>
        <label><input type="checkbox" data-axes> Local axes</label>
        <label><input type="checkbox" data-box> Bounds</label>
        <label><input type="checkbox" data-anchors> Anchors</label>
      </div>
      <h3>Glyph inspector</h3>
      <div class="lab-select"><button data-prev aria-label="Previous glyph">‹</button>
        <output data-info></output><button data-next aria-label="Next glyph">›</button></div>
      <div data-fields></div>
      <div class="lab-files"><button data-export>Export JSON</button><button data-undo>Revert</button></div>
      <p>Drag to orbit · Wheel to zoom · Right drag to pan · Click a glyph to inspect. Edits last until close.</p>
    </aside>`
  const get=<E extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<E>(selector)!
  const check=(key:string)=>get<HTMLInputElement>('[data-'+key+']')
  const menu=(key:string)=>get<HTMLSelectElement>('[data-'+key+']')
  const stage=get('.lab-stage'),mode=menu('mode'),part=menu('part'),scale=menu('scale')
  const clock=get<HTMLInputElement>('[type=range]'),stats=get('[data-stats]'),caption=get('[data-caption]')
  const fields=get('[data-fields]'),info=get('[data-info]')
  const play=get<HTMLButtonElement>('[data-play]'),step=get<HTMLButtonElement>('[data-step]')
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.info.autoReset=false
  const canvas=renderer.domElement
  canvas.ariaLabel='Spatial glyph preview'
  stage.prepend(canvas)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,60)
  const controls=new OrbitControls(camera,canvas)
  controls.minZoom=.14
  controls.maxZoom=30
  controls.screenSpacePanning=true
  controls.autoRotateSpeed=1.5
  const sky=new T.HemisphereLight(0xffffff,0x867369)
  const key=new T.DirectionalLight(),rim=new T.DirectionalLight()
  key.position.set(-3,4,4)
  rim.position.set(2,2,-3)
  scene.add(sky,key,rim)
  const print=new SpatialPrint(),helpers=new T.Group(),socket=new T.Group()
  print.model.add(helpers)
  const assets=registry.slice()
  let asset=assets[0]=structuredClone(registry[0]),selection:Glyph|undefined
  let dirty=true,playing=false,frame=0,closed=false
  const speed=menu('speed'),frameLabel=get('[data-frame]')
  const size=new T.Vector2(),point=new T.Vector3(),center=new T.Vector3()
  const focus=new T.Vector3()
  const ray=new T.Raycaster(),down=new T.Vector2(),cursor=new T.Vector2()
  const labels:{label:HTMLElement;at:T.Vector3}[]=[]
  let rig:Rig|undefined,press:Press|undefined
  const request=()=>{dirty=true}
  controls.addEventListener('change',request)

  function setLight(){
    const [a,b,c,d,e,f]=lights[menu('light').value as keyof typeof lights]
    sky.color.setHex(a);sky.intensity=b
    key.color.setHex(c);key.intensity=d
    rim.color.setHex(e);rim.intensity=f
    request()
  }
  function resize(){
    const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight)
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(w,h,false)
    renderer.getDrawingBufferSize(size)
    const aspect=w/h
    // Same pixels per world unit as the full-window campaign projection.
    const gameplay=scale.selectedIndex===1
    const extent=print.bounds.getSize(point)
    const span=Math.hypot(extent.x,extent.z)
    const close=mode.selectedIndex?1.63/Math.min(1,aspect):
      Math.max(.08,extent.y*.62+(check('isolate').checked?span*.13:0),asset.category==='helmet'?span*.49:0,span*.56/aspect,span*.24,asset.category==='weapon'?extent.y*.87/aspect:0)
    const half=gameplay?Math.max(6.7,5.4*innerHeight/innerWidth)*h/innerHeight:close
    Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half})
    camera.updateProjectionMatrix()
    request()
  }
  function view(name='¾'){
    check('turn').checked=controls.autoRotate=false
    const attached=mode.selectedIndex>0
    const direction=views[attached?'Front':name]
    controls.target.copy(center)
    camera.position.set(...direction).normalize().multiplyScalar(8).add(center)
    camera.zoom=1
    camera.updateProjectionMatrix()
    controls.update()
    request()
  }
  function setPlaying(value:boolean){
    playing=value
    play.textContent=value?'Pause':'Play'
  }
  function seek(value:number){
    frame=value
    clock.value=String(Math.round(frame))
    frameLabel.textContent=Math.round(frame)+' / 240'
    previewPose(print.pivot,asset,frame/240)
    if(check('isolate').checked&&!mode.selectedIndex){
      print.bounds.getCenter(focus).add(print.model.position).applyQuaternion(print.pivot.quaternion)
      focus.sub(center)
      center.add(focus);controls.target.add(focus);camera.position.add(focus)
    }
    request()
  }
  function clearHelpers(){
    for(const h of helpers.children){
      if(h instanceof T.LineSegments||h instanceof T.Points){
        h.geometry.dispose()
        h.material.dispose()
      }
    }
    helpers.clear()
    for(const item of labels)item.label.remove()
    labels.length=0
  }
  function guides(){
    clearHelpers()
    const origins:number[]=[],lines:number[]=[],colors:number[]=[]
    function line(p:T.Vector3,q:T.Vector3,tint:number){
      lines.push(p.x,p.y,p.z,q.x,q.y,q.z)
      const c=new T.Color(tint)
      colors.push(c.r,c.g,c.b,c.r,c.g,c.b)
    }
    const p=new T.Vector3(),q=new T.Vector3()
    for(const rows of print.batches.values())for(const {matrix,glyph} of rows){
      p.setFromMatrixPosition(matrix)
      if(check('points').checked)origins.push(p.x,p.y,p.z)
      if(check('axes').checked)for(let i=0;i<3;i++)
        line(p,q.setFromMatrixColumn(matrix,i).setLength(glyph===selection?.093:.036).add(p),
          [0xff6045,0x62ff9b,0x509eff][i])
    }
    if(check('anchors').checked)for(const [name,pos] of Object.entries(asset.anchors)){
      // Show key sockets on a complete rig, all anchors on its selected part.
      if(asset.mount==='root'){
        if(part.value?!name.startsWith(part.value.split(' / ')[0]+' '):
          name!=='root'&&!/ (neck|grip|tip|visor)$/.test(name))continue
      }
      const at=new T.Vector3(...pos)
      const label=document.createElement('span')
      label.textContent=name
      stage.append(label);labels.push({label,at})
      for(let i=0;i<3;i++)line(p.copy(at).setComponent(i,pos[i]-.042),q.copy(at).setComponent(i,pos[i]+.042),0xffbf45)
    }
    if(lines.length){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(lines,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      const axes=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,depthTest:false,depthWrite:false,transparent:true}))
      axes.renderOrder=1;helpers.add(axes)
    }
    if(origins.length){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(origins,3))
      const marks=new T.Points(geo,new T.PointsMaterial({size:5,color:0x63f6ec,sizeAttenuation:false,depthTest:false,depthWrite:false,transparent:true}))
      marks.renderOrder=2;helpers.add(marks)
    }
    if(check('box').checked)helpers.add(new T.Box3Helper(print.bounds,0xddad69))
    request()
  }
  function inspect(g?:Glyph){
    selection=g
    print.tint(part.value,g)
    fields.replaceChildren()
    const owner=asset.parts.find(p=>g&&p.glyphs.includes(g))
    if(!g||!owner){
      info.textContent=mode.selectedIndex===2?'Production parts':'Pick a glyph'
    }else{
      info.textContent=g.char+' · '+owner.name+' · '+g.role
      const style=document.createElement('label')
      style.textContent='Face'
      for(const key of ['char','role'] as const){
        const menu=document.createElement('select')
        menu.ariaLabel=key==='char'?'Character':'Palette role'
        for(const value of key==='char'?alphabet:Object.keys(palette))menu.add(new Option(value))
        menu.value=g[key]
        menu.onchange=()=>{
          if(key==='char')g.char=menu.value
          else g.role=menu.value as Role
          build();inspect(g)
        }
        style.append(menu)
      }
      fields.append(style)
      for(const key of ['position','rotation','scale'] as const){
        const row=document.createElement('label')
        row.textContent=key==='rotation'?'XYZ°':key==='position'?'Pos':'Size'
        for(let i=0;i<3;i++){
          const input=document.createElement('input')
          input.type='number';input.step=key==='rotation'?'1':'.001'
          input.ariaLabel=key+' '+'XYZ'[i]
          input.title=input.value=String(g[key][i])
          input.onchange=()=>{
            const n=input.valueAsNumber
            if(!Number.isFinite(n)||Math.abs(n)>(key==='rotation'?360:4)||key==='scale'&&n<=0){
              input.value=String(g[key][i]);return
            }
            input.title=input.value
            g[key][i]=n
            build()
          }
          row.append(input)
        }
        fields.append(row)
      }
    }
    guides()
  }
  function build(){
    print.build(asset,check('isolate').checked?part.value:'')
    print.tint(part.value,selection)
    guides()
  }
  function cycle(dir:number){
    const glyphs=asset.parts.filter(p=>!part.value||p.name===part.value).flatMap(p=>p.glyphs)
    const i=selection?glyphs.indexOf(selection):-1
    inspect(glyphs[i===-1?(dir>0?0:glyphs.length-1):(i+dir+glyphs.length)%glyphs.length])
  }
  function setup(){
    const attached=mode.selectedIndex>0,original=mode.selectedIndex===2
    setPlaying(false);seek(0)
    selection=undefined
    part.replaceChildren(new Option('All parts',''),...asset.parts.map(p=>new Option(p.name)))
    check('isolate').checked=false
    for(const input of panel.querySelectorAll<HTMLInputElement>('.lab-checks input'))input.checked=false
    print.material.wireframe=false
    build()
    inspect()
    mode.disabled=asset.id!==registry[0].id&&asset.id!==registry[1].id
    for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-views] button'))b.disabled=attached
    menu('light').disabled=original
    for(const input of panel.querySelectorAll<HTMLInputElement>('.lab-checks input,[data-next],[data-prev]'))input.disabled=original
    check('turn').disabled=attached
    controls.enableRotate=!attached
    part.disabled=play.disabled=step.disabled=clock.disabled=menu('speed').disabled=original
    check('isolate').disabled=true
    print.pivot.removeFromParent();socket.removeFromParent()
    if(rig)rig.root.visible=attached
    if(attached){
      if(!rig){
        rig=new Rig('player')
        press=new Press()
        scene.add(rig.root)
        rig.pose({time:0,dt:0,velocity:0,upward:0,grounded:true,landing:0,dodge:0,hurt:false,death:0,
          action:null,ready:false,wield:'mace',equipped:'mace',carried:'buckler',guardId:'buckler'})
      }
      const [,arm]=rig.skeleton()
      const neck=arm[0],hand=arm[3]
      // The real rig owns the offsets. Only hide the stamp being replaced.
      for(const node of [neck,hand]){
        const replacement=asset.category==='helmet'?neck:hand
        const plate=node.children.find(c=>c instanceof Stamp&&c.plate===(node===neck?'player':'mace'))!
        plate.visible=original||node!==replacement
        if(!plate.visible){
          node.add(socket);socket.add(print.pivot)
          plate.updateMatrix()
          socket.matrixAutoUpdate=false
          socket.matrix.multiplyMatrices(plate.matrix,socketMatrix(node===neck?'player':'mace'))
        }
      }
      center.set(.15,1.22,0)
    }else{
      scene.add(print.pivot)
      print.pivot.position.set(0,0,0)
      print.bounds.getCenter(center).add(print.model.position)
    }
    resize();view()
  }
  for(const name of Object.keys(views)){
    const b=document.createElement('button')
    b.textContent=name
    if(name==='¾')b.title=b.ariaLabel='Three-quarter'
    b.onclick=()=>view(name)
    get('[data-views]').append(b)
  }
  const chooser=menu('assets')
  const groups=new Map<string,HTMLOptGroupElement>()
  for(const [i,a] of assets.entries()){
    const category=a.id.startsWith('actor.')?'Combat rigs':a.category==='npc'?'People':a.category
    let group=groups.get(category)
    if(!group){
      group=document.createElement('optgroup')
      group.label=category[0].toUpperCase()+category.slice(1)
      chooser.append(group)
      groups.set(category,group)
    }
    const option=new Option(a.label,String(i))
    option.dataset.id=a.id
    group.append(option)
  }
  chooser.onchange=()=>{
    const i=Number(chooser.value)
    if(assets[i]===registry[i])assets[i]=structuredClone(registry[i])
    asset=assets[i]
    mode.selectedIndex=0
    setup()
  }
  mode.onchange=setup
  scale.onchange=()=>{resize();view(mode.selectedIndex?'Front':'¾')}
  menu('light').onchange=setLight
  menu('bg').onchange=()=>stage.classList.toggle('lab-walk',!!menu('bg').selectedIndex)
  get('[data-reset]').onclick=()=>view()
  check('turn').onchange=()=>{controls.autoRotate=check('turn').checked}
  function reframe(){
    if(mode.selectedIndex)return
    print.bounds.getCenter(center).add(print.model.position).applyQuaternion(print.pivot.quaternion)
    resize()
    camera.position.sub(controls.target).add(center)
    controls.target.copy(center)
    camera.zoom=1
    camera.updateProjectionMatrix()
    controls.update()
  }
  part.onchange=()=>{
    check('isolate').disabled=!part.value
    if(!part.value)check('isolate').checked=false
    selection=undefined;build();inspect();reframe()
  }
  check('isolate').onchange=()=>{selection=undefined;build();inspect();reframe()}
  check('wire').onchange=()=>{print.material.wireframe=check('wire').checked;request()}
  for(const key of ['axes','points','box','anchors'])check(key).onchange=guides
  get('[data-prev]').onclick=()=>cycle(-1)
  get('[data-next]').onclick=()=>cycle(1)
  get('[data-undo]').onclick=()=>{
    const i=assets.indexOf(asset)
    asset=assets[i]=structuredClone(registry[i]);setup()
  }
  get('[data-export]').onclick=()=>{
    const link=document.createElement('a')
    link.download=asset.id+'.json'
    const url=URL.createObjectURL(new Blob([JSON.stringify(asset,null,2)],{type:'application/json'}))
    link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  play.onclick=()=>setPlaying(!playing)
  step.onclick=()=>{setPlaying(false);seek((Math.floor(frame)+1)%241)}
  clock.oninput=()=>{setPlaying(false);seek(clock.valueAsNumber)}
  canvas.onpointerdown=e=>down.set(e.clientX,e.clientY)
  canvas.onclick=e=>{
    if(mode.selectedIndex===2||cursor.set(e.clientX,e.clientY).distanceTo(down)>4)return
    const r=canvas.getBoundingClientRect()
    cursor.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
    ray.setFromCamera(cursor,camera)
    const hit=ray.intersectObjects([...print.batches.keys()],false)[0]
    inspect(hit&&print.batches.get(hit.object as T.InstancedMesh)![hit.instanceId!].glyph)
  }
  function draw(dt:number){
    if(document.hidden||closed)return
    if(playing)seek((frame+dt*120*Number(speed.value))%240)
    if(controls.autoRotate)controls.update(dt)
    if(!dirty)return
    dirty=false
    renderer.info.reset()
    renderer.render(scene,camera)
    if(rig?.root.visible&&press)press.draw(renderer,scene,camera,null,size)
    for(const item of labels){
      point.copy(item.at).applyMatrix4(print.model.matrixWorld).project(camera)
      item.label.style.left=(point.x+1)*50+'%'
      item.label.style.top=(1-point.y)*50+'%'
    }
    const s=renderer.info.render
    const original=mode.selectedIndex===2
    caption.textContent=(original?'Live rig':asset.label)+'  /  '+(mode.selectedIndex?'Rig · ':'')+
      (scale.selectedIndex?'Gameplay':'Detail')+' · '+camera.zoom.toFixed(2)+'×'
    const triangles=s.triangles+(print.material.wireframe?print.triangles:0)
    const count=(original?0:print.count)+(mode.selectedIndex?press!.spatial.stats.glyphs:0)
    stats.textContent=count+' glyphs   ·   '+triangles.toLocaleString('en-US')+
      ' triangles   ·   '+s.calls+' draws'
  }
  // Disabling a focused preset or rebuilding the inspector can move focus
  // to body. Catch those keys before the game's window handlers see them.
  function outside(e:KeyboardEvent){
    if(e.target instanceof Node&&panel.contains(e.target))return
    e.stopImmediatePropagation()
    e.preventDefault()
    if(e.code==='Escape'&&e.type==='keydown')close()
    else if(e.code==='Tab')get('[data-close]').focus()
  }
  const observer=new ResizeObserver(resize)
  function close(){
    if(closed)return
    closed=true
    observer.disconnect()
    controls.dispose()
    clearHelpers()
    print.dispose()
    rig?.dispose()
    press?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    panel.close()
    panel.remove()
    done()
  }
  get('[data-close]').onclick=close
  panel.oncancel=e=>{e.preventDefault();close()}
  panel.onclose=close
  panel.onkeydown=e=>{
    e.stopPropagation()
    if(e.code==='Escape'){e.preventDefault();close()}
  }
  panel.onkeyup=e=>e.stopPropagation()
  document.body.append(panel)
  panel.showModal()
  observer.observe(stage)
  try{
    setLight();setup();draw(0)
  }catch(error){close();throw error}
  return {draw,close,outside}
}
