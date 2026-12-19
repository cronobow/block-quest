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
const levelHints = ['同色最多連 2 件，最多 8 件、6 層、1 件懸空','同色最多連 3 件，最多 14 件、10 層、3 件懸空','同色連 4 件以上，或件數、堆疊、懸空超過中等']
const defaultPalette=kinds.map(k=>k[1])
const moveColor=(m,palette)=>m.color||palette[m.i]

// 各色數量是參考值。優先取剩餘最多的顏色，用完後沿用該形狀的代表色。
function colorMoves(moves,palette,stock){
  if(!stock)return moves
  const left=stock.map(row=>({...row}))
  return moves.map(m=>{
    const row=left[m.i]
    let color=palette[m.i],best=0
    for(const key of Object.keys(colors))if(row[key]>best){
      color=key
      best=row[key]
    }
    if(best)row[color]--
    return {...m,color}
  })
}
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
// 共邊才算相連。以零件編號計數，避免同一件有多格接觸時重複計算。
function difficulty(moves,palette=defaultPalette){
  if(moves.length>14)return 2
  const board=new Map(), groups=moves.map((_,i)=>i)
  let gaps=0,height=0
  for(const [j,m] of moves.entries()){
    const cells=shapes[m.i][m.r].cells.map(([a,b])=>m.x+a+12*(m.y+b))
    // 列寬多留兩格，避免左右邊界相連。底邊任一格沒有支撐就算一次。
    if(cells.some(k=>k>=12&&!cells.includes(k-12)&&!board.has(k-12)))gaps++
    for(const k of cells){
      height=Math.max(height,1+Math.floor(k/12))
      for(const n of [k-1,k+1,k-12,k+12]){
        const other=board.get(n)
        if(other==null||moveColor(m,palette)!==moveColor(moves[other],palette))continue
        const group=groups[other]
        if(group!==j)for(let a=0;a<j;a++)if(groups[a]===group)groups[a]=j
      }
      board.set(k,j)
    }
  }
  const largest=Math.max(...groups.map(g=>groups.filter(v=>v===g).length))
  if(largest>3||gaps>3||height>10)return 2
  return moves.length<=8&&largest<=2&&gaps<=1&&height<=6?0:1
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
  return {theme,title,moves,counts,level:difficulty(moves)}
}))
const stockTotal=row=>Object.keys(colors).reduce((total,key)=>total+(row[key]||0),0)
function pieceLimits({limits,stock,exact,missing}){
  return kinds.map((k,i)=>Math.min(k[2]-(missing?.[i]??0),limits[i],exact?stockTotal(stock[i]):k[2]))
}
function matches({level,theme,palette=defaultPalette,stock,...config}){
  const limits=pieceLimits({...config,stock})
  return catalog.filter(p=>(!theme||p.theme===theme)&&p.counts.every((n,i)=>n<=limits[i]))
    .map(p=>{
      const moves=colorMoves(p.moves,palette,stock)
      return {...p,moves,level:difficulty(moves,palette)}
    }).filter(p=>level==null||p.level===level)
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
function createPuzzle(design,config){
  const {palette=defaultPalette,stock,exact=false}=config
  const limits=pieceLimits(config)
  if(design.counts.some((count,i)=>count>limits[i]))return null
  const {theme,title}=design
  const moves=colorMoves(design.moves,palette,stock)
  return {theme,title,moves,level:difficulty(moves,palette),palette:palette.slice(),
    exact,stock:stock?.map(row=>({...row})),limits}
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
if(typeof module!=='undefined')module.exports={generate,shapes,kinds,difficulty,catalog,matches,distinctDesigns,createPuzzle}
