// 選關不會改掉自由出題的題目及零件限制。
let worldIndex=0,stageIndex=null,workPuzzle=null
const progressKey='block-adventure-v1'
let completed=new Set()
function loadProgress(){
  try{completed=new Set(readList(progressKey))}
  catch{return toast('無法讀取闖關進度')}
  if(stageIndex!==null)missionBar()
  else if(!$('adventure').hidden)mapView()
}
window.addEventListener('storage',e=>{
  if(!e.key||e.key===progressKey)loadProgress()
})
const countDone=w=>w.titles.filter(t=>completed.has(t)).length
const stageNumber=n=>(worldIndex+1)+'-'+String(n+1).padStart(2,'0')
function levelList(){
  const pool=matches({...config,theme:null,level:null}).sort((a,b)=>a.level-b.level||a.moves.length-b.moves.length)
  // 先選每張圖最容易的可行拼法，再依本盒配色後的難度編號。
  return worlds[worldIndex].titles
    .map(title=>pool.find(p=>p.title===title))
    .filter(Boolean)
    .sort((a,b)=>a.level-b.level)
    .map((design,n)=>({...createPuzzle(design,config),name:stageNumber(n)+'  '+design.title}))
}
function leaveArcade(){
  if(stageIndex!==null&&document.body.classList.contains('focus'))focusView(false)
  if(workPuzzle)puzzle=workPuzzle
  workPuzzle=null
  stageIndex=null
  $('arcade').classList.remove('active')
  $('stageBar').hidden=$('mission').hidden=$('adventure').hidden=true
  document.body.classList.remove('playing','mapping')
  $('scene').style.backgroundImage=''
}
function mapView(){
  leaveLibraryGame()
  stop()
  leaveArcade()
  document.body.classList.add('mapping')
  $('editor').hidden=$('library').hidden=true
  $('adventure').hidden=false
  $('work').classList.remove('active')
  $('shelf').classList.remove('active')
  $('arcade').classList.add('active')
  const world=worlds[worldIndex], playable=levelList()
  const titles=playable.map(p=>p.title)
  const unavailable=world.titles.filter(title=>!titles.includes(title))
  const total=worlds.reduce((s,w)=>s+countDone(w),0)
  $('total').innerHTML=icon('star')+' '+total+' / 40'
  $('worlds').replaceChildren(...worlds.map((w,i)=>{
    const tab=button(w.name,'<span>WORLD 0'+(i+1)+'</span><strong>'+w.name+'</strong><b>'+countDone(w)+' / 10</b>',()=>{
      worldIndex=i
      mapView()
    },i===worldIndex?'current':'')
    tab.prepend(landscape(i))
    tab.setAttribute('aria-pressed',i===worldIndex)
    return tab
  }))
  $('worldName').textContent=world.name+'　'+countDone(world)+' / 10'
  $('stages').replaceChildren(...[...titles,...unavailable].map((title,n)=>{
    const p=playable[n],done=completed.has(title)
    const tile=button(stageNumber(n)+' '+title,'<span>'+stageNumber(n)+'</span>'+icon('star',17),()=>playStage(n),done?'cleared':'')
    tile.append(thumbnail(p||createPuzzle(catalog.find(d=>d.title===title),defaults())),title)
    const label=document.createElement('small')
    label.textContent=p?levels[p.level]+' · '+p.moves.length+' 件':'零件不足'
    if(p)label.dataset.level=p.level
    tile.setAttribute('aria-label',stageNumber(n)+' '+title+' '+label.textContent+(done?' 已完成':''))
    tile.append(label)
    tile.disabled=!p
    return tile
  }))
  $('worldLevels').replaceChildren(...levels.map((name,level)=>{
    const badge=document.createElement('span')
    badge.dataset.level=level
    badge.textContent=name+' '+playable.filter(p=>p.level===level).length+' 關'
    return badge
  }))
  if(playable.length<10)$('worldLevels').append('缺件 '+(10-playable.length)+' 關')
  $('worldPdf').disabled=!playable.length
  $('worldPdf').innerHTML=icon('file-text')+'匯出 '+playable.length+' 關 PDF'
  $('worldPdf').onclick=()=>choosePDF(playable,world.name)
  const next=playable.findIndex(p=>!completed.has(p.title))
  $('continue').textContent=!playable.length?'調整零件':next>=0?'▶  挑戰 '+stageNumber(next):'▶  下一個世界'
  $('continue').onclick=()=>{
    if(!playable.length){
      navigate(false)
      $('pieces').scrollIntoView({block:'center'})
      return
    }
    if(next>=0)return playStage(next)
    worldIndex=(worldIndex+1)%worlds.length
    mapView()
  }
  $('hint').textContent=playable.length<10?'有些關卡缺少零件，可到「自由出題」調整上限。':
    countDone(world)===10?'集滿十顆星！可以再玩一次，或換個世界。':'點選圖案開始，拼好一關就能收集一顆星。'
}
function playStage(n){
  const p=levelList()[n]
  if(!p)return
  if(!workPuzzle)workPuzzle=puzzle
  stageIndex=n
  puzzle=p
  document.body.classList.remove('mapping')
  document.body.classList.add('playing')
  $('adventure').hidden=true
  $('editor').hidden=$('stageBar').hidden=$('mission').hidden=false
  $('scene').style.backgroundImage='url('+landscape(worldIndex).toDataURL()+')'
  $('stageBar').replaceChildren(button('回到選關',icon('chevron-left')+'選關',mapView),worlds[worldIndex].name+'　'+stageNumber(n))
  show(0)
  missionBar()
  window.scrollTo(0,0)
}
function missionBar(){
  const done=completed.has(puzzle.title)
  const next=stageIndex+1<levelList().length?stageIndex+1:-1
  const action=button(done?'取消完成':'拼好了',icon('star')+(done?'已完成':'拼好了'),()=>completeStage(!done),done?'won':'')
  const forward=button(next<0?'回到地圖':'下一關',next<0?'回到地圖':'下一關 '+icon('chevron-right'),()=>next<0?mapView():playStage(next))
  $('mission').replaceChildren(action,forward)
}
async function completeStage(done){
  const title=puzzle.title
  if(done===completed.has(title))return
  function apply(stars){
    if(done)stars.add(title)
    else stars.delete(title)
    return [...stars]
  }
  try{
    await updateList(progressKey,items=>apply(new Set(items)))
    loadProgress()
  }catch{
    apply(completed)
    if(stageIndex!==null)missionBar()
    return toast('進度暫時保留在本頁，瀏覽器無法存檔')
  }
  if(done&&stageIndex!==null&&puzzle.title===title){
    const total=worlds.reduce((s,w)=>s+countDone(w),0)
    toast(total===40?'★ 40 關全部完成！':countDone(worlds[worldIndex])===10?'★ 這個世界全部完成！':'★ 完成這一關！獲得一顆星')
  }
}
$('arcade').onclick=()=>{mapView();window.scrollTo(0,0)}

