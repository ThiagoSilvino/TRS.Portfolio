#!/usr/bin/env python3
"""Export an explicitly selected, read-only public collection. Never copies Morrow notes or credentials."""
import argparse,base64,hashlib,json,re
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import quote,urlsplit

def digest(raw):return 'sha256:'+hashlib.sha256(raw).hexdigest()
def pick(data,keys):return {k:data[k] for k in keys if k in data}
def main():
 p=argparse.ArgumentParser();p.add_argument('--index',required=True,type=Path);p.add_argument('--look',required=True,type=Path);p.add_argument('--vault',required=True,type=Path);p.add_argument('--exports',nargs='*',type=Path,default=[]);p.add_argument('--out',required=True,type=Path);a=p.parse_args()
 data=json.loads(a.index.read_text());assert not data.get('errors'),data.get('errors');items=data['items'];assert len({x['id'] for x in items})==len(items)
 a.out.mkdir(parents=True,exist_ok=True);(a.out/'media').mkdir(exist_ok=True);(a.out/'data').mkdir(exist_ok=True)
 wanted={x['id']:x for x in items};images={}
 for file in a.exports:
  for entry in json.loads(file.read_text()).get('items',[]):
   identity='IG-'+entry.get('code','');target=wanted.get(identity);thumb=entry.get('thumb','')
   if not target or not thumb.startswith('data:image/jpeg;base64,'):continue
   raw=base64.b64decode(thumb.split(',',1)[1],validate=True)
   if digest(raw)==target['imageVersion']:images[identity]=raw
 public=[];manifest=[];fallback=0
 for x in items:
  if not re.fullmatch(r'[A-Za-z0-9_-]+',x['id']):raise ValueError('Invalid image ID')
  source=(a.vault/x['file']).resolve()
  if not source.is_relative_to(a.vault.resolve()):raise ValueError('Image outside approved vault')
  raw=images.get(x['id'])
  if raw is None:raw=source.read_bytes();fallback+=1
  assert digest(raw)==x['imageVersion'],x['id']
  suffix=source.suffix.lower();assert suffix in ('.jpg','.jpeg','.png','.webp','.gif')
  relative='media/'+x['id']+suffix;(a.out/relative).write_bytes(raw)
  entry=pick(x,['id','title','themes','source','imageVersion','aiDraft']);entry['available']=True;entry['imageUrl']='/tasteindex/'+quote(relative,safe='/')
  url=x.get('url','');entry['url']=url if urlsplit(url).scheme in ('https','http') else ''
  entry['aiMaterials']=pick(x.get('aiMaterials',{}),['state','suggestions','tentativeSuggestions','profile','model','reviewed'])
  entry['aiContent']=pick(x.get('aiContent',{}),['state','subjects','ideas','embedding','model','reviewed'])
  public.append(entry);manifest.append({'path':relative,'bytes':len(raw),'version':x['imageVersion']})
 look=json.loads(a.look.read_text());features={}
 for x in items:
  f=look['entries'][x['id']];assert f['imageVersion']==x['imageVersion'];features[x['id']]=pick(f,['imageVersion','color','light','composition','texture','palette','mean'])
 exported={'schema':1,'generatedAt':datetime.now(timezone.utc).isoformat(),'items':public}
 text=json.dumps(exported,ensure_ascii=False,separators=(',',':'))
 for forbidden in ['/Users/','/var/folders/','Library/Application Support','index_access=','?access=','Resources/Personal Image Index','Journal nugget','"visibleText":','"nugget":','"record":','"file":','"projects":','"related":']:
  assert forbidden not in text,'Private content in public export: '+forbidden
 (a.out/'data/index.json').write_text(text)
 (a.out/'data/look.json').write_text(json.dumps({'schema':1,'entries':features},separators=(',',':')))
 (a.out/'data/manifest.json').write_text(json.dumps({'count':len(public),'images':manifest},separators=(',',':')))
 print(f'Exported {len(public)} references; {len(images)} source-export thumbnails and {fallback} original image files. Private notes, paths, project assignments, raw OCR and credentials excluded.')
if __name__=='__main__':main()
