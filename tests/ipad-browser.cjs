const {webkit}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
  const browser=await webkit.launch()
  try{
    for(const viewport of [{width:820,height:1180},{width:1180,height:820}]){
      const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:2})
      page.setDefaultTimeout(5000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e))
      // 舊網址可能還留著上一版的程式，確保新版不再依賴它們。
      await page.route(/\/(app|adventure)\.js$/,route=>route.abort())
      await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/index.html').href)
      const openBox=async()=>{
        assert.equal(await page.locator('nav .active').innerText(),'自由出題')
        assert.ok(await page.locator('#editor').isVisible())
        await page.tap('#box')
        assert.ok(await page.locator('#modal').isVisible())
        assert.equal(await page.locator('#boxGrid input').count(),42)
      }
      await openBox()
      const yellow=page.getByLabel('正方形黃色件數')
      await yellow.fill('3')
      await page.tap('#applyBox')
      assert.ok(await page.locator('#modal').isHidden())
      await page.tap('#arcade')
      assert.ok(await page.locator('#adventure').isVisible())
      await page.reload()
      await openBox()
      assert.equal(await yellow.inputValue(),'3')
      assert.deepEqual(errors,[])
      await page.close()
      console.log('WebKit',browser.version(),viewport,'自由出題、配色與重載通過')
    }
  }finally{await browser.close()}
})()
