const kinds = [
  ['正方形','blue',9,'11/11'],
  ['長條形','red',9,'11111'],
  ['小 L 形','yellow',9,'11/10'],
  ['Z 形','green',9,'10/11/01'],
  ['T 形','red',9,'111/010'],
  ['大 L 形','purple',9,'100/111'],
  ['單格','blue',24,'1']
]
const colors = {blue:'#398bfa',red:'#ff5357',yellow:'#ffbf17',green:'#38c884',purple:'#9862ed'}
const levels = ['簡單','中等','困難']
const targets = [10,19,40]
const shapes = kinds.map(([, , ,pattern])=>{
  let cells=pattern.split('/').reverse().flatMap((row,y)=>[...row].flatMap((c,x)=>c==='1'?[[x,y]]:[]))
  return Array.from({length:4},()=>{
    const w=1+Math.max(...cells.map(c=>c[0])), h=1+Math.max(...cells.map(c=>c[1]))
    const shape={cells,w,h}
    cells=cells.map(([x,y])=>[y,w-1-x])
    return shape
  })
})
function surface(moves){
  const top=Array(10).fill(0)
  for(const {i,r,x,y} of moves) for(const [dx,dy] of shapes[i][r].cells)
    top[x+dx]=Math.max(top[x+dx],y+dy+1)
  return top
}
// 每一格都必須從上方直落，碰到任一欄的最高點就停。
function drop(top,i,r,x){
  const {cells,w,h}=shapes[i][r]
  if(x<0||x+w>10)return null
  const y=Math.max(...cells.map(([dx,dy])=>top[x+dx]-dy))
  return y+h<=18?{i,r,x,y}:null
}
// 同一輪廓可有多種解法。逐件重播，讓預覽、題庫和解答共用實際落點。
const designs=typeof module==='undefined'?patterns:require('./patterns')
const catalog=designs.flatMap(([theme,title,plans])=>plans.map(plan=>{
  const moves=[],counts=kinds.map(()=>0)
  for(const [i,r,x] of plan){
    const move=drop(surface(moves),i,r,x)
    if(!move||++counts[i]>kinds[i][2])throw Error('圖案超出棋盤或庫存：'+title)
    moves.push(move)
  }
  return {theme,title,moves,counts,level:targets.findIndex(t=>moves.length<=t)}
}))
function matches({limits,level,theme}){
  return catalog.filter(p=>(!theme||p.theme===theme)&&(level==null||p.level===level)
    &&p.counts.every((n,i)=>n<=limits[i]))
}
// 先篩選庫存與難度，再取每個圖案的首選拼法，避免多解圖案被重複抽中。
function distinctDesigns(config){
  const seen=new Set()
  return matches(config).filter(p=>{
    if(seen.has(p.title))return false
    seen.add(p.title)
    return true
  })
}
function createPuzzle(design,{palette,limits}){
  const {theme,title,moves,level}=design
  return {theme,title,moves,level,palette:palette.slice(),limits:limits.slice()}
}
function generate(config,previous,random=Math.random){
  const pool=distinctDesigns(config)
  if(!pool.length)return null
  const recent=Array.isArray(previous)?previous:[previous]
  const fresh=pool.filter(p=>!recent.includes(p.title))
  const choice=fresh.length?fresh[Math.floor(random()*fresh.length)]
    :pool.reduce((a,b)=>recent.indexOf(a.title)<recent.indexOf(b.title)?a:b)
  return createPuzzle(choice,config)
}
if(typeof module!=='undefined')module.exports={generate,shapes,kinds,targets,catalog,matches,distinctDesigns,createPuzzle}