// 以低解析度繪製場景，放大時保留像素邊緣。
function landscape(id){
  const el=canvas(112,60,1), c=el.getContext('2d')
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  function orb(x,y,r,color){
    for(let i=-r;i<=r;i++){
      const a=Math.round(Math.sqrt(r*r-i*i))
      rect(x-a,y+i,a*2+1,1,color)
    }
  }
  const sky=[['#3384da','#58bcf1','#a9ebff'],['#134a9d','#1677bb','#19b9ca'],['#663eac','#e6689a','#ffb269'],['#141343','#282169','#423181']][id]
  sky.forEach((color,i)=>rect(0,20*i,112,20,color))
  if(id===0||id===2){
    orb(82,28,10,id?'#ffdc84':'#fff7ad')
    for(const [x,y] of [[4,32],[40,25],[93,16]]){
      rect(x,y,19,2,'#fffd')
      rect(x+4,y-3,11,3,'#fffd')
      rect(x+8,y-5,5,2,'#fffd')
    }
    for(let x=0;x<112;x+=2){
      const y=42+2*Math.round(Math.sin(x*.14)*3)
      rect(x,y,2,60-y,id?'#934576':'#399e9f')
    }
    rect(0,51,112,9,id?'#463972':'#329553')
    if(!id){
      rect(0,50,112,2,'#bced60')
      for(const [x,y] of [[12,45],[28,48],[96,41],[79,47],[59,42]]){
        rect(x-1,y,3,53-y,'#854334')
        orb(x,y-5,7,'#174b54')
        orb(x,y-7,6,'#3fb75b')
        orb(x-2,y-9,4,'#96e34c')
      }
      for(let i=2;i<111;i+=7)rect(i,54+i%4,2,1,i%2?'#fff3a0':'#ff90aa')
    }else{
      for(const [x,y] of [[59,34],[72,25],[85,34]]){
        rect(x,y,12,53-y,'#3c3265')
        rect(x,y,3,53-y,'#604586')
        for(let a=0;a<3;a++)rect(x+5*a,y-3,3,3,'#3c3265')
        rect(x+5,y+4,2,4,'#ffc556')
      }
      rect(76,13,1,11,'#252044')
      rect(77,13,10,5,'#ff536d')
      rect(75,44,6,9,'#ff884d')
      rect(0,54,112,6,'#211e48')
    }
  }else if(id===1){
    for(let i=0;i<22;i++){
      const x=(i*37)%110,y=(i*23)%55
      orb(x,y,1,'#96fdff')
      rect(x,y,1,1,'#3397df')
    }
    for(const x of [5,12,34,96,104]){
      for(let y=0;y<16+x%8;y+=3)rect(x+Math.floor(Math.sin(y*.6)*2),55-y,4,4,'#094985')
    }
    rect(0,55,112,5,'#ffcb88')
    for(const [x,y] of [[63,31],[85,22],[42,43]]){
      rect(x,y,11,6,'#ff7842')
      rect(x+4,y,3,6,'#fff3bf')
      rect(x+2,y+1,1,2,'#202040')
      rect(x+11,y+2,2,2,'#ff7842')
      rect(x+13,y,3,6,'#ffab28')
    }
  }else{
    for(let i=0;i<63;i++)rect((i*29)%112,(i*71)%59,1,1,'#d3ddff')
    orb(77,34,15,'#e16b9d')
    orb(74,31,12,'#ffa159')
    for(let x=52;x<104;x++)rect(x,Math.round(35-(x-76)*.28),1,3,'#ffed9c')
    orb(27,43,6,'#7873e3')
    orb(25,41,4,'#97ddff')
  }
  return el
}
loadProgress()
