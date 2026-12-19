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
const defaults=()=>({limits:kinds.map(k=>k[2]),palette:kinds.map(k=>k[1]),level:1})
let config=defaults(), puzzle=generate(defaults()), mode=0,step=0
let remembered=kinds.map(k=>k[2])
function shape(i,color,r=0){
  const {cells,w,h}=shapes[i][r]
  const size=w===5?10:12
  return '<span class="shape" style="--tile:'+colors[color]+';grid-template:repeat('+h+','+size+'px)/repeat('+w+','+size+'px)">'+cells.map(([x,y])=>'<b style="grid-area:'+(h-y)+'/'+(x+1)+'"></b>').join('')+'</span>'
}
function settings(){
  $('levels').replaceChildren(...levels.map((name,i)=>button(name+'，最多 '+targets[i]+' 件','<span>'+icon('star',16).repeat(i+1)+'</span>'+name,()=>{config.level=i;settings()},i===config.level?'active':'')))
  $('pieces').replaceChildren(...kinds.map(([name,,max],i)=>{
    const n=config.limits[i], row=document.createElement('div')
    function change(value){
      config.limits[i]=Math.max(0,Math.min(max,Math.floor(+value||0)))
      if(config.limits[i])remembered[i]=config.limits[i]
      settings()
    }
    const swatch=button('更改'+name+'顏色',shape(i,config.palette[i]),()=>{
      dialog(name+'的顏色','<p>依手邊的零件選擇顏色，產生新題目後生效。</p><div class="play"></div>')
      Object.keys(colors).forEach((key,j)=>$('modal').lastChild.append(button(['藍色','紅色','黃色','綠色','紫色'][j],'<span style="background:'+colors[key]+';width:26px;height:26px;border-radius:8px"></span>',()=>{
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
    input.onchange=()=>change(input.value)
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
$('new').onclick=()=>{
  const next=generate(structuredClone(config))
  if(!next)return toast('請至少啟用一件零件')
  puzzle=next
  show(0)
  $('preview').scrollIntoView({block:'nearest'})
}
function paint(moves,answer=false,ghost=null,goal=false){
  $('board').replaceChildren(board(puzzle,moves,answer,ghost,goal))
}
function focusView(enable){
  document.body.classList.toggle('focus',enable)
  $('expand').innerHTML=icon(enable?'minimize':'maximize')
  $('expand').title=enable?'縮小畫面':'放大畫面'
}
$('expand').onclick=()=>focusView(!document.body.classList.contains('focus'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')focusView(false)})
let timer
function stop(){clearInterval(timer);timer=null}
function show(next){
  stop()
  mode=next
  const {level,moves}=puzzle
  $('summary').innerHTML='<span>'+levels[level]+'</span>'+moves.length+' 件零件'
  $('modes').replaceChildren(...['題目','解答','模擬'].map((s,i)=>button(s,icon(['grid-2x2','lightbulb','play'][i],17)+s,()=>show(i),mode===i?'active':'')))
  $('controls').hidden=mode===0
  $('controls').replaceChildren()
  if(!mode)paint(moves)
  else if(mode===1){step=moves.length;replay()}
  else {trial=[];selectPiece(available()[0])}
}
$('help').onclick=()=>dialog('使用說明','<p><b>家長出題</b>　簡單、中等、困難最多使用 10、24、40 件。數量是上限，庫存不足時會減少件數。點零件圖示能換色，設定後按「產生新題目」。</p><p><b>給孩子看</b>　選「題目」後按右上角放大。從上方垂直放入每一件，可旋轉、不翻面，也不用消行。</p><p><b>解答</b>　依序號拼，或從最後一件開始拆解。「模擬」可以選零件自己試拼，淡色是目標。</p><p><b>我的題庫</b>　存檔只留在目前瀏覽器與網址。清除網站資料會遺失，請先匯出 PDF 保留題圖。</p>')
settings()
show(0)
