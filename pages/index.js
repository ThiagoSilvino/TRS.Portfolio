import {useState} from 'react'
import {Frame, work, plate} from '../components/Editorial'
import s from '../styles/Editorial.module.css'

export default function Home(){
  const [grid,setGrid]=useState(true)
  return <Frame title="Selected work">
    <div className={[s.intro,s.lead].join(" ")}>
      <h1>Thiago is an architectural designer <em>pairing creative intuition</em> with technical rigor.</h1>
      <img src="/editorial-study.png" width="1692" height="2018" tabIndex={0} alt="Warm-toned architectural sketch collage"/>
    </div>
    <section id="work" aria-labelledby="selection">
      <div className={s.bar}>
        <h2 id="selection">Selected work</h2>
        <div role="group" aria-label="Work layout">
          <button aria-pressed={grid} onClick={()=>setGrid(true)} data-label="Grid">Grid</button>
          <button aria-pressed={!grid} onClick={()=>setGrid(false)} data-label="Index">Index</button>
        </div>
      </div>
      <div className={grid?s.grid:s.list}>
        {work.map(([slug,name,n],i)=><a key={slug} href={'/work/'+slug}>
          <img src={plate(n)} alt=""/>
          <span>0{i+1}</span><strong>{name}</strong><small>Perkins&amp;Will · Plate {n}</small>
        </a>)}
      </div>
    </section>
  </Frame>
}
