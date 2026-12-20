const {chromium}=require('playwright'),{createServer}=require('node:http'),{readFile}=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const server=createServer(async(req,res)=>{try{const file=path.resolve(process.cwd(),'docs',req.url==='/'?'index.html':req.url.slice(1));if(!file.startsWith(path.resolve(process.cwd(),'docs')+path.sep)){res.statusCode=403;res.end();return;}const ext=path.extname(file);res.setHeader('Content-Type',({'html':'text/html','.html':'text/html','.js':'text/javascript','.json':'application/json'})[ext]||'text/plain');res.end(await readFile(file));}catch{res.statusCode=404;res.end('not found')}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{browser=await chromium.launch({headless:true});
 for (const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  const base='http://127.0.0.1:'+server.address().port;
  const errs=[];page.on('pageerror',e=>errs.push(e.message));
  await page.goto(base+'/');
  await page.locator('a[href="alliances.html"]').click();
  await page.locator('#products article').filter({hasText:'長榮星空聯盟環球酬賓機票'}).waitFor();
  await page.locator('#date').fill('2026-12-20');
  await page.locator('#routeCategory').selectOption('europe');
  await page.locator('#segments').fill('1');
  await page.locator('#cabin').selectOption('eco');
  const eva=page.locator('#products article').filter({hasText:'長榮／立榮自營：亞洲－歐洲'});
  await eva.getByText('50,000 哩／每人（不含稅費）').waitFor();
  await page.locator('#cabin').selectOption('biz');
  await eva.getByText('75,000 哩／每人（不含稅費）').waitFor();
  await page.locator('#kind').selectOption('return');
  await page.locator('#segments').fill('4');
  await page.locator('#stops').fill('2');
  assert.match(await eva.innerText(),/規則不符/);
  assert.doesNotMatch(await eva.innerText(),/哩／每人/);
  await page.locator('#alliance').selectOption('天合聯盟');
  await page.locator('#date').fill('2026-12-28');
  await page.locator('#stops').fill('1');
  const ci=page.locator('#products article').filter({hasText:'華航天合聯盟獎勵（新制）'});
  assert.match(await ci.innerText(),/規則不符/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2),false,'alliance horizontal overflow');
  await page.locator('nav a[href="oneworld.html"]').click();
  await page.locator('#legs .leg').first().waitFor();
  assert.match(await page.locator('#result').innerText(),/初步規則檢查通過/);
  await page.locator('#asia').click();
  assert.equal(await page.locator('#legs .leg').count(),4);
  assert.match(await page.locator('#result').innerText(),/初步規則檢查通過/);
  await page.locator('#clear').click();
  assert.match(await page.locator('#result').innerText(),/至少兩個航段/);
  assert.equal(errs.length,0,errs.join('\n'));
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
  assert.equal(overflow,false,'mobile horizontal overflow');
  console.log('PASS '+viewport.width+'px: homepage link, alliance data, EVA eco/biz, invalid stopovers, CI new-rule rejection, multi-city planner and input cleared');
  await page.close();
 }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
