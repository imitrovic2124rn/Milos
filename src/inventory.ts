import { activeWeapon, capacity, collect, discard, equip, favorite, family, grid, groupLinen, linenStacks, movePiece, pack, removable, retrieve, sortPack, title, unready, weapon, weapons, type Drop, type Kit } from './kit'
import { compare, compatibility, equipped, fields, nameOf, origin, role, techniques, traits, type Field } from './comparison'
import { maxHealth, type Milos } from './player'

import {icon,inscriptions} from './prints'
interface Browse {
  pin: string | null
  mode: 'Pinned' | 'Equipped'
  slot: 0 | 1
}
// Keep the comparison between visits, never across training and campaign kits.
const sessions = new WeakMap<Kit,Browse>()
type Spot = Omit<Drop,'id'>
export type InventoryArgs = [
  player:Milos, dropSpot:()=>Spot|undefined, save:(transfer?:boolean)=>void, close:()=>void,
  nearby:()=>boolean, ground?:string, story?:string
]

function add(parent:HTMLElement, tag:string, text='', cls='') {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  parent.append(node)
  return node
}
function button(parent:HTMLElement,label:string,fn:()=>void,cls='') {
  const el = add(parent,'button',label,cls) as HTMLButtonElement
  el.type = 'button'
  el.onclick = fn
  return el
}
function number(field:Field) {
  return Number(field.value.toFixed(3))+field.unit
}

function details(parent:HTMLElement,k:Kit,id:string,label:string,story?:string) {
  const card = add(parent,'div','','piece')
  const w = weapon(id)
  const heading = add(card,'div','','seal')
  const mark = add(heading,'span')
  mark.innerHTML = icon(id)
  const head = add(heading,'div')
  add(head,'small',label)
  add(head,'h3',nameOf(id))
  const status = k.ready.includes(id) ? (k.ready[k.slot]===id?'Active':'Ready') :
    k.shield===id ? (weapons[activeWeapon(k)].two?'Stowed':'Equipped') :
    id==='linen' ? k.charges+' / '+k.capacity : k.owned.includes(id)?'Owned':k.overflow.includes(id)?'Reserve':'Ground'
  add(card,'div',role(id)+' · '+status+(k.favorites?.includes(id)?' · ★ Favorite':''),'status')
  add(card,'div',traits(id),'traits')
  if(w) add(card,'div',techniques[w],'technique')
  if(inscriptions[id])add(card,'small','Engraved · '+inscriptions[id],'engraved')
  add(card,'i',story || origin(id))
}

function metrics(parent:HTMLElement, id:string, other?:string) {
  const table = add(parent,'table','','measures')
  const heading = add(table,'tr')
  add(heading,'th',weapon(id)?'Light attack':role(id))
  add(heading,'th',other?'Baseline':'Value')
  if(other) {
    add(heading,'th','Candidate')
    add(heading,'th','Change')
  }
  const candidates = other ? fields(other) : []
  for(const field of fields(id)) {
    const row = add(table,'tr')
    add(row,'td',field.label)
    add(row,'td',number(field))
    if(!other) continue
    const right = candidates.find(c=>c.label===field.label)
    const diff = compare(field,right)
    add(row,'td',right?number(right):'—')
    if(!diff) { add(row,'td','—'); continue }
    const mark = diff.benefit==='better'?'▲':diff.benefit==='worse'?'▼':diff.delta?'◇':'='
    const cell = add(row,'td',mark+' '+diff.text,diff.benefit)
    cell.title = diff.benefit
    cell.setAttribute('aria-label',diff.benefit+' '+diff.text)
  }
  if(other) add(parent,'div','Candidate − baseline  ·  ▲ better   ▼ worse   ◇ tradeoff   = same','legend')
}

