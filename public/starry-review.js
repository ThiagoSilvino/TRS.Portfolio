;(()=>{
const key=location.hash.match(/^#review=([a-f0-9]{64})$/)?.[1]
const fields=['limit','space','density','grid','context','lines']
const targets=[...document.querySelectorAll('header, #intro,main h2,main label,main small,main section>p,canvas,footer,aside,main section,main')]
document.body.insertAdjacentHTML('beforeend',`
<style>
#review{border-top:1px solid;padding:0 0 70px}
#review h2{border:0;margin:0;padding:0}
#review button,#composer button,#tip button{padding:8px 12px;font-size:14px}
#review article{border-top:1px solid #bbb;padding:20px 0;scroll-margin:20vh;overflow-wrap:anywhere}
#review article:focus{outline:0;background:#f7eedc}
#review article p{color:#181c20;font-size:16px;white-space:pre-wrap;margin:10px 0 14px}
#review blockquote{border-left:2px solid #d49b49;padding-left:18px;margin:18px}
#review .row{flex-wrap:wrap;margin:20px 0}
#review button+button{margin-left:6px}
#composer{background:#faf9f5;width:min(420px,94vw);border:1px solid;padding:22px}
#composer::backdrop{background:#18243050}
#composer input,#composer textarea{font:inherit;width:100%;margin:6px 0;padding:10px;cursor:text;border:1px solid #999}
.pin{position:absolute;transform:translate(-50%,-100%);padding:0;min-width:26px;height:26px;background:#a65109;color:white;border-radius:16px 16px 16px 2px;border:2px solid white;font:bold 12px Arial;z-index:5;box-shadow:0 1px 5px #0003}
.pin:hover,.pin:focus{z-index:8}
.pin:is(:hover,:focus):after{content:attr(data-preview);position:absolute;left:var(--shift);bottom:30px;background:#192421;color:white;width:190px;padding:10px;white-space:normal;overflow-wrap:anywhere;text-align:left;font:14px/1.4 Arial}
body.placing :is(header,main,footer,aside),body.placing :is(header,main,footer,aside) *{cursor:crosshair!important}
#tip{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);padding:10px;background:#182522;color:white;z-index:10;width:max-content;max-width:96vw}
#tip button{color:white}
</style>
<div id="review" hidden><div class="row"><h2>03　Design review</h2><div><button id="togglePins">Hide pins</button><button id="addNote">＋ Add comment</button></div></div>
<p>Public discussion · Names are self-reported. Please omit confidential project information.</p>
<p id="message" role="status"></p><div id="threads"></div><details id="done"><summary>Resolved</summary><div id="archive"></div></details></div>
<div id="tip" hidden>Choose a point or control　<button id="cancelPin">Cancel</button></div>
<dialog id="composer"><form id="noteForm"><b id="heading"></b>
<label>Your name<input id="author" required maxlength="60" autocomplete="name"></label>
<label>Public comment<textarea id="note" required rows="4" maxlength="1500"></textarea></label>
<p id="problem" role="alert"></p><div class="row"><button type="button" id="discard">Cancel</button><button id="submitNote">Post publicly</button></div></form></dialog>`)
let rows=[],pins=[],hidden=false,placing=false,draft,busy=false,ready=false
const capture=()=>[rotation,elevation,...fields.map(id=>+($(id).type==='checkbox'?$(id).checked:$(id).value))]
function position(a){
 const el=targets[a.element],r=el.getBoundingClientRect()
 if(a.rank){
  const hit=hits.find((h,i)=>h[1][6]===a.rank&&i%2===Number(a.plan))
  if(!hit)return null
  return [r.left+r.width/2+scale*hit[0][0],r.top+r.height/2+scale*(hit[0][1]-offset)]
 }
 return [r.left+r.width*a.x,r.top+r.height*a.y]
}
window.placePins=()=>{
 const used=[]
 for(const [pin,t] of pins){
  const pos=position(t.anchor)
  pin.hidden=hidden||placing||!pos
  if(pin.hidden)continue
  let x=Math.max(17,Math.min(innerWidth-18,pos[0])),y=Math.max(32,pos[1]+scrollY)
  while(used.some(([u,v])=>Math.abs(x-u)<26&&Math.abs(y-v)<26))y+=27
  used.push([x,y]);pin.style.left=x+'px';pin.style.top=y+'px'
  pin.style.setProperty('--shift',Math.min(-92,innerWidth-x-210)+Math.max(0,110-x)+'px')
 }
}
function locate(t){
 stopFlight()
 rotation=t.view[0]%360;elevation=clampPitch(t.view[1])
 fields.forEach((id,i)=>{const el=$(id);if(el.type==='checkbox')el.checked=!!t.view[i+2];else el.value=t.view[i+2]})
 if(t.anchor.rank)focusName=data.stars[t.anchor.rank-1]?.[5]
 hidden=false;$('togglePins').textContent='Hide pins';update()
 targets[t.anchor.element].scrollIntoView({block:'center',behavior:'smooth'})
}
function openForm(payload){
 draft=payload;$('heading').textContent=payload.id?'Reply to #'+payload.id:'New pin · '+label(payload.anchor)
 $('problem').textContent='';$('note').value='';$('composer').showModal()
}
function label(a){return a.rank?(data?.stars[a.rank-1]?.[5]||'Point')+(a.plan?' · Ceiling':' · Sky'):targets[a.element]===canvas?'Diagram':targets[a.element].textContent.trim().slice(0,32)}
function add(parent,tag,text,fn){
 const el=document.createElement(tag);el.textContent=text;if(fn)el.onclick=fn;parent.append(el);return el
}
function render(){
 $('review').hidden=false
 $('threads').replaceChildren();$('archive').replaceChildren()
 pins.forEach(([p])=>p.remove());pins=[]
 $('done').hidden=!rows.some(t=>t.done)
 $('message').textContent=rows.some(t=>!t.done)?'':'No open comments. Add a pin to start a discussion.'
 for(const t of rows){
  const article=add($(t.done?'archive':'threads'),'article','');article.tabIndex=-1
  function entry(parent,n,prefix){
   add(parent,'b',prefix+n.name);add(parent,'small','　'+new Date(n.time).toLocaleString());add(parent,'p',n.text)
  }
  add(article,'p','#'+t.id+'　'+label(t.anchor))
  entry(article,t,'')
  for(const r of t.replies)entry(add(article,'blockquote',''),r,'↳ ')
  add(article,'button','Locate',()=>locate(t))
  if(!t.done)add(article,'button','Reply',()=>openForm({action:'reply',id:t.id}))
  if(key)add(article,'button',t.done?'Reopen':'Resolve',()=>send({action:t.done?'reopen':'resolve',id:t.id}))
  if(t.done)continue
  const pin=add(document.body,'button',String(t.id),()=>{article.focus({preventScroll:true});article.scrollIntoView({block:'center',behavior:'smooth'})})
  pin.className='pin';pin.dataset.preview=t.name+' · '+t.text.slice(0,110);pin.setAttribute('aria-label','Comment '+t.id+' '+pin.dataset.preview)
  pins.push([pin,t])
 }
 placePins()
}
async function send(body){
 if(busy){if(body)$('problem').textContent='Refreshing comments. Please retry.';return}
 busy=true;$('submitNote').disabled=true
 try{
  const r=await fetch('/api/starry-review',{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(body),cache:'no-store'})
  if(!r.ok)throw Error(r.status===429?'Please wait a minute before posting again.':r.status===409?'Another comment arrived. Try posting again.':'Discussion unavailable. Please retry.')
  const next=await r.json()
  if(body||!ready||JSON.stringify(next)!==JSON.stringify(rows)){rows=next;ready=true;render()}
  if(body){$('composer').close();$('message').textContent='Discussion updated.'}
 }catch(e){
  if($('composer').open)$('problem').textContent=e.message
  else if(ready||key){$('review').hidden=false;$('message').textContent=e.message}
 }finally{busy=false;$('submitNote').disabled=false}
}
function mode(v){placing=v;$('tip').hidden=!v;document.body.classList.toggle('placing',v);placePins()}
$('addNote').onclick=()=>{if(!ready)return;stopFlight();mode(true);canvas.scrollIntoView({block:'center',behavior:'smooth'})}
$('cancelPin').onclick=()=>mode(false)
$('togglePins').onclick=()=>{hidden=!hidden;$('togglePins').textContent=hidden?'Show pins':'Hide pins';placePins()}
$('discard').onclick=()=>$('composer').close()
$('noteForm').onsubmit=e=>{e.preventDefault();if(!$('author').value.trim()||!$('note').value.trim())return;send({...draft,name:$('author').value,text:$('note').value})}
document.addEventListener('keydown',e=>{if(e.key==='Escape')mode(false)})
document.addEventListener('pointerdown',e=>{if(placing&&e.target===canvas)e.stopPropagation()},true)
document.addEventListener('click',e=>{
 if(!placing||e.target.closest('#tip'))return
 e.preventDefault();e.stopPropagation()
 const el=e.target.closest('header,#intro,main h2,main label,main small,main section>p,canvas,footer,aside,main section,main')
 if(!el)return
 const r=el.getBoundingClientRect(),clamp=n=>Math.max(0,Math.min(1,n))
 const anchor={element:targets.indexOf(el),x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}
 if(el===canvas){
  let best=15
  hits.forEach(([[x,y],s],i)=>{
   const d=Math.hypot(e.clientX-r.left-r.width/2-x*scale,e.clientY-r.top-r.height/2-(y-offset)*scale)
   if(d<best){best=d;anchor.rank=s[6];anchor.plan=!!(i%2)}
  })
 }
 mode(false);openForm({action:'add',anchor,view:capture()})
},true)
new ResizeObserver(()=>placePins()).observe(document.body)
send();setInterval(()=>{if(ready&&!document.hidden&&!placing&&!$('composer').open)send()},30000)
})()
