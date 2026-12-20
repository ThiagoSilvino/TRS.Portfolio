/* Pixel descriptors, computed locally. No uploads or semantic material detector. */
(function(root){
 const norm=a=>{const sum=a.reduce((s,v)=>s+v,0)||1;return a.map(v=>Math.sqrt(v/sum))};
 function describe(rgba,w,h){
  const lum=[],hue=Array(28).fill(0),light=Array(12).fill(0),cells=Array.from({length:20},()=>[0,0,0,0]),edges=Array(20).fill(0),angles=Array(8).fill(0),fine=Array(12).fill(0);let satSum=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,r=rgba[i*4]/255,g=rgba[i*4+1]/255,b=rgba[i*4+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,s=max?delta/max:0,l=.2126*r+.7152*g+.0722*b;let hv=0;
   if(delta){if(max===r)hv=((g-b)/delta+6)%6;else if(max===g)hv=(b-r)/delta+2;else hv=(r-g)/delta+4;hv/=6}
   hue[s<.13?24+Math.min(3,Math.floor(l*4)):Math.min(23,Math.floor(hv*24))]+=s<.13?1:s;
   lum.push(l);satSum+=s;light[Math.min(11,Math.floor(l*12))]++;
   const c=cells[Math.min(4,Math.floor(y/h*5))*4+Math.min(3,Math.floor(x/w*4))];c[0]+=r;c[1]+=g;c[2]+=b;c[3]++;
  }
  const mean=lum.reduce((s,v)=>s+v,0)/lum.length,sd=Math.sqrt(lum.reduce((s,v)=>s+(v-mean)**2,0)/lum.length);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,dx=lum[i+1]-lum[i-1],dy=lum[i+w]-lum[i-w],mag=Math.hypot(dx,dy),cell=Math.min(4,Math.floor(y/h*5))*4+Math.min(3,Math.floor(x/w*4));edges[cell]+=mag;angles[Math.min(7,Math.floor((Math.atan2(dy,dx)+Math.PI)/(Math.PI*2)*8))]+=mag;fine[Math.min(11,Math.floor(mag/1.42*12))]++}
  const spatial=cells.map(c=>(.2126*c[0]+.7152*c[1]+.0722*c[2])/(c[3]||1));const color=norm(hue);const composition=[...spatial.map(v=>(v-mean)/(sd+.08)*.22),...norm(edges)];
  return {color:[...color,satSum/lum.length],light:[...norm(light),mean,sd*2],composition,texture:[...norm(angles),...norm(fine)],palette:cells.map(c=>c.slice(0,3).map(v=>Math.round(v/(c[3]||1)*255))),mean};
 }
 const distance=(a,b)=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/Math.max(1,a.length));
 function compare(a,b,lens='blend'){
  const d={color:distance(a.color,b.color),light:distance(a.light,b.light),composition:distance(a.composition,b.composition),texture:distance(a.texture,b.texture)};
  return {distance:lens==='blend'?d.color*.35+d.light*.2+d.composition*.3+d.texture*.15:d[lens],components:d};
 }
 function nearest(seed,records,features,lens='blend',limit=12){const a=features.get(seed.id);if(!a)return [];return records.filter(x=>x.id!==seed.id&&features.has(x.id)).map(item=>({item,...compare(a,features.get(item.id),lens)})).sort((a,b)=>a.distance-b.distance||a.item.id.localeCompare(b.item.id)).slice(0,limit)}
 function materials(item){const text=[item.title,...item.themes].join(' ');const rules=[['Wood',/\b(wood|timber)\b/i],['Concrete',/\bconcrete\b/i],['Stone',/\bstone\b/i],['Metal',/\b(metal|metallic|steel|bronze)\b/i],['Glass',/\bglass\b/i],['Brick / terracotta',/\b(brick|terracotta)\b/i],['Fabric',/\b(fabric|textile)\b/i],['Planting',/\b(grass|plants|planted|foliage)\b/i]];return rules.filter(([,rule])=>rule.test(text)).map(([name])=>name)}
 function materialNearest(seed,records,limit=12){const tags=materials(seed);if(!tags.length)return [];return records.filter(x=>x.id!==seed.id).map(item=>{const shared=materials(item).filter(x=>tags.includes(x));return {item,shared,distance:1-shared.length/Math.max(1,new Set([...tags,...materials(item)]).size)}}).filter(x=>x.shared.length).sort((a,b)=>a.distance-b.distance||a.item.id.localeCompare(b.item.id)).slice(0,limit)}
 function aiMaterialNames(item,includeTentative=false){const a=item.aiMaterials;if(!a)return [];return [...new Set([...(a.suggestions||[]).map(x=>x.name),...(includeTentative?(a.tentativeSuggestions||[]).map(x=>x.name):[])])]}
 function aiMaterialNearest(seed,records,limit=12,includeTentative=false){const names=aiMaterialNames(seed,includeTentative);if(!names.length)return [];const a=seed.aiMaterials.profile;return records.filter(x=>x.id!==seed.id).map(item=>{const shared=aiMaterialNames(item,includeTentative).filter(x=>names.includes(x));const b=item.aiMaterials?.profile;const distanceValue=Array.isArray(a)&&Array.isArray(b)&&a.length===b.length?distance(a,b):1;const accepted=new Set((seed.aiMaterials?.suggestions||[]).map(x=>x.name)),other=new Set((item.aiMaterials?.suggestions||[]).map(x=>x.name));const tentative=shared.some(x=>!accepted.has(x)||!other.has(x));return {item,shared,tentative,distance:distanceValue+(1-shared.length/Math.max(1,new Set([...names,...aiMaterialNames(item,includeTentative)]).size))*.15}}).filter(x=>x.shared.length).sort((a,b)=>a.distance-b.distance||a.item.id.localeCompare(b.item.id)).slice(0,limit)}
 function contentEmbedding(item){return Array.isArray(item.aiContent?.embedding)&&item.aiContent.embedding.length>0?item.aiContent.embedding:null}
 function semanticDistance(a,b){const ea=contentEmbedding(a),eb=contentEmbedding(b);if(!ea||!eb||ea.length!==eb.length)return null;let dot=0,aa=0,bb=0;for(let i=0;i<ea.length;i++){dot+=ea[i]*eb[i];aa+=ea[i]*ea[i];bb+=eb[i]*eb[i]}return aa&&bb?1-Math.max(-1,Math.min(1,dot/Math.sqrt(aa*bb))):null}
 function ideaNames(item){return (item.aiContent?.ideas||[]).map(x=>x.name)}
 function semanticNearest(seed,records,lens='subjectsAI',limit=12){const names=ideaNames(seed);return records.filter(x=>x.id!==seed.id).map(item=>{const d=semanticDistance(seed,item),shared=ideaNames(item).filter(x=>names.includes(x));return {item,shared,distance:d===null?null:d+(lens==='ideasAI'?(1-shared.length/Math.max(1,new Set([...names,...ideaNames(item)]).size))*.2:0),interpretive:lens==='ideasAI'}}).filter(x=>x.distance!==null&&(lens!=='ideasAI'||x.shared.length)).sort((a,b)=>a.distance-b.distance||a.item.id.localeCompare(b.item.id)).slice(0,limit)}
 const features=new Map(),versions=new Map();let building=null;
 let precomputed=null;
 async function prepare(records,progress){
  if(!precomputed){precomputed=fetch('/tasteindex/data/look.json').then(r=>{if(!r.ok)throw Error('Pixel cache unavailable');return r.json()}).then(data=>{for(const [id,value]of Object.entries(data.entries||{})){features.set(id,value);versions.set(id,value.imageVersion)}}).catch(()=>{});}await precomputed;
  if(building){await building;return prepare(records,progress)}
  const pending=records.filter(x=>x.available&&versions.get(x.id)!==String(x.imageVersion||x.file));let done=0;const errors=[];
  building=(async()=>{let cursor=0;await Promise.all(Array.from({length:3},async()=>{while(cursor<pending.length){const item=pending[cursor++];try{const img=new Image();img.src=item.imageUrl+'?v='+encodeURIComponent(item.imageVersion||'1');await img.decode();const canvas=document.createElement('canvas');canvas.width=48;canvas.height=60;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#ffffff';ctx.fillRect(0,0,48,60);ctx.drawImage(img,0,0,48,60);features.set(item.id,describe(ctx.getImageData(0,0,48,60).data,48,60));versions.set(item.id,String(item.imageVersion||item.file))}catch{features.delete(item.id);versions.delete(item.id);errors.push(item.id)}done++;if(progress)progress(done,pending.length)}}));})();
  try{await building}finally{building=null}return {features,errors};
 }
 const api={refresh:()=>{precomputed=null},describe,compare,nearest,materials,materialNearest,aiMaterialNames,aiMaterialNearest,contentEmbedding,semanticDistance,ideaNames,semanticNearest,prepare,features};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VisualEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
