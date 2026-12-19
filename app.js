const $=id=>document.getElementById(id)
const icon=(name,size=19)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(name==='star'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
function button(title,content,fn,cls=''){
  const b=document.createElement('button')
  b.title=title
  b.setAttribute('aria-label',title)
  b.innerHTML=content
  b.onclick=fn
  b.className=cls
  return b
}
let tick
function toast(message){
  $('notice').textContent=message
  $('notice').hidden=false
  clearTimeout(tick)
  tick=setTimeout(()=>$('notice').hidden=true,3000)
}
function dialog(title,html){
  const el=$('modal')
  el.innerHTML='<div class="row"><h2>'+title+'</h2></div>'+html
  el.firstChild.append(button('關閉',icon('x'),()=>el.close()))
  el.showModal()
}
const colorNames={blue:'藍色',red:'紅色',yellow:'黃色',green:'綠色',purple:'紫色'}
const defaults=()=>({limits:kinds.map(k=>k[2]),palette:kinds.map(k=>k[1]),level:1,theme:''})
let config=defaults(), puzzle=createPuzzle(catalog.find(p=>p.title==='小貓咪'),config), mode=0,step=0
let remembered=kinds.map(k=>k[2])
function shape(i,color,r=0){
  const {cells,w,h}=shapes[i][r]
  const size=h===5?9:w===5?10:12
  return '<span class="shape" style="--tile:'+colors[color]+';grid-template:repeat('+h+','+size+'px)/repeat('+w+','+size+'px)">'+cells.map(([x,y])=>'<b style="grid-area:'+(h-y)+'/'+(x+1)+'"></b>').join('')+'</span>'
}
const themes=['',...new Set(catalog.map(p=>p.theme))]
const themeLabel=t=>t||'全部主題'
for(const t of themes)$('theme').add(new Option(themeLabel(t),t))
$('theme').onchange=()=>{config.theme=$('theme').value;settings()}
function updatePoolCount(){
  const count=distinctDesigns(config).length
  $('new').innerHTML=count?icon('dices')+'產生新題目 · '+count+' 個圖案':icon('grid-2x2')+'查看其他可拼圖案'
}
function settings(){
  $('theme').value=config.theme
  updatePoolCount()
  $('levels').replaceChildren(...levels.map((name,i)=>button(name+'，'+[1,11,20][i]+'～'+targets[i]+' 件','<span>'+icon('star',16).repeat(i+1)+'</span>'+name,()=>{config.level=i;settings()},i===config.level?'active':'')))
  $('pieces').replaceChildren(...kinds.map(([name,,max],i)=>{
    let n=config.limits[i]
    const row=document.createElement('div')
    function change(value,typing=false){
      n=Math.max(0,Math.min(max,Math.floor(+value||0)))
      config.limits[i]=n
      if(n)remembered[i]=n
      if(!typing)input.value=n
      minus.disabled=!n
      plus.disabled=n===max
      toggle.setAttribute('aria-pressed',!!n)
      updatePoolCount()
    }
    const swatch=button('更改'+name+'顏色',shape(i,config.palette[i]),()=>{
      dialog(name+'的顏色','<p>依手邊的零件選擇顏色，產生新題目後生效。</p><div class="play"></div>')
      Object.keys(colors).forEach(key=>$('modal').lastChild.append(button(colorNames[key],'<span style="background:'+colors[key]+';width:26px;height:26px;border-radius:8px"></span>',()=>{
        config.palette[i]=key
        settings()
        $('modal').close()
      })))
    },'swatch')
    const counter=document.createElement('div')
    counter.className='counter'
    const input=document.createElement('input')
    Object.assign(input,{type:'number',min:0,max,value:n})
    input.setAttribute('aria-label',name+'上限')
    input.oninput=()=>change(input.value,true)
    input.onblur=()=>{input.value=n}
    input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
    const minus=button('減少'+name,icon('minus',15),()=>change(n-1))
    const plus=button('增加'+name,icon('plus',15),()=>change(n+1))
    minus.disabled=!n
    plus.disabled=n===max
    counter.append(minus,input,plus)
    const toggle=button('啟用'+name,'',()=>change(n?0:remembered[i]),'switch')
    toggle.setAttribute('aria-pressed',!!n)
    row.append(swatch,name,counter,toggle)
    return row
  }))
}
$('reset').onclick=()=>{config=defaults();remembered=config.limits.slice();settings()}
let recentTitles=[]
$('new').onclick=()=>{
  recentTitles=recentTitles.filter(t=>t!==puzzle.title)
  if(puzzle.title)recentTitles.push(puzzle.title)
  const next=generate(config,recentTitles)
  if(!next)return browse(true)
  if(next.title===puzzle.title)toast('目前設定只有這個圖案，可試試其他難度')
  usePuzzle(next)
}
function usePuzzle(next){
  puzzle=next
  show(0)
  $('preview').scrollIntoView({block:'nearest'})
}
function paint(moves,answer=false,ghost=null,goal=false){
  const previous=$('board').firstChild
  $('board').replaceChildren(board(puzzle,moves,answer,ghost,goal,Math.min(3,Math.max(2,devicePixelRatio))))
  if(previous)previous.width=0
}
let albumReturn=null
function focusView(enable){
  if(!enable&&albumReturn){
    puzzle=albumReturn
    albumReturn=null
    $('album').remove()
    navigate(true,true)
  }
  document.body.classList.toggle('focus',enable)
  document.querySelector('header').inert=enable
  document.querySelector('aside').inert=enable
  $('expand').innerHTML=icon(enable?'minimize':'maximize')
  $('expand').title=enable?'縮小畫面':'放大畫面'
}
$('expand').onclick=()=>focusView(!document.body.classList.contains('focus'))
document.addEventListener('keydown',e=>{
  if($('modal').open)return
  if(e.key==='Escape')focusView(false)
  if(mode===2&&!$('editor').hidden&&e.target.tagName!=='INPUT'&&e.target.tagName!=='SELECT'&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
    const name={ArrowLeft:'左移',ArrowRight:'右移',ArrowUp:'旋轉',ArrowDown:'放下'}[e.key]
    if(name){
      e.preventDefault()
      if(!e.repeat||name==='左移'||name==='右移')$('controls').querySelector('[aria-label="'+name+'"]')?.click()
    }
  }
  if(albumReturn&&e.key==='ArrowLeft')$('album').firstChild.click()
  if(albumReturn&&e.key==='ArrowRight')$('album').lastChild.click()
})
let timer
function stop(){clearInterval(timer);timer=null}
function show(next){
  stop()
  mode=next
  const {level,moves}=puzzle
  const caption=$('caption')
  caption.hidden=!puzzle.title
  caption.textContent=puzzle.title||''
  $('summary').innerHTML='<span>'+levels[level]+'</span>'+moves.length+' 件零件'
  $('modes').replaceChildren(...['題目','解答','模擬'].map((s,i)=>button(s,icon(['grid-2x2','lightbulb','play'][i],17)+s,()=>show(i),mode===i?'active':'')))
  $('controls').hidden=mode===0
  $('controls').replaceChildren()
  if(!mode)paint(moves)
  else if(mode===1){step=moves.length;replay()}
  else if(trialPuzzle===puzzle)simulate()
  else restartTrial()
}
$('help').onclick=()=>dialog('使用說明','<p><b>像素闖關</b>　挑一個世界，點圖開始。用實體玩具拼好後按「拼好了」，或在模擬模式拼對自動過關。進度存在目前瀏覽器，所有關卡都能自由挑選。</p><p><b>家長出題</b>　選主題和難度，或按「挑圖」直接選。簡單 1～10 件、中等 11～19 件、困難 20～40 件。只會使用符合庫存的拼法。點零件圖示能換色，設定後按「產生新題目」。</p><p><b>給孩子看</b>　選「題目」後按右上角放大。從上方垂直放入每一件，可旋轉、不翻面，也不用消行。</p><p><b>解答</b>　依序號拼，或從最後一件開始拆解。「模擬」可以選零件自己試拼，淡色是目標，虛線是落點。鍵盤左右移動、上鍵旋轉、下鍵放下。</p><p><b>我的題庫</b>　存檔只留在目前瀏覽器與網址。清除網站資料會遺失，請先匯出 PDF 保留題圖。</p>')
settings()
show(0)

function replay(){
  const moves=puzzle.moves, total=moves.length
  const seek=document.createElement('input')
  Object.assign(seek,{type:'range',min:0,max:total,value:step})
  seek.setAttribute('aria-label','解答步驟')
  const num=document.createElement('b'),bar=document.createElement('div')
  const guide=document.createElement('div')
  guide.className='guide'
  bar.className='play replay'
  function frame(){
    paint(moves.slice(0,step),true)
    const m=moves[Math.max(step-1,0)]
    const width=shapes[m.i][m.r].w
    guide.innerHTML=shape(m.i,puzzle.palette[m.i],m.r)
    guide.append(kinds[m.i][0]+'，從左邊第 '+(m.x+1)+(width===1?'':'～'+(m.x+width))+' 欄放入')
    seek.value=step
    num.textContent='第 '+step+' / '+total+' 步'
    bar.replaceChildren(
      button('回到起點',icon('skip-back'),()=>go(0)),
      button('上一步',icon('step-back'),()=>go(step-1)),
      ...(timer?[button('暫停',icon('pause')+'暫停',()=>go(step),'pause')]:[
        button('播放組裝',icon('play')+'組裝',()=>run(1),'primary'),
        button('倒序拆解',icon('layers')+'拆解',()=>run(-1),'reverse')]),
      button('下一步',icon('step-forward'),()=>go(step+1)),
      button('完整解答',icon('skip-forward'),()=>go(total)))
  }
  function go(n){stop();step=Math.min(total,Math.max(0,n));frame()}
  function run(dir){
    if(step===(dir>0?total:0))step=total-step
    timer=setInterval(()=>{
      step+=dir
      if(step===0||step===total)stop()
      frame()
    },750)
    frame()
  }
  seek.oninput=()=>go(+seek.value)
  $('controls').append(guide,num,' ',seek,bar)
  frame()
}
let trial=[],pick,rotation,column,trialPuzzle
function restartTrial(){
  trialPuzzle=puzzle
  trial=[]
  selectPiece(available()[0])
}
function available(){
  return kinds.map((_,i)=>i).filter(i=>remaining(i)>0)
}
function remaining(i){
  return puzzle.limits[i]-trial.filter(m=>m.i===i).length
}
function selectPiece(i){
  pick=i
  rotation=0
  column=i==null?0:Math.floor((10-shapes[i][0].w)/2)
  simulate()
}
function cellsOf(moves){
  return moves.flatMap(({i,x,y,r})=>shapes[i][r].cells.map(([a,b])=>[x+a,y+b,puzzle.palette[i]].join(','))).sort().join('|')
}
function simulate(){
  const tray=document.createElement('div'),bar=document.createElement('div')
  bar.className='play moves'
  tray.className='play tray'
  const won=cellsOf(trial)===cellsOf(puzzle.moves)
  let landing=null
  if(pick!=null&&!won){
    const w=shapes[pick][rotation].w
    column=Math.max(0,Math.min(10-w,column))
    landing=drop(surface(trial),pick,rotation,column)
    for(const i of available())tray.append(button(kinds[i][0],shape(i,puzzle.palette[i],i===pick?rotation:0)+'×'+remaining(i),()=>selectPiece(i),pick===i?'chosen':''))
    const place=button('放下',icon('arrow-down')+'放下',()=>{
      trial.push(landing)
      if(stageIndex!==null&&cellsOf(trial)===cellsOf(puzzle.moves))completeStage(true)
      selectPiece(remaining(pick)?pick:available()[0])
    },'primary')
    place.disabled=!landing
    if(!landing)place.title='超出棋盤上緣'
    bar.append(button('左移',icon('arrow-left'),()=>{column--;simulate()}),
      button('旋轉',icon('rotate-cw'),()=>{rotation=(rotation+1)%4;simulate()}),
      button('右移',icon('arrow-right'),()=>{column++;simulate()}),place)
  }
  if(trial.length)bar.append(button('拆回一件',icon('undo-2')+'拆回',()=>{
    const m=trial.pop()
    pick=m.i;column=m.x;rotation=m.r;simulate()
  },'undo'),button('重新試拼','重來',restartTrial))

  paint(trial,false,landing,true)
  const hint=won?'拼對了！全部顏色和位置都一樣。':landing?'淡色是目標，虛線是落點。':pick==null?'零件用完了，請拆回或重來。':'這裡放不下，請移動或拆回。'
  $('controls').replaceChildren(hint,tray,bar)
}

const storageKey='block-puzzles-v1'
function readList(key){
  const items=JSON.parse(localStorage.getItem(key)??'[]')
  if(!Array.isArray(items))throw Error('無法辨識儲存格式')
  return items
}
// 在鎖內重讀最新值，只套用這次操作，避免用開頁時的快照覆蓋其他分頁。
function updateList(key,change){
  function write(){
    const items=change(key===storageKey?readLibrary():readList(key))
    localStorage.setItem(key,JSON.stringify(items))
    return items
  }
  if(navigator.locks)return navigator.locks.request(key,write)
  // 一般 HTTP 沒有 Web Locks。用同一個 IndexedDB 儲存區的讀寫交易排隊，
  // 題庫和星星仍然只存 localStorage。
  if(!window.indexedDB)return write()
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('block-quest-locks',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('locks')
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      try{
        const tx=db.transaction('locks','readwrite')
        tx.onabort=()=>reject(tx.error)
        tx.oncomplete=()=>resolve()
        tx.objectStore('locks').get(key).onsuccess=()=>{
          try{write()}catch(error){reject(error)}
        }
      }catch(error){reject(error)}
      finally{db.close()}
    }
  })
}
let library=[]
const legacyKeys=new WeakMap()
const itemKey=p=>p.id||legacyKeys.get(p)
function readLibrary(){
  const items=readList(storageKey)
  // 舊存檔可能有完全相同的副本，從最早存入的那一份起算，不改寫原始資料。
  const counts=new Map()
  for(let i=items.length-1;i>=0;i--){
    const item=items[i]
    if(item.id)continue
    const key=JSON.stringify(item)
    const n=(counts.get(key)||0)+1
    counts.set(key,n)
    legacyKeys.set(item,n+':'+key)
  }
  return items
}
function loadLibrary(){
  try{
    library=readLibrary()
    $('amount').textContent=library.length
    if(!$('library').hidden)renderLibrary(true)
  }catch{toast('無法讀取瀏覽器題庫，請檢查網站儲存權限')}
}
loadLibrary()
window.addEventListener('storage',e=>{
  if(!e.key||e.key===storageKey)loadLibrary()
})
async function persist(change){
  try{await updateList(storageKey,change)}
  catch{toast('存檔失敗，請確認瀏覽器儲存權限及剩餘空間');return false}
  loadLibrary()
  return true
}
$('save').onclick=()=>{
  dialog('存入題庫','<form><label>題目名稱<input id="name" maxlength="28" required></label><button class="primary">儲存</button></form>')
  $('name').value=puzzle.title||'方塊挑戰 '+(library.length+1)
  $('name').select()
  $('modal').querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const name=$('name').value.trim()
    if(!name){
      $('name').value=''
      $('name').reportValidity()
      return
    }
    $('modal').close()
    const item={...puzzle,name,id:crypto.randomUUID?.()||Date.now()+'-'+Math.random()}
    persist(items=>[item,...items]).then(ok=>{if(ok)toast('已儲存「'+name+'」')})
  }
}
function navigate(shelf,restoreSelection=false){
  leaveArcade()
  stop()
  $('editor').hidden=shelf
  $('library').hidden=!shelf
  $('work').classList.toggle('active',!shelf)
  $('shelf').classList.toggle('active',shelf)
  window.scrollTo(0,0)
  if(shelf)renderLibrary(restoreSelection)
  else show(0)
}
$('work').onclick=()=>navigate(false)
$('shelf').onclick=()=>navigate(true)
const selected=new Set()
function renderLibrary(restoreSelection=false){
  if(!restoreSelection)selected.clear()
  else for(const id of selected)if(!library.some(p=>itemKey(p)===id))selected.delete(id)
  const root=$('library')
  root.innerHTML='<div class="row"><h2>我的題庫</h2></div><p>題目只存在這個瀏覽器裡。</p><div class="grid"></div>'
  if(!library.length){
    root.lastChild.innerHTML='<div class="card">還沒有存檔，先到出題工作台存一題吧！</div>'
    return
  }
  const exportBtn=button('匯出題庫',icon('file-text')+'匯出全部 PDF',()=>choosePDF(library.filter(p=>!selected.size||selected.has(itemKey(p)))),'primary')
  function updateExport(){
    exportBtn.innerHTML=icon('file-text')+(selected.size?'匯出 '+selected.size+' 題 PDF':'匯出全部 PDF')
  }
  updateExport()
  const slides=button('孩子看題目',icon('monitor-play')+'孩子看題目',()=>{
    const items=library.filter(p=>!selected.size||selected.has(itemKey(p)))
    albumReturn=puzzle
    navigate(false)
    const album=document.createElement('div')
    album.id='album'
    $('expand').before(album)
    function page(n){
      puzzle=items[n]
      show(0)
      const prev=button('上一題',icon('chevron-left'),()=>page(n-1))
      const next=button('下一題',icon('chevron-right'),()=>page(n+1))
      prev.disabled=n===0
      next.disabled=n===items.length-1
      const count=document.createElement('b')
      count.textContent='第 '+(n+1)+' / '+items.length+' 題'
      album.replaceChildren(prev,count,next)
    }
    page(0)
    focusView(true)
  },'outline')
  root.firstChild.append(slides,exportBtn)
  for(const p of library){
    const card=document.createElement('article')
    card.className='card'
    card.innerHTML='<label><input type="checkbox"><strong></strong></label><div class="row"><small>'+levels[p.level]+' · '+p.moves.length+' 件</small></div>'
    card.querySelector('strong').textContent=p.name
    card.querySelector('input').checked=selected.has(itemKey(p))
    card.querySelector('input').onchange=e=>{
      if(e.target.checked)selected.add(itemKey(p))
      else selected.delete(itemKey(p))
      updateExport()
    }
    const open=()=>{
      puzzle=p
      config=structuredClone({level:p.level,palette:p.palette,limits:p.limits,theme:catalog.find(d=>d.title===p.title)?.theme||''})
      remembered=p.limits.map((v,i)=>v||kinds[i][2])
      settings()
      navigate(false)
    }
    const pic=button('開啟題目','',open,'pic')
    const thumbnail=canvas(200,270,1.5)
    thumbnail.getContext('2d').drawImage(board(p,p.moves,false,null,false,1),0,0,200,270)
    pic.append(thumbnail)
    card.firstChild.after(pic)
    card.lastChild.append(button('開啟','開啟',open),button('刪除題目',icon('trash-2'),()=>{
      dialog('刪除這個題目？','<p></p>')
      $('modal').querySelector('p').textContent=p.name
      $('modal').append(button('確認刪除','確認刪除',()=>{
        $('modal').close()
        persist(items=>{
          const index=items.findIndex(other=>itemKey(other)===itemKey(p))
          if(index>=0)items.splice(index,1)
          return items
        })
      },'outline'))
    }))
    root.lastChild.append(card)
  }
}