export function fieldKit(root:HTMLElement, ...[p,dropSpot,save,close,nearby,ground,story]:InventoryArgs) {
  const k = p.kit
  const state:Browse = sessions.get(k) ?? {pin:k.ready[k.slot],mode:'Pinned',slot:k.slot}
  sessions.set(k,state)
  const isPacked = (id:string)=>pack(k).includes(id)
  const marked = (id:string)=>!!k.favorites?.includes(id)
  let filter = 'All'
  let hover:string|null = null
  let moving:string|null = null
  let dragging:string|null = null
  let replacing = false
  let replacement:string|null = null
  const selected = ()=>replacing ? replacement : state.pin
  let pending:string|null = null
  let lastPointer = ''
  let pointerBrowsing = false
  let timer = 0
  let cells:HTMLButtonElement[] = []
  let article:HTMLElement, view:HTMLElement, actions:HTMLElement
  const lock = ()=>!!pending || !!moving

  function preview() {
    const focus = hover ?? state.pin
    const candidate = ground ?? focus
    const worn = candidate && state.mode==='Equipped' && !replacing ? equipped(k,candidate,state.slot) : null
    const base = replacing ? replacement : worn ? worn.id : state.pin
    const other = candidate && candidate!==base ? candidate : null
    view.replaceChildren()
    view.scrollTop=0
    for(const cell of cells) cell.classList.toggle('candidate',!!hover && cell.dataset.id===hover && hover!==state.pin)
    if(!base && !other) {
      add(view,'h3','Inspect a piece')
      add(view,'p','Hover or focus a slot to inspect. Click or press Enter to pin it and see actions.')
      return
    }
    if(base && other) add(view,'div',nameOf(base)+'  →  '+nameOf(other),'comparison-key')
    if(worn && !base) add(view,'small',worn.label+' · Empty')
    const cards = add(view,'div','',base&&other?'cards pair':'cards')
    if(base) details(cards,k,base,replacing?'Leaving pack':worn?.label ?? 'Selected / pinned')
    if(other) details(cards,k,other,ground?'Ground / candidate':hover && hover!==state.pin?'Hovered / candidate':'Selected / candidate',ground?story:undefined)
    const proposed = other ?? base
    if(proposed && proposed!=='linen') add(view,'div',compatibility(k,proposed),'compat')
    if(base && other && role(base)!==role(other)) {
      add(view,'p','Different roles · '+role(base)+' and '+role(other)+' have no shared comparison.','legend')
    } else if(base) metrics(view,base,other??undefined)
    else if(other) metrics(view,other)
  }

  function browse(id:string|null) {
    window.clearTimeout(timer)
    if(ground || lock() || hover===id) return
    hover=id
    preview()
  }

  function choose(id:string|null,index:number) {
    if(pending) return
    if(moving) {
      if(index>=0 && movePiece(k,moving,index)) {
        moving=null
        save()
        render()
      }
      return
    }
    if(!id || replacing&&!isPacked(id)) return
    if(replacing) replacement=id
    else state.pin=id
    render()
  }

  function socket(parent:HTMLElement,id:string|null,label:string,index=-1) {
    const cell = button(parent,'',()=>choose(id,index),'socket')
    cells.push(cell)
    const pinned=!!id && id===selected()
    const name=id?nameOf(id):'Empty'
    const favoriteMark=!!id && marked(id)
    const destination=moving && index>=0 && id!==moving
    cell.dataset.id=id??''
    cell.disabled=!!pending || (moving ? !destination : !id || replacing&&!isPacked(id))
    cell.tabIndex=-1
    cell.setAttribute('aria-pressed',String(pinned))
    cell.setAttribute('aria-label',[label,name,favoriteMark?'Favorite':'',pinned?'Pinned':'',destination?'Move here':''].join(' '))
    if(id) cell.innerHTML=icon(id)
    if(favoriteMark) add(cell,'span','★','star')
    if(pinned) add(cell,'span','◆','pin')
    if(destination) add(cell,'span',id?'Swap':'Here','destination')
    else add(cell,'small',label || (id?.includes(':')?name.split(' ')[0]:''))
    cell.onpointermove = event=>{
      const key=event.clientX+','+event.clientY
      if(key===lastPointer || dragging || event.pointerType==='touch') return
      pointerBrowsing=true
      lastPointer=key
      browse(id)
    }
    cell.onpointerleave = ()=>{
      if(!pointerBrowsing) return
      window.clearTimeout(timer)
      timer=window.setTimeout(()=>{if(view.isConnected) browse(null)},170)
    }
    cell.onfocus = ()=>{
      pointerBrowsing=false
      cells.forEach(c=>c.tabIndex=c===cell?0:-1)
      browse(id)
    }
    if(index<0 || filter!=='All' || ground || lock()) return
    cell.draggable=!!id
    cell.ondragstart=e=>{
      if(!id || !e.dataTransfer) return
      dragging=id
      e.dataTransfer.setData('text/plain',name)
      e.dataTransfer.effectAllowed='move'
    }
    cell.ondragover=e=>{
      if(!dragging || id===dragging) return
      e.preventDefault()
      cell.classList.add('drop-target')
    }
    cell.ondragleave=()=>cell.classList.remove('drop-target')
    cell.ondragend=()=>{dragging=null; cells.forEach(c=>c.classList.remove('drop-target'))}
    cell.ondrop=e=>{
      e.preventDefault()
      if(dragging && movePiece(k,dragging,index)) { save(); render() }
      dragging=null
    }
  }

  function controls() {
    const id=selected()
    const row=(text:string)=>add(actions,'div',text,'action-note')
    const act=(text:string,fn:()=>void,cls='')=>button(actions,text,fn,cls)
    function commit(ok:boolean, transfer=false) {
      if(!ok) { pending=null; render('Action unavailable. Nothing changed.'); return }
      save(transfer)
      pending=null
      if(ground && transfer) close()
      else render()
    }
    function take(out?:string, confirmation?:string) {
      if(!ground || !nearby() || !p.freeHands) {
        close()
        return
      }
      commit(collect(k,ground,out,confirmation),true)
    }
    function drop(out:string, confirmation?:string) {
      const point=dropSpot()
      commit(!!point && p.freeHands && discard(k,{...point,id:out},confirmation),true)
    }

    if(pending) {
      const out=pending
      const message=ground?'Replace favorite '+title(out)+' with '+title(ground)+' and leave '+title(out)+' on the ground?'
        :'Drop favorite '+title(out)+' here?'
      row(message)
      act('Cancel',()=>{pending=null; render()})
      act(ground?'Confirm replacement':'Confirm drop',()=>ground?take(out,out):drop(out,out),'danger')
    } else if(moving) {
      row('Moving '+title(moving)+' · Choose a backpack cell to move or swap.')
      act('Cancel move',()=>{moving=null; render()})
    } else if(ground) {
      if(!replacing) {
        const full=pack(k).length===capacity
        row(full?'Pack full · Choose a packed piece to exchange.':'Take '+title(ground)+' into the backpack. Ready gear stays in place.')
        if(full) act('Choose replacement',()=>{
          replacing=true
          filter='All'
          replacement=id && isPacked(id)?id:null
          render()
        })
        else act('Take into pack',()=>take())
      } else {
        if(id && isPacked(id)) {
          row(title(ground)+' → cell '+(grid(k).indexOf(id)+1)+' · '+title(id)+' → ground')
          act('Replace '+title(id),()=>{if(marked(id)){ pending=id; render() } else take(id)},'danger')
        } else row('Select the piece that will be left here.')
        act('Back to comparison',()=>{replacing=false; render()})
      }
    } else if(id) {
      const arm=weapon(id)
      const effect=arm && k.shield ? ' · As active weapon, '+(weapons[arm].two?'stows shield':'allows shield use') : ''
      row('Selected · '+nameOf(id)+effect)
      if(id==='linen') {
        row('Pouch · '+linenStacks(k).join(' + ')+' / '+k.capacity+' dressings')
        if(k.charges===2) act(k.splitLinen?'Stack dressings':'Split stack',()=>commit(groupLinen(k,!k.splitLinen)))
        if(p.freeHands && k.charges && !p.healing && p.health<maxHealth)
          act('Bind wound',()=>{if(p.bandage()) close()})
      } else if(k.overflow.includes(id)) {
        if(pack(k).length<capacity) act('Retrieve',()=>commit(retrieve(k,id)))
        else row('Make room in the pack first.')
      } else {
        act(marked(id)?'★ Unfavorite':'☆ Favorite',()=>commit(favorite(k,id)))
        if(isPacked(id)) act('Move',()=>{moving=id; filter='All'; render()})
        if(!p.freeHands) row('Finish the action and stand on safe ground.')
        else {
          const w=weapon(id)
          const equippedNow=k.ready.includes(id)||k.shield===id
          if(w) {
            for(const i of [0,1] as const) if(k.ready[i]!==id) {
              const old=k.ready[i]
              const suffix=old?(equippedNow?' · swap':' · pack '+title(old)):' · empty'
              act('Ready '+(i+1)+suffix,()=>commit(equip(k,id,i)))
            }
          } else if(!equippedNow) {
            act('Equip'+(k.shield?' · pack '+title(k.shield):''),()=>commit(equip(k,id)))
          }
          if(equippedNow && (!w || k.ready.every(Boolean))) {
            if(pack(k).length<capacity) act('Unequip to pack',()=>commit(unready(k,id)))
            else row('Unequipping needs a free backpack cell.')
          }
          if(!removable(k,id)) row('Keep your last usable weapon.')
          else if(dropSpot()) act('Drop',()=>{if(marked(id)){pending=id;render()}else drop(id)},'danger')
          else row('Move to clear permanent ground to drop.')
        }
      }
    }
    act(ground?'Leave on ground':'Return · I',close,'back')
  }

  function render(message='') {
    window.clearTimeout(timer)
    hover=null
    dragging=null
    cells=[]
    const id=state.pin
    if(id && id!=='linen' && !k.owned.includes(id) && !k.overflow.includes(id)) state.pin=null
    if(!k.overflow.length && filter==='Reserve') filter='All'
    root.innerHTML='<div class="satchel"><section class="bag"><header></header><nav></nav><div class="squares"></div><div class="sort"></div><div class="worn"></div><div class="loadout"></div></section><article><nav></nav><div class="readout" aria-live="polite"></div><footer></footer></article></div>'
    const get=(q:string)=>root.querySelector<HTMLElement>(q)!
    const header=get('header')
    add(header,'small','Backpack · '+pack(k).length+' / '+capacity)
    add(header,'span','Miloš  '+p.health+' / '+maxHealth)
    const tabs=get('.bag nav')
    for(const tab of ['All','Arms','Shields',...(k.overflow.length?['Reserve']:[])]) {
      const control=button(tabs,tab,()=>{filter=tab; render()},filter===tab?'lit':'')
      control.disabled=lock()||replacing
    }
    const list=filter==='Reserve'?k.overflow:grid(k)
    for(let i=0;i<Math.max(capacity,list.length);i++) {
      const piece=list[i]??null
      const visible=filter==='All'||filter==='Reserve'||piece && !!weapon(piece)===(filter==='Arms')
      socket(get('.squares'),visible?piece:null,'',filter==='Reserve'?-1:i)
    }
    const sort=get('.sort')
    if(!ground && !lock()) {
      add(sort,'small','Sort')
      for(const by of ['type','name'] as const)
        button(sort,by==='name'?'Name':'Type',()=>{sortPack(k,by); filter='All';save();render()})
    } else add(sort,'small',moving?'Choose destination':replacing?'Exchange · Backpack only':'Inspect · Select a baseline')
    const worn=get('.worn')
    const two=weapons[activeWeapon(k)].two
    const summary=get('.loadout')
    for(const i of [0,1] as const) {
      socket(worn,k.ready[i],(k.slot===i?'Active ':'Ready ')+(i+1))
      add(summary,'div',(k.slot===i?'Active ':'Ready ')+(i+1)+' · '+(k.ready[i]?title(k.ready[i]!):'Empty'))
    }
    socket(worn,k.shield,two&&k.shield?'Stowed':'Shield')
    socket(worn,'linen','H × '+linenStacks(k).join('+'))
    add(summary,'div','Shield · '+(k.shield?title(k.shield)+(two?' (stowed)':''):'Empty'))
    add(summary,'div','Linen · '+k.charges+' / '+k.capacity)

    article=get('article')
    view=get('.readout')
    view.tabIndex=0
    actions=get('footer')
    const nav=get('article nav')
    if(!replacing) {
      add(nav,'small','Compare')
      for(const mode of ['Pinned','Equipped'] as const) {
        button(nav,mode,()=>{state.mode=mode;render()},mode===state.mode?'lit':'').disabled=lock()
      }
      if(state.mode==='Equipped') for(const slot of [0,1] as const)
        button(nav,'Slot '+(slot+1),()=>{state.slot=slot;render()},slot===state.slot?'lit':'').disabled=lock()
      if(state.pin && !lock()) button(nav,'Clear pin',()=>{state.pin=null;render()})
    } else add(nav,'small','Pack full · Replace one piece')
    article.onpointerenter=()=>window.clearTimeout(timer)
    article.onpointerleave=()=>{if(pointerBrowsing) browse(null)}
    if(message) add(actions,'div',message,'action-note')
    controls()
    const first=cells.find(c=>c.dataset.id===selected() && !c.disabled)??cells.find(c=>!c.disabled)
    if(first) first.tabIndex=0
    const target=first??actions.querySelector('button')
    target?.focus({preventScroll:true})
    if(!hover) preview()
  }

  root.onkeydown=e=>{
    const target=e.target as HTMLButtonElement
    const index=cells.indexOf(target)
    if(index<0) return
    if(e.code==='KeyF' && !e.repeat && !ground && !lock() && k.owned.includes(target.dataset.id!)) {
      e.preventDefault()
      favorite(k,target.dataset.id!)
      save()
      render()
      targetFocus(target.dataset.id!)
      return
    }
    const steps:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}
    const step=steps[e.code]
    if(!step) return
    e.preventDefault()
    for(let i=index+step; i>=0&&i<cells.length; i+=step) {
      if(cells[i].disabled) continue
      cells[i].focus()
      return
    }
  }
  function targetFocus(id:string) {
    cells.find(c=>c.dataset.id===id)?.focus()
  }
  render()
}
