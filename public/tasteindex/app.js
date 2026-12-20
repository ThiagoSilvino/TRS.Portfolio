const $=id=>document.getElementById(id);let items=[],selected=null,view="grid",collectionEpoch=0;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function options(id,values,title){const select=$(id),old=select.value;select.replaceChildren(new Option(title,''));[...new Set(values)].sort().forEach(x=>select.add(new Option(x,x)));if([...select.options].some(x=>x.value===old))select.value=old}
async function load(){try{$('refresh').disabled=true;const r=await fetch('/tasteindex/data/index.json',{cache:'no-cache'});if(!r.ok)throw Error('Collection unavailable');const data=await r.json();items=data.items.map(x=>({...x,projects:[]}));collectionEpoch++;gridLimit=100;visualLayouts.clear();graphLayoutCache.clear();VisualEngine.refresh();options('theme',items.flatMap(x=>x.themes),'All themes');$('errors').textContent='';$('connection-status').textContent=items.length.toLocaleString()+' references · public collection';render()}catch(e){console.error('Collection reload failed:',e);$('errors').textContent='The collection could not be loaded. Please try refreshing.';$('connection-status').textContent='Collection unavailable'}finally{$('refresh').disabled=false}}
let gridLimit=100;
function render(){const q=$('search').value.toLowerCase().trim(),p='',t=$('theme').value;const filtered=items.filter(x=>(!q||[x.title,x.source,...x.themes,...(x.aiContent?.subjects||[]).map(t=>t.name),...(x.aiContent?.ideas||[]).map(t=>t.name)].join(' ').toLowerCase().includes(q))&&(!t||x.themes.includes(t))&&(!p||(p==='Unassigned'?!x.projects.length:x.projects.includes(p))));if(view==='graph')renderGraph(filtered);else graphRecords=filtered;$('count').textContent=`${filtered.length} OF ${items.length} IMAGES`;$('empty').hidden=filtered.length>0;const grid=$('grid');grid.replaceChildren();filtered.slice(0,gridLimit).forEach(x=>{const c=el('button',undefined,'card');c.setAttribute('aria-label',`View ${x.title}`);const pic=el('div',undefined,'picture'),img=el('img');img.src=x.imageUrl;img.alt=x.title;img.loading='lazy';img.onerror=()=>{pic.replaceChildren(el('span','Image unavailable'))};pic.append(img);c.append(pic,el('h2',x.title),el('p',x.source||'Reference'));c.onclick=()=>detail(x);grid.append(c)});let more=$('load-more');if(!more){more=el('button','Show more images');more.id='load-more';grid.after(more);more.onclick=()=>{gridLimit+=100;render()}}more.hidden=view!=='grid'||filtered.length<=gridLimit;more.textContent=`Show more · ${Math.min(gridLimit,filtered.length)} of ${filtered.length} displayed`}
function detail(x){selected=x;showMaterialSuggestions(x);showContentSuggestions(x);$('draft-label').hidden=!x.aiDraft;$('hero').src=x.imageUrl;$('hero').alt=x.title;$('identity').textContent=x.id;$('title').textContent=x.title;$('tags').replaceChildren(...x.themes.map(t=>el('span',t)));const dl=$('provenance');dl.replaceChildren();if(x.source)dl.append(el('dt','Source / creator'),el('dd',x.source));if(x.url){try{const u=new URL(x.url);if(['https:','http:'].includes(u.protocol)){const a=el('a','View original source');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';const dd=el('dd');dd.append(a);dl.append(el('dt','Source link'),dd)}}catch{}}if(!$('detail').open)$('detail').showModal()}
$('close').onclick=()=>$('detail').close();$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});['search','theme'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>{gridLimit=100;render()}));$('refresh').onclick=load;load();

let graphFocus=null,graphRecords=[],graphBounds=[-600,-470,1200,940];
function neighborhood(records,focus){
 if(!focus)return records.filter(x=>x.themes.length||x.projects.length);
 if(focus.kind==='theme')return records.filter(x=>x.themes.includes(focus.value));
 if(focus.kind==='project')return records.filter(x=>x.projects.includes(focus.value));
 const seed=records.find(x=>x.id===focus.value);if(!seed)return [];
 const score=x=>x.themes.filter(t=>seed.themes.includes(t)).length+x.projects.filter(t=>seed.projects.includes(t)).length*2;
 return [seed,...records.filter(x=>x.id!==seed.id&&score(x)>0).sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id)).slice(0,18)];
}
const graphLayoutCache=new Map();
function graphData(records){
 const cacheKey=JSON.stringify(records.map(x=>[x.id,x.title,x.themes,x.projects]));
 if(graphLayoutCache.has(cacheKey))return graphLayoutCache.get(cacheKey);
 const groups=new Map(),edges=[],nodes=[];
 records.forEach((x,i)=>{nodes.push({id:'image:'+x.id,kind:'image',item:x,label:x.title,x:(i%6)*190-470,y:Math.floor(i/6)*190-200,vx:0,vy:0});for(const [kind,names] of [['theme',x.themes],['project',x.projects]])for(const name of new Set(names)){const id=kind+':'+name;if(!groups.has(id))groups.set(id,{id,kind,label:name,count:0});groups.get(id).count++;edges.push({from:'image:'+x.id,to:id})}});
 [...groups.values()].sort((a,b)=>a.id.localeCompare(b.id)).forEach((x,i)=>nodes.push({...x,x:(i%5)*170-340+31,y:Math.floor(i/5)*170-170+47,vx:0,vy:0}));
 const byId=new Map(nodes.map(n=>[n.id,n]));
 // Deterministic force layout: actual shared tags pull images together.
 for(let step=0;step<330;step++){
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];let dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)+Math.abs(dy)<.01){dx=.7;dy=.3}const d=Math.max(1,Math.hypot(dx,dy)),gap=(a.kind==='image'?91:69)+(b.kind==='image'?91:69),f=Math.min(16,4400/(d*d)+Math.max(0,gap-d)*.065);a.vx-=dx/d*f;a.vy-=dy/d*f;b.vx+=dx/d*f;b.vy+=dy/d*f}
  edges.forEach(e=>{const a=byId.get(e.from),b=byId.get(e.to),dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy)),f=(d-195)*.008;a.vx+=dx/d*f;a.vy+=dy/d*f;b.vx-=dx/d*f;b.vy-=dy/d*f});
  nodes.forEach(n=>{n.vx=(n.vx-n.x*.0007)*.72;n.vy=(n.vy-n.y*.0007)*.72;n.x+=n.vx;n.y+=n.vy});
 }
 const result={nodes,edges};if(graphLayoutCache.size>=8)graphLayoutCache.delete(graphLayoutCache.keys().next().value);graphLayoutCache.set(cacheKey,result);return result;
}
const NS='http://www.w3.org/2000/svg';let box=[-600,-470,1200,940],drag=null;
function svgEl(tag,attrs={}){const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);return n}
function updateBox(){$('graph').setAttribute('viewBox',box.join(' '))}
function fitGraph(nodes){if(!nodes.length){box=[-600,-470,1200,940];updateBox();return}const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y),left=Math.min(...xs)-150,top=Math.min(...ys)-125,w=Math.max(500,Math.max(...xs)-left+150),h=Math.max(400,Math.max(...ys)-top+125),width=Math.max(w,h*1200/940);graphBounds=[left-(width-w)/2,top-(width*940/1200-h)/2,width,width*940/1200];box=[...graphBounds];updateBox()}
function renderGraph(records){
 if($('graph-link-mode').value==='visual'){renderVisualGraph(records);return}++visualRun;$('tentative-control').hidden=true;
 graphRecords=records;const svg=$('graph');svg.replaceChildren();
 if(graphFocus&&graphFocus.kind==='image'&&!records.some(x=>x.id===graphFocus.value))graphFocus=null;
 const unthemed=records.filter(x=>!x.themes.length&&!x.projects.length);let visible=neighborhood(records,graphFocus);const total=visible.length;visible=sampleOverview(visible);
 $('graph-summary').textContent=graphFocus?`${visible.length} connected images${total>120?' · overview sample; narrow with filters':''}`:`${visible.length} mapped images${total>120?' · overview sample; narrow with filters':''} · ${unthemed.length} awaiting themes`;
 $('graph-back').hidden=!graphFocus;
 $('graph-pending').hidden=graphFocus!==null||!unthemed.length;
 $('pending-count').textContent=`${unthemed.length} images await themes. They remain in Grid and will join the map as themes are added.`;
 const preview=$('pending-previews');preview.replaceChildren();unthemed.slice(0,8).forEach(x=>{const b=el('button');b.setAttribute('aria-label','View '+x.title);const img=el('img');img.src=x.imageUrl;img.alt=x.title;img.loading='lazy';b.append(img);b.onclick=()=>detail(x);preview.append(b)});
 const seed=graphFocus?.kind==='image'?records.find(x=>x.id===graphFocus.value):null;
 $('graph-selection').hidden=!graphFocus;$('selection-title').textContent=seed?seed.title:graphFocus?graphFocus.value:'';$('selection-note').textContent=seed?'Connections are based on shared suggested themes.':graphFocus?'Images connected to this recorded theme or project.':'';$('selection-open').hidden=!seed;$('selection-open').onclick=()=>seed&&detail(seed);
 const {nodes,edges}=graphData(visible),map=new Map(nodes.map(n=>[n.id,n]));fitGraph(nodes);
 const lineLayer=svgEl('g'),hubLayer=svgEl('g'),nodeLayer=svgEl('g');svg.append(lineLayer,hubLayer,nodeLayer);
 edges.forEach(e=>{const a=map.get(e.from),b=map.get(e.to);lineLayer.append(svgEl('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:'graph-edge'}))});
 nodes.forEach(node=>{
 const g=svgEl('g',{class:'graph-node '+node.kind+(seed&&node.item?.id===seed.id?' selected':''),transform:`translate(${node.x} ${node.y})`,tabindex:'0',role:'button','aria-label':node.kind==='image'?'Explore connections for '+node.label:'Explore '+node.label});const title=svgEl('title');title.textContent=node.label;g.append(title);
 if(node.kind==='image'){g.append(svgEl('rect',{x:-53,y:-67,width:106,height:134,rx:4}));g.append(svgEl('image',{href:node.item.imageUrl,x:-49,y:-63,width:98,height:104,preserveAspectRatio:'xMidYMid meet'}));const text=svgEl('text',{x:0,y:56,'text-anchor':'middle'});text.textContent=node.label.length>22?node.label.slice(0,20)+'…':node.label;g.append(text)}else{g.append(svgEl('rect',{x:-75,y:-17,width:150,height:34,rx:17}));const text=svgEl('text',{x:0,y:4,'text-anchor':'middle'});text.textContent=node.label+' · '+node.count;g.append(text)}
 const activate=()=>{if(seed&&node.item?.id===seed.id){detail(seed);return}graphFocus={kind:node.kind,value:node.kind==='image'?node.item.id:node.label};renderGraph(graphRecords)};g.addEventListener('click',e=>{e.stopPropagation();activate()});g.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();activate()}});(node.kind==='image'?nodeLayer:hubLayer).append(g);
 });
}
function setView(next){view=next;if($('load-more'))$('load-more').hidden=next!=='grid'||graphRecords.length<=gridLimit;if(next==='graph')renderGraph(graphRecords);$('grid').hidden=next!=='grid';$('graph-panel').hidden=next!=='graph';$('grid-view').setAttribute('aria-pressed',String(next==='grid'));$('graph-view').setAttribute('aria-pressed',String(next==='graph'))}
$('grid-view').onclick=()=>setView('grid');$('graph-view').onclick=()=>setView('graph');$('graph-back').onclick=()=>{graphFocus=null;visualSeed=null;renderGraph(graphRecords)};$('pending-grid').onclick=()=>setView('grid');
function zoom(factor){const w=Math.max(300,Math.min(15000,box[2]*factor)),h=w*940/1200;box=[box[0]+(box[2]-w)/2,box[1]+(box[3]-h)/2,w,h];updateBox()}
$('zoom-in').onclick=()=>zoom(.8);$('zoom-out').onclick=()=>zoom(1.25);$('fit-graph').onclick=()=>{box=[...graphBounds];updateBox()};
$('graph').addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.1:1/1.1)},{passive:false});