function requiredParts(p){
  const counts=kinds.map(()=>0)
  for(const {i} of p.moves)counts[i]++
  return counts.flatMap((count,i)=>count?[{i,count,color:p.palette[i]}]:[])
}

function drawParts(c,parts){
  c.save()
  c.textAlign='left'
  c.fillStyle='#292745'
  c.font='bold 21px sans-serif'
  c.fillText('所需零件',48,912)
  const columns=Math.min(4,parts.length)
  const width=704/columns
  parts.forEach(({i,count,color},index)=>{
    const x=48+index%columns*width,y=928+Math.floor(index/columns)*74
    c.fillStyle='#f4f4fa'
    c.beginPath()
    c.roundRect(x,y,width-6,66,9)
    c.fill()
    const {cells,w,h}=shapes[i][0]
    const unit=Math.min(16,58/w)
    c.fillStyle=colors[color]
    for(const [a,b] of cells){
      c.fillRect(x+36+(a-w/2)*unit,y+33+(h/2-b-1)*unit,unit-1,unit-1)
    }
    c.fillStyle='#292745'
    c.font='bold 17px sans-serif'
    c.fillText(kinds[i][0]+' × '+count,x+73,y+29,width-86)
    c.fillStyle='#57566c'
    c.font='16px sans-serif'
    c.fillText(colorNames[color],x+73,y+51)
  })
  c.restore()
}

