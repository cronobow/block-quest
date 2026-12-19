const test=require('node:test')
const assert=require('node:assert/strict')
const {generate,shapes,kinds,targets,catalog,matches,distinctDesigns}=require('../engine')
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
  assert.deepEqual([...new Set(catalog.map(p=>p.theme))],['建築','交通','動物','自然與生活','復古冒險'])
  assert.equal(new Set(catalog.map(p=>p.title)).size,58)
  for(const p of catalog){
    verify({...p,...defaults})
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
test('挑圖不重複，出題一輪結束前不重抽，限制會優先於去重',()=>{
  for(const level of [0,1,2]){
    const config={...defaults,level}
    const titles=matches(config).map(d=>d.title)
    const pool=distinctDesigns(config)
    assert.equal(pool.length,new Set(titles).size)
    const history=[]
    for(const _ of pool)history.push(generate(config,history,random).title)
    assert.equal(new Set(history).size,pool.length)
    assert.equal(generate(config,history,random).title,history[0])
  }
  const limits=defaults.limits.slice()
  limits[6]=0
  for(const p of distinctDesigns({limits}))assert.equal(p.counts[6],0)
})
test('每張圖案連成一體，平移後同一輪廓不重複命名',()=>{
  const silhouettes=new Map()
  for(const {title,moves} of catalog){
    const points=moves.flatMap(({i,x,y,r})=>shapes[i][r].cells.map(([a,b])=>[x+a,y+b]))
    const left=Math.min(...points.map(([x])=>x))
    const cells=new Set(points.map(([x,y])=>y*12+x-left))
    const key=[...cells].sort((a,b)=>a-b).join(',')
    if(silhouettes.has(key))assert.equal(silhouettes.get(key),title)
    silhouettes.set(key,title)
    const stack=[cells.values().next().value]
    while(stack.length){
      const k=stack.pop()
      if(cells.delete(k))stack.push(k+1,k-1,k+12,k-12)
    }
    assert.equal(cells.size,0,title)
  }
})
