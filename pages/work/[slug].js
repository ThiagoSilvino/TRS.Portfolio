import {Frame, work, plate} from '../../components/Editorial'
import s from '../../styles/Editorial.module.css'

export const getStaticPaths=()=>({paths:work.map(([slug])=>({params:{slug}})),fallback:false})
export const getStaticProps=({params})=>({props:{index:work.findIndex(([slug])=>slug===params.slug)}})

export default function Study({index}){
  const [,name,n,text,m,caption]=work[index]
  const [slug,next]=work[(index+1)%work.length]
  return <Frame title={name}>
    <article className={s.study}>
      <div className={s.intro}>
        <div><small>0{index+1} / Perkins&amp;Will · Visualization</small><h1>{name}</h1></div>
        <p>{text}</p>
      </div>
      {[[n,'Exterior perspective'],[m,caption]].map(([page,label])=>
        <figure key={page}><img tabIndex={0} src={plate(page)} alt={name+' — '+label}/>
          <figcaption>Selected Works · Plate {page} &nbsp; / &nbsp; {label}</figcaption>
        </figure>)}
      <footer><a href="/#work">All work</a><a href={'/work/'+slug}>Next · {next} →</a></footer>
    </article>
  </Frame>
}