function sheet(p,answer,n,includeParts=false){
  const el=canvas(800,1132), c=el.getContext('2d')
  c.fillStyle='white'
  c.fillRect(0,0,800,1132)
  function text(s,y,size,color='#292745'){
    c.textAlign='center'
    c.fillStyle=color
    c.font='bold '+size+'px "PingFang TC","Microsoft JhengHei",sans-serif'
    c.fillText(s,400,y,720)
  }
  text('方塊小工坊   /   '+(answer?'解答':'題目')+'  '+String(n+1).padStart(2,'0'),63,22,'#6948e5')
  text(p.name||p.title||'你能拼出這個圖案嗎？',126,38)
  text(levels[p.level]+'   ·   '+p.moves.length+' 件零件',170,22,'#64647b')
  const diagram=board(p,p.moves,answer)
  const parts=includeParts&&!answer?requiredParts(p):[]
  if(parts.length){
    c.drawImage(diagram,140,182,520,702)
    drawParts(c,parts)
  }else c.drawImage(diagram,85,195,630,850)
  diagram.width=0
  const prompt=answer?'依照數字順序，從上方一件一件放入。':'看看顏色和位置，試著拼出一樣的圖案！'
  if(!parts.length)text(prompt,1080,22)
  return el
}
function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('png').onclick=()=>{
  const answer=mode===1
  sheet(puzzle,answer,0).toBlob(blob=>download(blob,(puzzle.name||puzzle.title||'方塊挑戰')+(answer?'-解答':'-題目')+'.png'))
}
$('pdf').onclick=()=>choosePDF([puzzle])
let exporting=false
function pdfPages(items,layout){
  const questions=items.map((p,n)=>({p,n,answer:false}))
  const answers=questions.map(q=>({...q,answer:true}))
  if(layout==='duplex')return questions.flatMap((q,n)=>[q,answers[n]])
  return layout==='append'?questions.concat(answers):questions
}

