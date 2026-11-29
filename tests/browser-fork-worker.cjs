const { chromium } = require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const args=JSON.parse(process.argv[2]);
 const size=(args.find(x=>x.startsWith('--window-size='))||'--window-size=1280,1000').split('=')[1].split(',').map(Number);
 let origin;
 const server=http.createServer((req,res)=>{try {const pathname=decodeURIComponent(new URL(req.url,origin).pathname);let data=fs.readFileSync(pathname);const ext=path.extname(pathname);const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[ext];if(mime){res.setHeader('Content-Type',mime);data=data.toString().replaceAll('file://',origin)}res.end(data)}catch(e){res.statusCode=404;res.end(String(e))}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files']});
 try {
 const page=await browser.newPage({viewport:{width:size[0],height:size[1]}});
 page.on('pageerror',e=>process.stderr.write('PAGEERROR '+e.message+'\n'));
 await page.goto(args.at(-1).replace('file://',origin));
 await page.waitForFunction(()=>['PASS','FAIL'].includes(document.body.dataset.result) || document.body.dataset.servoResult,{},{timeout:18000}).catch(()=>{});
 if(args.at(-1).includes('inav-output-servos-')) {
   const assert=require('node:assert/strict');
   const report=await page.evaluate(()=>JSON.parse(decodeURIComponent(escape(atob(document.body.dataset.servoResult)))));
   assert.equal(report.ok,true,report.error);
   await page.evaluate(()=>{
     const container=document.createElement('div');container.id='content';document.body.append(container);
     container.append(document.querySelector('.tab-motors'));
     self.cleanupServoControls?.();FC.SERVO_CONFIG=[{min:1000,middle:1500,max:2000,rate:100},{min:500,middle:600,max:700,rate:100}];
     process_servos();live(false);sent.length=0;
   });
   const mobileRoot=path.resolve(__dirname,'..');
   await page.evaluate(async url=>{await import(url)},origin+mobileRoot+'/shim/servo-touch.js');
   await page.waitForSelector('.android-servo-steps');
   assert.equal(await page.locator('.android-servo-steps button').count(),24);
   const steps=page.locator('#servo-config-table td.middle .android-servo-steps').first();
   const plus=steps.locator('button').nth(2);
   await plus.click();await page.waitForTimeout(80);
   assert.equal(await page.evaluate(()=>value(0,'middle')),1501);
   await steps.locator('button').nth(3).click();
   assert.equal(await page.evaluate(()=>value(0,'middle')),1511,'plus ten');
   await steps.locator('button').nth(0).click();
   assert.equal(await page.evaluate(()=>value(0,'middle')),1501,'minus ten');
   await steps.locator('button').nth(1).click();
   assert.equal(await page.evaluate(()=>value(0,'middle')),1500,'minus one');
   await plus.click();
   assert.equal(await page.evaluate(()=>sent.length),0,'Live off must not write');
   await page.evaluate(()=>{live(true);sent.length=0});
   await plus.click();await page.waitForTimeout(100);
   assert.equal(await page.evaluate(()=>value(0,'middle')),1502);
   assert.equal(await page.evaluate(()=>servoFrames().length),2,'one action writes one batch of two servos');
   assert.equal(await page.evaluate(()=>eepromFrames().length),0,'touch steps must not save EEPROM');
   await page.evaluate(()=>{live(false);range(0,500,1500,2500);sent.length=0});
   await page.locator('#servo-config-table td.min .android-servo-steps button').first().click();
   assert.equal(await page.evaluate(()=>value(0,'min')),500,'minimum clamps');
   await page.evaluate(()=>{input(0,'middle').disabled=true});
   await page.waitForFunction(()=>document.querySelector('#servo-config-table td.middle .android-servo-steps button').disabled);
   process.stderr.write('PASS Android servo touch controls: one/ten step, limits, Live batch, no EEPROM, disabled\n');
 }
 process.stdout.write(await page.content());
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
