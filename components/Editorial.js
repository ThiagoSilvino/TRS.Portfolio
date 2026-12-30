import {useEffect, useState} from 'react'
import {useRouter} from 'next/router'
import Head from 'next/head'
import s from '../styles/Editorial.module.css'

export const work = [
  ['manitoba','Manitoba Curling Center',3,'A curved silver volume rises above a recessed glass entrance. Low sunlight picks out the rim against the evening sky.',4,'Studies of the roof, approach and curved facade'],
  ['vanderbilt','Vanderbilt Athletics',8,'A diamond lattice wraps the glass frontage. From the plaza, the diagonal members frame glimpses of the structure behind them.',9,'Views of the entrance and landscaped paths'],
  ['mines','South Dakota School of Mines',11,'Pink light washes across the projecting upper floor. The dark foreground extends the reflection of the illuminated entrance.',12,'Layered studies of the building in section'],
  ['gymnastics','USA Gymnastics',17,'A long glazed elevation faces the lawn. At dusk the horizontal edges of the floors remain visible through the illuminated facade.',16,'Aerial view and monochrome facade study']
]
export const plate = n => '/readingroom/selected/'+n+'.webp'
function Wordmark(){
  const [compact, setCompact] = useState(false)
  useEffect(()=>{
    const timer = setTimeout(()=>setCompact(true), 1200)
    return ()=>clearTimeout(timer)
  }, [])
  return <a className={s.wordmark} data-compact={compact} href="/" aria-label="Thiago Rocha Silvino">
    Thiago{" "}<div className={s.middle}><b>Rocha{" "}</b></div>Silvino
  </a>
}

const navigation = [['Work','/#work'],['About','/about'],['Reading Room','/readingroom'],['Tools','/toolindex']]

export function Frame({title,children}){
  const {pathname} = useRouter()
  const active = pathname === '/about' ? '/about' : '/#work'
  useEffect(()=>{
    const root = document.documentElement
    const prior = root.getAttribute('lang')
    root.lang = 'en'
    return ()=> prior === null ? root.removeAttribute('lang') : root.setAttribute('lang', prior)
  }, [])
  return <div className={s.paper} lang="en">
    <Head><title>{title} — Thiago Silvino</title></Head>
    <header>
      <Wordmark/>
      <nav aria-label="Main">
        {navigation.map(([label,href])=>
          <a key={href} href={href} data-label={label}
            aria-current={active === href ? (href === '/about' ? 'page' : 'location') : undefined}>
            {label}
          </a>)}
      </nav>
    </header>
    <main>{children}</main>
    <footer className={s.contact}>
      <div>2027@thiagosilvino</div>
      <div>
        <a href="mailto:tsilvino@ufl.edu">Email</a>
        <span title="Social profile pending confirmation">Social</span>
      </div>
    </footer>
  </div>
}