function choosePDF(items,filename='方塊小工坊'){
  if(exporting)return toast('正在匯出 PDF，請稍候')
  dialog('匯出 PDF','<p>共 '+items.length+' 題，每頁 A4 一題。選擇排版後即下載。</p>'+
    '<label id="partsOption"><input type="checkbox">列出所需零件</label>'+
    '<p class="partsTip">在每張題目下方列出零件圖示、顏色和數量。</p><div id="pdfLayouts"></div>')
  const parts=$('partsOption').firstChild
  const layouts=[
    ['duplex','解答印在反面','每題後接解答。列印時請選雙面、長邊翻頁。'],
    ['append','解答附在最後','先印全部題目，再依序列出解答。'],
    ['questions','只有題目','給孩子單獨練習，不含解答。']
  ]
  for(const [layout,label,tip] of layouts){
    $('pdfLayouts').append(button(label,'<span>'+label+'<small>'+tip+'</small></span>'+icon('download'),()=>{
      $('modal').close()
      exportPDF(pdfPages(items,layout),parts.checked,filename+'-'+label+(parts.checked?'-含零件清單':'')+'.pdf')
    }))
  }
}

async function exportPDF(pages,includeParts,filename){
  try{
    exporting=true
    const doc=await PDFLib.PDFDocument.create()
    for(const [index,{p,n,answer}] of pages.entries()){
      toast('正在匯出 PDF　第 '+(index+1)+' / '+pages.length+' 頁')
      // 每頁之間交還主執行緒，避免大量頁面等待瀏覽器的閒置編碼排程。
      await new Promise(resolve=>setTimeout(resolve,0))
      const el=sheet(p,answer,n,includeParts)
      const img=await doc.embedJpg(el.toDataURL('image/jpeg',.91))
      el.width=el.height=0
      doc.addPage([595,842]).drawImage(img,{x:0,y:0,width:595,height:842})
    }
    download(new Blob([await doc.save()],{type:'application/pdf'}),filename)
    toast('已產生 PDF')
  }catch{toast('匯出失敗，請減少題數後重試')}
  finally{exporting=false}
}

