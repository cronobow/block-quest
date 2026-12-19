// 在獨立 Chromium 環境中逐一操作每個世界與每組拼法。
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e))
    await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/index.html').href)
    await page.locator("#arcade").tap()
    for(let w=0;w<4;w++){
      await page.locator('#worlds button').nth(w).tap()
      for(let n=0;n<10;n++){
        await page.locator('#stages button').nth(n).tap()
        await page.locator('#mission button').first().tap()
        await page.waitForSelector('#mission .won')
        await page.locator('#stageBar button').tap()
      }
    }
    await page.reload()
    await page.locator("#arcade").tap()
    assert.match(await page.locator('#total').innerText(),/40 \/ 40/)
    await page.locator('#work').tap()
    const length=await page.evaluate(()=>catalog.length)
    let placed=0
    for(let i=0;i<length;i++){
      placed+=await page.evaluate(i=>{
        const p=createPuzzle(catalog[i],defaults())
        const check=(ok,why)=>{if(!ok)throw Error(p.title+' #'+i+' '+why)}
        const press=name=>{
          const b=document.querySelector('#controls [aria-label="'+name+'"]')
          check(b&&!b.disabled,name)
          b.click()
        }
        usePuzzle(p)
        $('modes').children[1].click()
        for(let n=p.moves.length;n>0;n--)press('上一步')
        check(step===0,'未拆完')
        $('modes').children[2].click()
        for(const m of p.moves){
          press(kinds[m.i][0])
          for(let n=0;n<m.r;n++)press('旋轉')
          const dx=m.x-column
          for(let n=0;n<Math.abs(dx);n++)press(dx<0?'左移':'右移')
          press('放下')
          check(trial.at(-1).y===m.y,'落點錯誤')
        }
        check($('controls').textContent.includes('拼對了'),'未判定完成')
        for(let n=p.moves.length;n>0;n--)press('拆回一件')
        check(trial.length===0,'未清空')
        return p.moves.length
      },i)
    }
    assert.deepEqual(errors,[])
    console.log('40 關觸控通關與重整、'+length+' 組拼法、'+placed+' 件放置與拆回通過')
  }finally{await browser.close()}
})()