const pointers=new Map();let pinch=null;
$('graph').addEventListener('pointerdown',e=>{
 if(e.target.closest('.graph-node'))return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});$('graph').setPointerCapture(e.pointerId);
 if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),box:[...box]};drag=null}
 else drag={x:e.clientX,y:e.clientY,box:[...box]};
});
$('graph').addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);if(distance<1)return;const w=Math.max(300,Math.min(15000,pinch.box[2]*pinch.distance/distance)),h=w*940/1200;box=[pinch.box[0]+(pinch.box[2]-w)/2,pinch.box[1]+(pinch.box[3]-h)/2,w,h];updateBox();return}
 if(!drag)return;const rect=$('graph').getBoundingClientRect(),scale=Math.max(drag.box[2]/rect.width,drag.box[3]/rect.height);box=[drag.box[0]-(e.clientX-drag.x)*scale,drag.box[1]-(e.clientY-drag.y)*scale,drag.box[2],drag.box[3]];updateBox();
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('graph').addEventListener(ev,e=>{pointers.delete(e.pointerId);pinch=null;drag=null});

let visualSeed=null,visualRun=0,visualLens='blend';
const lensNames={blend:'visual blend',color:'color',light:'light',composition:'composition',texture:'surface texture',material:'recorded material text',materialAI:'AI-suggested materials',subjectsAI:'AI subjects & semantic similarity',ideasAI:'suggested idea connections'};
function sampleOverview(records){if(records.length<=120)return records;return Array.from({length:120},(_,i)=>records[Math.floor(i*records.length/120)])}
function visualNetwork(records,features,lens,seed){
 let matchPool=records;
 const matches=x=>['subjectsAI','ideasAI'].includes(lens)?VisualEngine.semanticNearest(x,matchPool,lens,12):lens==='materialAI'?VisualEngine.aiMaterialNearest(x,matchPool,12,$('include-tentative').checked):lens==='material'?VisualEngine.materialNearest(x,matchPool,12):VisualEngine.nearest(x,matchPool,features,lens,12);
 const ranked=seed?matches(seed):[];const visible=seed?[seed,...ranked.map(x=>x.item)]:sampleOverview(records.filter(x=>lens==='subjectsAI'?VisualEngine.contentEmbedding(x):lens==='ideasAI'?VisualEngine.contentEmbedding(x)&&VisualEngine.ideaNames(x).length:lens==='materialAI'?VisualEngine.aiMaterialNames(x,$('include-tentative').checked).length:lens==='material'?VisualEngine.materials(x).length:features.has(x.id)));if(!seed)matchPool=visible;
 const nodes=visible.map((item,i)=>({id:'image:'+item.id,kind:'image',item,label:item.title,x:i%8*170-550,y:Math.floor(i/8)*170-300,vx:0,vy:0})),edges=[],pairs=new Set(),map=new Map(nodes.map(n=>[n.item.id,n]));
 for(const x of (seed?[seed]:visible))for(const match of matches(x).slice(0,seed?12:2)){const y=match.item;if(!map.has(y.id))continue;const key=[x.id,y.id].sort().join('|');if(pairs.has(key))continue;pairs.add(key);edges.push({from:'image:'+x.id,to:'image:'+y.id,distance:match.distance,tentative:!!match.tentative,shared:match.shared||[],interpretive:!!match.interpretive})}
 const byId=new Map(nodes.map(n=>[n.id,n]));
 for(let k=0;k<230;k++){
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];let dx=b.x-a.x,dy=b.y-a.y;if(!dx&&!dy)dx=.1;const d=Math.max(1,Math.hypot(dx,dy)),f=Math.min(18,4000/(d*d)+Math.max(0,170-d)*.075);a.vx-=dx/d*f;a.vy-=dy/d*f;b.vx+=dx/d*f;b.vy+=dy/d*f}
  for(const e of edges){const a=byId.get(e.from),b=byId.get(e.to),dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy)),f=(d-180)*.013;a.vx+=dx/d*f;a.vy+=dy/d*f;b.vx-=dx/d*f;b.vy-=dy/d*f}
  nodes.forEach(n=>{n.vx=(n.vx-n.x*.0004)*.7;n.vy=(n.vy-n.y*.0004)*.7;n.x+=n.vx;n.y+=n.vy})
 }
 return {nodes,edges,ranked};
}
const visualLayouts=new Map();
async function renderVisualGraph(records){
 graphRecords=records;const run=++visualRun,svg=$('graph');svg.replaceChildren();$('graph-pending').hidden=true;$('graph-back').hidden=!visualSeed;$('graph-selection').hidden=true;
 const lens=$('visual-lens').value;visualLens=lens;$('tentative-control').hidden=lens!=='materialAI';
 $('graph-summary').textContent=lens==='material'?'Reading recorded material text…':'Analyzing local images…';
 let errors=[];
 if(!['material','materialAI','subjectsAI','ideasAI'].includes(lens)){const result=await VisualEngine.prepare(items,(done,total)=>{if(run===visualRun)$('graph-summary').textContent=`Reading image pixels · ${done} / ${total}`});errors=result.errors}
 if(run!==visualRun||$('graph-link-mode').value!=='visual')return;
 const seed=records.find(x=>x.id===visualSeed)||null;if(!seed)visualSeed=null;
 const cacheKey=JSON.stringify([collectionEpoch,records.map(x=>x.id),lens,visualSeed,$('include-tentative').checked]);let network=visualLayouts.get(cacheKey);
 if(!network){network=visualNetwork(records,VisualEngine.features,lens,seed);if(visualLayouts.size>12)visualLayouts.delete(visualLayouts.keys().next().value);visualLayouts.set(cacheKey,network)}
 const {nodes,edges,ranked}=network;fitGraph(nodes);
 $('graph-summary').textContent=`${nodes.length} images${!seed&&records.length>120?" · overview of "+records.length+"; select an image to search all matches":""} · ${lensNames[lens]}${lens==='materialAI'?' · '+records.filter(x=>x.aiMaterials?.state==='suggested').length+' model agreement · '+records.filter(x=>x.aiMaterials?.state==='tentative').length+' tentative only · '+records.filter(x=>x.aiMaterials?.state==='unclear').length+' unclear':''}${errors.length?' · '+errors.length+' images could not be analyzed':''}`;
 $('graph-back').hidden=!seed;
 $('visual-explanation').textContent=lens==='subjectsAI'?'Connections use the local model’s image embeddings, not your titles or tags. Nearby images may share subjects, scenes or depicted activities. Neighbors are relative matches, not confidence scores.':lens==='ideasAI'?'Possible ideas suggested from image pixels and text visible in the image. These are interpretations, not verified arguments, transcripts or your own takeaways. Lines link shared suggested ideas.':lens==='materialAI'?'CLIP + SigLIP2 analyze the pixels and overlapping crops. Default links use two-model agreement; orange links use optional tentative candidates. Mineral surfaces groups stone, concrete, brick and ceramic when the exact type is uncertain. All results remain unreviewed.':lens==='material'?'Material text connections use recorded titles and themes, including AI drafts. Choose AI materials for the separate pixel-based material analysis.':`Computed from local image pixels, independently of theme tags. Lines connect nearest matches within the current filters; they are relative comparisons, not confidence scores. Text overlays and crops can influence results.`;
 if(!nodes.length)$('graph-summary').textContent=['subjectsAI','ideasAI'].includes(lens)?'No matching AI content analyses in this selection. Try another comparison mode.':lens==='materialAI'?'No AI material suggestions in this selection. Results may be unclear or awaiting analysis.':lens==='material'?'No recorded material descriptions in this selection.':'No images could be analyzed in this selection.';
 if(seed){$('graph-selection').hidden=false;$('selection-title').textContent=seed.title;$('selection-note').textContent=ranked.length?`Nearest matches by ${lensNames[lens]}. Select another image to follow its connections.`:'No matching images in this selection.';$('selection-open').hidden=false;$('selection-open').onclick=()=>detail(seed)}
 const lineLayer=svgEl('g'),nodeLayer=svgEl('g');svg.append(lineLayer,nodeLayer);const byId=new Map(nodes.map(n=>[n.id,n]));
 edges.forEach(e=>{const a=byId.get(e.from),b=byId.get(e.to),line=svgEl('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:'graph-edge visual-edge'+(['subjectsAI','ideasAI'].includes(lens)?' semantic-edge':'')+(e.interpretive?' idea-edge':'')+(e.tentative?' tentative-edge':'')});const tip=svgEl('title');tip.textContent=e.shared?.length?'Shared suggestions: '+e.shared.join(', '):'Relative image-embedding similarity';line.append(tip);lineLayer.append(line)});
 nodes.forEach(node=>{const g=svgEl('g',{class:'graph-node image'+(node.item.id===visualSeed?' selected':''),transform:`translate(${node.x} ${node.y})`,tabindex:0,role:'button','aria-label':'Explore '+node.label});const title=svgEl('title');title.textContent=node.label;g.append(title,svgEl('rect',{x:-53,y:-67,width:106,height:134,rx:4}),svgEl('image',{href:node.item.imageUrl,x:-49,y:-63,width:98,height:104,preserveAspectRatio:'xMidYMid meet'}));const text=svgEl('text',{x:0,y:56,'text-anchor':'middle'});text.textContent=node.label.length>22?node.label.slice(0,20)+'…':node.label;g.append(text);
 const activate=()=>{if(node.item.id===visualSeed){detail(node.item);return}visualSeed=node.item.id;renderVisualGraph(graphRecords)};g.onclick=activate;g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();activate()}};nodeLayer.append(g)});
}
$('graph-link-mode').onchange=()=>{$('visual-lens-label').hidden=$('graph-link-mode').value!=='visual';$('visual-explanation').hidden=$('graph-link-mode').value!=='visual';renderGraph(graphRecords)};
$('visual-lens').onchange=()=>renderGraph(graphRecords);$('include-tentative').onchange=()=>renderGraph(graphRecords);
$('find-visual').onclick=()=>{visualSeed=selected.id;$('detail').close();$('graph-link-mode').value='visual';$('visual-lens-label').hidden=false;$('visual-explanation').hidden=false;setView('graph')};

function showMaterialSuggestions(item){const info=item.aiMaterials,target=$('ai-material-tags');target.replaceChildren();for(const candidate of info?.suggestions||[]){const tag=el('span',candidate.name);tag.title='Two-model agreement; not verified'+(candidate.possibleTypes?.length?' · Possible types: '+candidate.possibleTypes.join(', '):'');target.append(tag)}for(const candidate of info?.tentativeSuggestions||[]){const tag=el('span',candidate.name+' · tentative','tentative-material');tag.title='Weaker candidate; excluded from graph unless Include tentative is enabled';target.append(tag)}$('ai-material-note').textContent=info?.state==='suggested'?'CLIP and SigLIP2 agree on these image-derived suggestions. They can still be wrong. Mineral surfaces is a broad family; exact substance is not established.':info?.state==='tentative'?'Only tentative candidates were found. They are not shown in the default material graph; enable Include tentative to explore.':info?.state==='unclear'?'Unclear — no sufficiently supported material suggestion. Color, light and texture connections remain available.':info?.state==='error'?'Analysis failed. Analysis is unavailable for this reference.':'No material analysis available for this reference.'}

function showContentSuggestions(item){const data=item.aiContent,subjects=$('ai-subject-tags'),ideas=$('ai-idea-tags');subjects.replaceChildren();ideas.replaceChildren();for(const value of data?.subjects||[])subjects.append(el('span',value.name));for(const value of data?.ideas||[]){const tag=el('span',value.name);tag.title=value.evidence==='visible text'?'Suggested from words visible in the image':'Suggested visual interpretation';ideas.append(tag)}$('ai-subject-note').textContent=data?.subjects?.length?'Model suggestions from image pixels; unreviewed.':'Subject unclear; semantic nearest neighbors may still be available.';$('ai-idea-note').textContent=data?.ideas?.length?'Possible connections, rather than personal takeaways. Evidence: '+[...new Set(data.ideas.map(x=>x.evidence))].join(' and ')+'. Video and carousel content were not analyzed.':'No sufficiently distinct idea suggested.'}
$('find-subjects').onclick=()=>{visualSeed=selected.id;$('detail').close();$('graph-link-mode').value='visual';$('visual-lens').value='subjectsAI';$('visual-lens-label').hidden=false;$('visual-explanation').hidden=false;setView('graph')};

window.addEventListener('pageshow',event=>{if(event.persisted)load()});window.addEventListener('online',()=>load());
