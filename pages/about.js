import {Frame} from '../components/Editorial'
import s from '../styles/Editorial.module.css'

const sections = [
  ['Selected experience', [
    ['Allied Works Architecture', 'Architectural intern'],
    ['University of Florida', 'Graduate teaching assistant'],
    ['Thales LLC', 'Aircraft mechanic']
  ]],
  ['Education', [
    ['University of Central Florida', 'Bachelor of Design in Architecture'],
    ['University of Florida', 'Vicenza Institute of Architecture, Italy · Study abroad']
  ]]
]

export default function About(){
  return <Frame title="About">
    <article className={s.about}>
      <div>
        <h1>About</h1>
        <div>
          <img src="/Thiago_Silvino_SML_ABOUT.JPG" alt="Portrait of Thiago Rocha Silvino" tabIndex={0} width="240" height="300"/>
          <p>Thiago Rocha Silvino is an architectural designer and former aircraft technician. He brings a collaborative approach to design, pairing creative intuition with technical rigor.</p>
          <p>His work spans sports and recreation, science and technology, and civic design. His interests include evidence-based design, phenomenology, parametric modeling, and sustainability.</p>
        </div>
      </div>
      {sections.map(([heading,items])=><section key={heading}>
        <h2>{heading}</h2>
        <dl>{items.map(([name,detail])=><div key={name}><dt>{name}</dt><dd>{detail}</dd></div>)}</dl>
      </section>)}
      <footer><a href="/#work">Selected work →</a><a href="/readingroom">Reading Room →</a></footer>
    </article>
  </Frame>
}
