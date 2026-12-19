function canvas(w,h,scale=2){
  const el=document.createElement('canvas')
  el.width=w*scale
  el.height=h*scale
  el.getContext('2d').scale(scale,scale)
  return el
}
function board(p,moves,answer=false,ghost=null,goal=false,scale=3){
  const el=canvas(400,540,scale), c=el.getContext('2d')
  function box(x,y,w,h,r,color){
    c.fillStyle=color
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  function label(s,x,y,size,color){
    c.fillStyle=color
    c.textAlign='center'
    c.font='bold '+size+'px sans-serif'
    c.fillText(s,x,y)
  }
  c.save()
  c.translate(200,516)
  c.scale(1,.06)
  c.beginPath()
  c.arc(0,0,194,0,7)
  c.fillStyle='#38653830'
  c.fill()
  c.restore()
  for(const x of [36,364]){
    box(x-2,9,4,54,2,'#ae6936')
    c.beginPath()
    c.moveTo(x+2,10)
    c.quadraticCurveTo(x+15,4,x+34,17)
    c.lineTo(x+24,22)
    c.lineTo(x+31,30)
    c.quadraticCurveTo(x+10,21,x+2,27)
    c.fillStyle='#ff5c58'
    c.fill()
    box(x-4,5,8,8,4,'#ffb029')
    box(x-29,59,58,447,5,'#d48730')
    for(let j=0;j<18;j++){
      let y=68+j*24
      box(x-28,y,56,23,3,'#ffbf4e')
      box(x-25,y,50,21,3,'#ffd478')
      box(x+(j%2?15:-17),y,2,22,1,'#f8b751')
      label(18-j,x,y+16,13,'#995020')
    }
    for(let i=-1;i<=1;i++){
      box(x+i*25-10,43,20,24,3,'#dd8629')
      box(x+i*25-9,43,18,20,3,'#ffce60')
      box(x+i*25-9,43,18,4,2,'#ffe9a2')
    }
    box(x-36,58,72,13,4,'#d98529')
    box(x-36,56,72,11,4,'#ffb02f')
    box(x-35,56,70,3,2,'#ffe48d')
  }
  box(64,66,272,436,4,'#95bbcd')
  box(67,68,266,432,1,'#f4fcff')
  c.save()
  c.translate(67,68)
  c.scale(26.6,24)
  for(let i=0;i<=10;i++)box(i-.025,0,.05,18,0,'#bedbe8')
  for(let j=0;j<=18;j++)box(0,j-.024,10,.048,0,'#cce4ef')
  c.beginPath()
  c.rect(0,0,10,18)
  c.clip()
  function piece(m,n,alpha){
    const {x,y,i,r}=m, cells=shapes[i][r].cells
    c.globalAlpha=alpha
    for(const [a,b] of cells){
      const X=x+a,Y=17-y-b
      box(X+.015,Y+.015,.97,.97,.13,colors[moveColor(m,p.palette)])
      box(X+.015,Y+.015,.97,.97,.13,'#33154b30')
      box(X+.047,Y+.03,.906,.84,.11,colors[moveColor(m,p.palette)])
      box(X+.11,Y+.07,.78,.07,.035,'#ffffff52')
      box(X+.21,Y+.21,.58,.6,.29,'#27175b32')
      box(X+.21,Y+.16,.58,.58,.29,colors[moveColor(m,p.palette)])
      box(X+.21,Y+.16,.58,.58,.29,'#ffffff38')
      box(X+.34,Y+.21,.3,.09,.045,'#ffffff55')
    }
    if(answer){
      for(const [a,b] of cells){
        const X=x+a,Y=17-y-b
        for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]]){
          if(!cells.some(([l,k])=>l===a+u&&k===b+v))
            box(X+(u===1?.93:0),Y+(v===-1?.93:0),u?.07:1,v?.07:1,0,'#2a2442')
        }
      }
      const [a,b]=cells[0]
      box(x+a+.11,17-y-b+.11,.78,.78,.39,'white')
      label(n+1,x+a+.5,17-y-b+.69,.54,'#252338')
    }
    c.globalAlpha=1
  }
  if(goal)p.moves.forEach((m,n)=>piece(m,n,.18))
  moves.forEach((m,n)=>piece(m,n,1))
  if(ghost){
    piece(ghost,moves.length,.65)
    c.setLineDash([.16,.09])
    c.lineWidth=.08
    c.strokeStyle='#251f53'
    const cells=shapes[ghost.i][ghost.r].cells
    for(const [a,b] of cells){
      const x=ghost.x+a,y=17-ghost.y-b
      for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]]){
        if(cells.some(([dx,dy])=>dx===a+u&&dy===b+v))continue
        const left=x+(u===1?.95:u===-1?.05:0)
        const top=y+(v===1?.05:v===-1?.95:0)
        c.beginPath()
        c.moveTo(left,top)
        c.lineTo(left+Math.abs(v),top+Math.abs(u))
        c.stroke()
      }
    }
  }
  c.restore()
  box(1,499,398,19,6,'#ce7920')
  box(1,496,398,17,5,'#ffae32')
  box(3,496,394,5,2,'#ffe28b')
  for(let i=1;i<8;i++)box(i*50,501,2,12,0,'#ef932a')
  return el
}
