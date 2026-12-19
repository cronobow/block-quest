const test=require('node:test')
const assert=require('node:assert/strict')
const {generate,shapes,kinds,targets}=require('../engine')
let seed=123
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
function verify({moves,level,limits}){
  assert.equal(moves.length,Math.min(targets[level],limits.reduce((a,b)=>a+b)))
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
test('不同難度、禁用單格、單格限量與任意庫存均能直落重播',()=>{
  for(let level=0;level<3;level++){
    for(let n=0;n<120;n++){
      const limits=kinds.map((k,i)=>n<30?(i===6?n%2*3:k[2]):Math.floor(random()*(k[2]+1)))
      verify(generate({level,limits},random))
    }
    kinds.forEach((k,j)=>verify(generate({level,limits:kinds.map((a,i)=>i===j?a[2]:0)},random)))
    assert.equal(generate({level,limits:kinds.map(()=>0)}),null)
  }
})
test('小屋示範題可用原廠庫存拼出',()=>{
  verify(require('../engine').cottage({limits:kinds.map(k=>k[2]),level:1}))
})
