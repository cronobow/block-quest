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
const targets = [10,24,40]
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
function generate(config,random=Math.random){
  const {level,limits}=config
  const count=Math.min(targets[level],limits.reduce((a,b)=>a+b,0))
  if(!count)return null
  for(let attempt=0;attempt<20;attempt++){
    const moves=[], left=limits.slice()
    while(moves.length<count){
      const top=surface(moves), options=[]
      for(let i=0;i<left.length;i++)if(left[i]){
        const used=limits[i]-left[i]
        const bias=random()*6+used*.9+(i===6?3:0)
        for(let r=0;r<[1,2,4,2,4,4,1][i];r++){
          const {cells,w}=shapes[i][r]
          for(let x=0;x<=10-w;x++){
            const move=drop(top,i,r,x)
            if(!move)continue
            const gaps=top.slice(x,x+w).reduce((s,t,k)=>s+move.y+Math.min(...cells.filter(c=>c[0]===k).map(c=>c[1]))-t,0)
            const score=move.y+gaps*(level===0?20:4)+bias+random()*3
            options.push({score,move})
          }
        }
      }
      if(!options.length)break
      const {move}=options.reduce((a,b)=>a.score<b.score?a:b)
      moves.push(move)
      left[move.i]--
    }
    if(moves.length===count)return {...config,moves}
  }
  return null
}

// 第一次開啟展示一間小屋，與隨機題使用相同的直落規則。
function cottage(config){
  const moves=[]
  const plan=[
    [5,3,4],[5,1,4],[2,3,1],[2,1,2],[2,3,6],[2,1,7],
    [0,0,2],[0,0,6],[6,0,0],[6,0,9],[2,0,0],[2,1,8],
    [6,0,1],[6,0,8],[1,0,0],[1,0,5],[4,2,1],[4,2,6],
    [0,0,4],[4,2,2],[4,2,5],[2,3,3],[2,2,5],[0,0,4]
  ]
  for(const [i,r,x] of plan)moves.push(drop(surface(moves),i,r,x))
  return {...config,moves}
}

if(typeof module!=='undefined')module.exports={generate,shapes,drop,surface,kinds,targets,cottage}
