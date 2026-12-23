import {forms,patterns,type Substance} from './forge'
import {plates,identity,pitch} from './plates'

const colors:Record<Substance,string>={
  steel:'#293e50',iron:'#362929',bronze:'#744723',cloth:'#184544',oak:'#482716',
  hide:'#3b241d',black:'#110e10',skin:'#b9754f',linen:'#ad9463',enamel:'#7a3834',edge:'#c0dde6'
}
const icons=new Map<string,string>()
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
// Inventory pictograms keep their original SVG outlines, independent of the 3D rig.
export function icon(item:string){
  const key=identity(item),id=forms[key]?key:'linen'
  const cached=icons.get(id)
  if(cached)return cached
  const a=plates[id]
  const width=Math.max(26,a.rows[0].length*pitch/a.rows.length*100)
  let svg='<svg aria-hidden="true" viewBox="-3 -3 '+(width+6)+' 106"><g transform="scale('+width/100+' 1)">'
  for(const r of forms[id]){
    svg+='<polygon points="'+r.outline.join(' ')+'" fill="'+colors[r.material]+'" stroke="#dfc191" stroke-width="1.6"/>'
    const motif=patterns[r.pattern]
    if(!motif)continue
    const xs=r.outline.filter((_,i)=>i%2===0),ys=r.outline.filter((_,i)=>i%2)
    const left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left
    const h=(Math.max(...ys)-top)/motif.rows.length
    const ink=r.material==='steel'||r.material==='edge'?'#dbf3ff':'#ffe5b1'
    const advance=Math.min(.84*w/motif.cols,.78*h*100/width)
    motif.rows.forEach((line,i)=>{
      const text=escape(line.trim())
      const center=left+w*(.5+(line.trimEnd().length-line.trimStart().length)/(2*motif.cols))
      if(text)svg+='<text x="'+center+'" y="'+(top+h*(i+.84))+'" text-anchor="middle" style="font:bold '+h+'px monospace;stroke:none;fill:'+ink+';white-space:pre" lengthAdjust="spacingAndGlyphs" textLength="'+(advance*line.trim().length)+'">'+text+'</text>'
    })
  }
  svg+='</g></svg>'
  icons.set(id,svg)
  return svg
}
export const inscriptions:Record<string,string>={
  'sword:vault':'V · Keep the arch', 'sword:march':'M · Hold the line',
  'sword:cistern':'~ · Below the tide','sword:petition':'P · Let them speak',
  'sword:lookout':'^ · Eyes above','hammer:archive':'SSS · Under seal',
  'hammer:crypt':'XXX · At rest','tower:warden':'W · Stand fast',
  'heater:foundry':'F · Out of fire','buckler:tender':'T · One stroke'
}
