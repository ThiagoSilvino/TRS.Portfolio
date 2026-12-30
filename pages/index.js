import {useState} from 'react'
import {Frame, work, plate} from '../components/Editorial'
import s from '../styles/Editorial.module.css'

const descriptions = {
  manitoba: 'A silver curve catches the last light above a glass entrance.',
  vanderbilt: 'A diamond lattice frames the view from the plaza.',
  mines: 'Pink light reflects across the forecourt at dusk.',
  gymnastics: 'A glazed facade glows across the lawn at dusk.'
}

export default function Home(){
  const [hovered,setHovered]=useState(null)
  const [focused,setFocused]=useState(null)
  const description=descriptions[hovered ?? focused]
  const [grid,setGrid]=useState(true)
  function changeLayout(next){
    setHovered(null)
    setFocused(null)
    setGrid(next)
  }
  return <Frame title="Selected work">
    <div className={[s.intro,s.lead].join(" ")}>
      <h1 aria-live="polite" aria-atomic="true">{description || <>Thiago is an architectural designer pairing <em>creative intuition</em> with technical rigor.</>}</h1>
      <img src="/editorial-study.png" width="1692" height="2018" tabIndex={0} alt="Warm-toned architectural sketch collage"/>
    </div>
    <section id="work" aria-labelledby="selection">
      <div className={s.bar}>
        <h2 id="selection">Selected work</h2>
        <div role="group" aria-label="Work layout">
          <button aria-pressed={grid} onClick={()=>changeLayout(true)} data-label="Grid">Grid</button>
          <button aria-pressed={!grid} onClick={()=>changeLayout(false)} data-label="Index">Index</button>
        </div>
      </div>
      <div key={grid ? "grid" : "index"} className={grid?s.grid:s.list}>
        {work.map(([slug,name,n],i)=><a key={slug}
          style={{'--order':i}}
          onPointerEnter={event=>{if(event.pointerType==='mouse') setHovered(slug)}}
          onPointerLeave={()=>setHovered(null)}
          onFocus={()=>{setHovered(null);setFocused(slug)}}
          onBlur={()=>setFocused(null)}
          href={'/work/'+slug}>
          <img src={plate(n)} alt=""/>
          <span>0{i+1}</span><strong>{name}</strong><small>Perkins&amp;Will · Plate {n}</small>
        </a>)}
      </div>
    </section>
  </Frame>
}