$('browse').onclick=()=>browse(false)
function browse(noMatch){
  dialog('挑選圖案','<div id="picker"><div class="filters"></div><div class="difficulty"></div><p></p><div class="tiles"></div></div>')
  const root=$('picker'), bar=root.firstChild, grid=root.lastChild
  let theme=config.theme,level=null
  function render(){
    bar.replaceChildren(...themes.map(t=>button(themeLabel(t),themeLabel(t),()=>{theme=t;render()},t===theme?'active':'')))
    root.querySelector('.difficulty').replaceChildren(...[null,0,1,2].map(n=>
      button(levels[n]||'全部難度',levels[n]||'全部難度',()=>{level=n;render()},level===n?'active':'')))
    const entries=distinctDesigns({...config,theme,level}).sort((a,b)=>a.level-b.level)
    const note=root.querySelector('p')
    note.textContent=(noMatch?'原設定沒有符合的圖案。':'')+(entries.length?
      '共 '+entries.length+' 個圖案，點選後套用圖中的難度。':'請調整可用零件、難度或主題。')
    if(entries.length){
      const exportSet=button('匯出主題 PDF',icon('file-text',16)+'匯出 '+entries.length+' 題 PDF',()=>{
        $('modal').close()
        choosePDF(entries.map(p=>createPuzzle(p,config)),theme||'全部主題')
      },'outline')
      exportSet.title='匯出目前顯示的圖案'
      note.append(exportSet)
    }
    grid.replaceChildren()
    for(const design of entries){
      const p=createPuzzle(design,config)
      const tile=button(p.title+' '+p.moves.length+' 件','',()=>{
        config.theme=theme
        config.level=p.level
        settings()
        $('modal').close()
        usePuzzle(p)
      })
      const art=thumbnail(p)
      const info=document.createElement('small')
      info.textContent=levels[p.level]+' · '+p.moves.length+' 件'
      tile.append(art,p.title,info)
      grid.append(tile)
    }
    $('modal').scrollTop=0
  }
  render()
}

function thumbnail(p){
  const art=canvas(120,120)
  const ctx=art.getContext('2d')
  const height=Math.max(...surface(p.moves))
  const left=Math.min(...p.moves.map(m=>m.x))
  const right=Math.max(...p.moves.map(m=>m.x+shapes[m.i][m.r].w))
  const size=Math.min(16,108/Math.max(height,right-left))
  for(const {i,r,x,y} of p.moves){
    ctx.fillStyle=colors[p.palette[i]]
    for(const [a,b] of shapes[i][r].cells){
      ctx.beginPath()
      ctx.roundRect(60+(x+a-(left+right)/2)*size,60+(height/2-y-b-1)*size,size-.6,size-.6,1)
      ctx.fill()
    }
  }
  return art
}
