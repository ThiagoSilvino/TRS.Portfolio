import { Chess, validateFen } from 'chess.js'
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const base = 'https://thiagosilvino.com/experiments/ct-chess'
const labels = ['Thiago’s move', 'Chris’ move', 'White to move', 'Black to move', 'Checkmate', 'Draw', 'CT Chess']
const art = {
  chris: () => fs.readFileSync(path.join(process.cwd(), 'ct-art/chris.jpg')),
  thiago: () => fs.readFileSync(path.join(process.cwd(), 'ct-art/thiago.jpg'))
}
function position(id) {
  const game = new Chess()
  if (id === 'v1-start') return {game, label: 6}
  const match = /^v1-([ctg])-([a-h][1-8][a-h][1-8][qrbn]?)-([\w-]{20,168})$/.exec(id)
  if (!match) return
  const [,cast,uci,token] = match
  const fen = Buffer.from(token,'base64url').toString('utf8')
  if (Buffer.from(fen).toString('base64url') !== token ||
      !/^([prnbqkPRNBQK1-8]{1,8}\/){7}[prnbqkPRNBQK1-8]{1,8} [wb] (-|K?Q?k?q?) (-|[a-h][36]) \d{1,3} [1-9]\d{0,4}$/.test(fen) ||
      !validateFen(fen).ok) return
  game.load(fen)
  if (game.fen() !== fen || game.isGameOver()) return
  for (const color of ['w','b']) {
    const side=game.board().flat().filter(p=>p?.color===color)
    if (side.length>16 || side.filter(p=>p.type==='p').length>8) return
    if (color!==game.turn() && game.isAttacked(side.find(p=>p.type==='k').square, game.turn())) return
    const rank=color==='w'?'1':'8'
    for(const [key,file] of [['k','h'],['q','a']]){
      if(!game.getCastlingRights(color)[key]) continue
      const rook=game.get(file+rank),king=game.get('e'+rank)
      if(rook?.color!==color || rook.type!=='r'||king?.color!==color||king.type!=='k')return
    }
  }
  const ep=fen.split(' ')[3]
  if(ep!=='-'){
    const pawn=game.get(ep[0]+(ep[1]==='6'?'5':'4'))
    if(game.get(ep)||pawn?.type!=='p'||pawn.color===game.turn())return
  }
  const move=game.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]})
  if(move.lan!==uci)return
  const chrisMoved=(cast==='c')===(move.color==='w')
  const panel=cast==='g'?null:chrisMoved?'chris':'thiago'
  const label=game.isCheckmate()?4:game.isDraw()?5:panel?(chrisMoved?0:1):game.turn()==='w'?2:3
  return {game,move,panel,label}
}

// Transparent glyph atlas keeps PNG rendering independent of host fonts.
let marks
function sprites(){
  if(!marks){
    const sheet=fs.readFileSync(path.join(process.cwd(),'ct-art/marks.png'))
    marks=Promise.all(Array.from({length:19},(_,i)=>sharp(sheet).extract(i<12?
      {left:0,top:i*48,width:48,height:48}:{left:45,top:576+(i-12)*50,width:330,height:50}).png().toBuffer()))
  }
  return marks
}
async function render({game,move,panel,label}){
  const glyph=await sprites()
  const [x,y]=panel==='chris'?[432,118]:panel==='thiago'?[311,187]:[404,86]
  const layers=[],squares=['#f6eed5','#819a87','#ffad34','#13261f']
  const tiles=await Promise.all(squares.map((background,i)=>sharp({create:{
    width:i===3?330:48,height:i===3?50:48,channels:3,background}}).png().toBuffer()))
  game.board().flat().forEach((piece,i)=>{
    const col=i%8,row=Math.floor(i/8),square='abcdefgh'[col]+(8-row)
    const at={left:x+4+col*48,top:y+4+row*48}
    const hit=move&&(move.from===square||move.to===square)
    layers.push({...at,input:tiles[hit?2:(col+row)%2]})
    if(piece)layers.push({...at,input:glyph['kqrbnp'.indexOf(piece.type)+(piece.color==='w'?0:6)]})
  })
  const caption={left:x+31,top:y+392}
  layers.push({...caption,input:tiles[3]},{...caption,input:glyph[12+label]})
  const canvas=panel?sharp(art[panel]()):sharp({create:{width:1200,height:630,channels:3,background:'#20362f'}})
  return canvas.composite(layers).png().toBuffer()
}

export default async function handler(req,res){
  const raw=req.query.card
  if(!['HEAD','GET'].includes(req.method))return res.status(405).end()
  if(typeof raw!=='string'||raw.length>200||req.url.length>512||Object.keys(req.query).length!==1)return res.status(400).end()
  const png=raw.endsWith('.png'),id=png?raw.slice(0,-4):raw
  let data
  try{data=position(id)}catch{}
  if(!data)return res.status(400).end()
  res.setHeader('Cache-Control','public, max-age=86400, s-maxage=604800, immutable')
  res.setHeader('X-Robots-Tag','noindex')
  if(png){
    res.setHeader('Content-Type','image/png')
    return res.end(await render(data))
  }
  const url=base+'/s/'+id
  const title=data.move?'CT Chess · '+labels[data.label]:'CT Chess'
  const desc=data.move?(data.move.color==='w'?'White':'Black')+' · '+data.move.from+' → '+data.move.to+' ('+data.move.san+')':'Starting position'
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${desc}"><meta property="og:type" content="website">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${url}.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${title} · ${desc}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${desc}"><meta name="twitter:image" content="${url}.png">
<script>if(location.hash.startsWith('#v1='))location.replace('${base}'+location.hash)</script>
</head><body style="background:#f7f5ee;text-align:center"><h1>${title}</h1><img style="max-width:100%" src="${url}.png" alt="${desc}"><p>${desc}</p><a href="${base}">My board</a></body></html>`)
}
