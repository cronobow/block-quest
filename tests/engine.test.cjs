const test=require('node:test')
const assert=require('node:assert/strict')
const {generate,shapes,kinds,targets,catalog,matches}=require('../engine')
let seed=123
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
function verify({moves,level,limits}){
  assert.equal(level,targets.findIndex(t=>moves.length<=t))
  assert.ok(moves.length>0)
  const remaining=limits.slice(), board=new Set()
  for(const {i,r,x,y} of moves){
    assert.ok(--remaining[i]>=0)
    const cells=shapes[i][r].cells.map(([a,b])=>[x+a,y+b])
    for(const [a,b] of cells){
      assert.ok(a>=0&&a<10&&b>=0&&b<18)
      for(let row=b;row<18;row++)assert.ok(!board.has(row*10+a))
    }
    assert.ok(cells.some(([a,b])=>b===0||board.has((b-1)*10+a)))
    cells.forEach(([a,b])=>board.add(b*10+a))
  }
}
test('七種零件與四個旋轉方向',()=>{
  assert.deepEqual(shapes.map(s=>s[0].cells.length),[4,5,3,4,4,4,1])
  for(const rotations of shapes)for(const {cells,w,h} of rotations){
    assert.equal(new Set(cells.map(String)).size,cells.length)
    assert.ok(cells.every(([x,y])=>x>=0&&x<w&&y>=0&&y<h))
  }
})
const defaults={limits:kinds.map(k=>k[2]),palette:kinds.map(k=>k[1])}
test('所有圖案都能直落，所有主題都有三種難度',()=>{
  assert.ok(new Set(catalog.map(p=>p.title)).size>=40)
  for(const p of catalog){
    verify({...p,...defaults})
    if(p.theme==='寶可夢')assert.match(p.title,/^皮卡丘/)
    assert.deepEqual(p.counts,kinds.map((_,i)=>p.moves.filter(m=>m.i===i).length))
  }
  for(const theme of new Set(catalog.map(p=>p.theme)))for(let level=0;level<3;level++){
    const config={theme,level,...defaults}
    const first=generate(config,null,random)
    assert.equal(first.theme,theme)
    assert.equal(first.level,level)
    if(matches(config).some(p=>p.title!==first.title))assert.notEqual(generate(config,first.title,random).title,first.title)
  }
})
test('禁用或限量時保留符合庫存的圖案，沒有符合的拼法就停止',()=>{
  for(let level=0;level<3;level++){
    for(let n=0;n<120;n++){
      const limits=kinds.map((k,i)=>n<30?(i===6?n%2*3:k[2]):Math.floor(random()*(k[2]+1)))
      const p=generate({...defaults,level,limits},null,random)
      if(p)verify(p)
      else assert.ok(!catalog.some(d=>d.level===level&&d.counts.every((v,i)=>v<=limits[i])))
    }
    assert.equal(generate({...defaults,level,limits:kinds.map(()=>0)}),null)
  }
  const config={...defaults,level:0,limits:[0,0,0,0,0,0,3]}
  assert.equal(generate(config).title,'小階梯')
  assert.equal(generate({...config,theme:'動物'}),null)
})
test('皮卡丘標準版的耳尖、雙眼、鼻子與臉頰，及無單格版限制',()=>{
  const config={...defaults,theme:'寶可夢',level:1}
  const face=matches(config).find(p=>p.title==='皮卡丘')
  assert.deepEqual(face.counts,[0,0,8,0,3,0,7])
  const rows=Array.from({length:8},()=>Array(10).fill('.'))
  for(const {i,r,x,y} of face.moves)for(const [dx,dy] of shapes[i][r].cells)
    rows[7-y-dy][x+dx]=defaults.palette[i][0]
  assert.deepEqual(rows.map(row=>row.join('')),[
    'b.......b.','yy.....yy.','.y.....y..','.yyyyyyy..',
    '.ybyyyby..','.ryybyyr..','.rryryrr..','.rbrrrbr..'
  ])
  const limits=defaults.limits.slice()
  limits[6]=0
  const alternative=generate({...config,limits})
  assert.equal(alternative.title,'皮卡丘・無單格版')
  assert.equal(alternative.moves.length,13)
  verify(alternative)
})
test('四個世界各有十張獨立圖案，原廠庫存均能過關',()=>{
  const worlds=require('../worlds')
  assert.equal(worlds.length,4)
  assert.equal(new Set(worlds.flatMap(w=>w.titles)).size,40)
  for(const {titles} of worlds){
    assert.equal(titles.length,10)
    for(const title of titles){
      const p=matches(defaults).find(p=>p.title===title)
      assert.ok(p,title)
      verify({...p,...defaults})
    }
  }
})
