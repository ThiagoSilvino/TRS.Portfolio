import {get,put} from '@vercel/blob'
import {createHash} from 'node:crypto'

export const config={api:{bodyParser:{sizeLimit:'12kb'},responseLimit:'3mb'}}
const file='starry-night/review-v1.json'
const digest='4e15eae90d3f1c83975a85f00f3b51141c9f72535e89a705747196e723d854c8'
const valid=(s,n)=>typeof s==='string' && s.trim() && s.length<=n
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
 const owner=token&&createHash('sha256').update(token).digest('hex')===digest
 if(!['GET','POST'].includes(req.method))return res.status(405).end()
 if(!process.env.BLOB_READ_WRITE_TOKEN)return res.status(503).end()
 try{
  const blob=await get(file,{access:'private',useCache:false})
  const rows=blob?await new Response(blob.stream).json():[]
  if(req.method==='GET')return res.json(JSON.parse(JSON.stringify(rows,(key,v)=>key==='stamp'?undefined:v)))
  const {action,id,name,text,anchor,view}=req.body||{}
  const row=rows.find(t=>t.id===id)
  if(action==='resolve'||action==='reopen'){
   if(!owner)return res.status(403).end()
   if(!row)return res.status(404).end()
   row.done=action==='resolve'
  }else{
   if(!valid(name,60)||!valid(text,1500))return res.status(400).end()
   if(!owner){
    if(req.headers.origin!=='https://thiagosilvino.com'||!req.headers['content-type']?.startsWith('application/json'))return res.status(403).end()
    const ip=req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress
    const stamp=createHash('sha256').update(process.env.BLOB_READ_WRITE_TOKEN+ip+Math.floor(Date.now()/86400000)).digest('hex')
    const recent=rows.flatMap(t=>[t,...t.replies]).filter(t=>t.stamp===stamp&&Date.now()-t.time<60000)
    if(recent.length>=6)return res.status(429).end()
    req.stamp=stamp
   }
   const note={stamp:req.stamp,name:name.trim(),text:text.trim(),time:Date.now()}
   if(action==='reply'&&row)row.replies.push(note)
   else if(action==='add'&&Array.isArray(view)&&view.length===8&&view.every(Number.isFinite)
    &&Number.isInteger(anchor?.element)&&anchor.element>=0&&anchor.element<100
    &&[anchor.x,anchor.y].every(n=>Number.isFinite(n)&&n>=0&&n<=1)
    &&(!anchor.rank||(Number.isInteger(anchor.rank)&&anchor.rank>0&&anchor.rank<=1513))){
    rows.push({...note,id:rows.length+1,anchor:{element:anchor.element,x:anchor.x,y:anchor.y,rank:anchor.rank,plan:!!anchor.plan},view,done:false,replies:[]})
   }else return res.status(400).end()
  }
  const body=JSON.stringify(rows)
  if(Buffer.byteLength(body)>2000000)return res.status(413).end()
  await put(file,body,{access:'private',contentType:'application/json',addRandomSuffix:false,
   ...(blob?{allowOverwrite:true,ifMatch:blob.blob.etag}:{allowOverwrite:false})})
  return res.json(JSON.parse(JSON.stringify(rows,(key,v)=>key==='stamp'?undefined:v)))
 }catch(err){return res.status(/Precondition|AlreadyExists/.test(err.name)?409:503).end()}
}
