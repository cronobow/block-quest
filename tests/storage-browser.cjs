const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
  try{
    const context=await browser.newContext()
    context.setDefaultTimeout(6000)
    if(process.argv.includes('--no-web-locks')){
      await context.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}))
    }
    const tabs=[await context.newPage(),await context.newPage()]
    const [a,b]=tabs
    const both=fn=>Promise.all(tabs.map(fn))
    for(const tab of tabs){
      await tab.goto(url)
      await tab.click('#work')
      await tab.click('#save')
      await tab.fill('#name','同名題目')
    }
    await both(tab=>tab.click('form button'))
    await both(tab=>tab.waitForFunction(()=>library.length===2))
    const ids=tab=>tab.evaluate(()=>library.map(p=>p.id))
    const [first,second]=await ids(a)
    assert.ok(first&&second&&first!==second)
    await a.click('#shelf')
    await a.locator('#library input').last().check()
    await a.getByRole('button',{name:'刪除題目'}).first().click()
    await b.click('#save')
    await b.click('form button')
    await a.waitForFunction(()=>library.length===3)
    const [third]=await ids(a)
    await a.getByRole('button',{name:'確認刪除'}).click()
    await both(tab=>tab.waitForFunction(()=>library.length===2))
    for(const tab of tabs)assert.deepEqual(await ids(tab),[third,second])
    assert.equal(await a.locator('#library input:checked').count(),1)
    assert.ok(await a.locator('#library input').last().isChecked())
    await both(async(tab,i)=>{
      await tab.click('#arcade')
      await tab.locator('#stages button').nth(i).click()
    })
    await both(tab=>tab.click('#mission button:first-child'))
    await both(tab=>tab.waitForFunction(()=>completed.size===2))
    const remaining=await b.evaluate(()=>puzzle.title)
    await a.click('#mission .won')
    await both(tab=>tab.waitForFunction(()=>completed.size===1))
    await b.reload()
    assert.deepEqual(await b.evaluate(()=>[...completed]),[remaining])
    assert.deepEqual(await ids(b),[third,second])
    console.log('雙分頁同名存題、勾選、刪除、集星及取消完成通過')
  }finally{await browser.close()}
})()
