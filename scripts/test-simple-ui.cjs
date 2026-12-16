const {chromium}=require('playwright');const assert=require('node:assert/strict');const path=require('path');
require('node:fs').mkdirSync(path.join(process.cwd(),'screenshots'),{recursive:true});
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,geolocation:{latitude:45.44,longitude:12.33,accuracy:10},permissions:['geolocation']});
await context.addInitScript(()=>{localStorage.setItem('smarttravel-welcomed','1')});
await context.route('https://routing.openstreetmap.de/**',async route=>{
 const points=route.request().url().match(/driving\/([^?]+)/)[1].split(';').map(p=>p.split(',').map(Number));const [a,b]=points;
 await route.fulfill({json:{code:'Ok',routes:[{distance:750,duration:540,geometry:{coordinates:[a,[(a[0]+b[0])/2,a[1]],b]},legs:[{steps:[{distance:750,maneuver:{type:'depart'}}]}]}]}})
});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
async function shot(name){await page.waitForTimeout(500);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));await page.screenshot({path:path.join(process.cwd(),'screenshots',name+'.png')});console.log('PASS',name)}
await page.goto('http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});await page.locator('.simple-top h1').waitFor();await page.waitForTimeout(1800);
console.log('city:',await page.locator('.simple-top h1').innerText());await shot('01-today-list');
await page.locator('.simple-tabs button').nth(1).click();await page.waitForTimeout(1200);await shot('02-map-bottom-sheet');
const handle=page.getByRole('button',{name:'Resize itinerary sheet'});await handle.click();assert(await page.locator('.level-2').count());await handle.click();assert(await page.locator('.level-0').count());await handle.click();assert(await page.locator('.level-1').count());console.log('PASS sheet 3 states');
await page.locator('.simple-sheet-list .simple-place-row').first().click();await page.locator('.poi-sheet').waitFor();await page.waitForTimeout(1000);await shot('03-card-stack');
let name=await page.locator('.simple-card-body h2').innerText();await page.getByRole('button',{name:'Next place'}).click();assert.notEqual(await page.locator('.simple-card-body h2').innerText(),name);await page.getByRole('button',{name:'Close place details'}).click();await page.waitForTimeout(400);console.log('PASS card next/close');
await page.locator('.simple-today-sheet .simple-primary').click();await page.locator('.simple-walk').waitFor();await page.waitForTimeout(1800);await shot('04-walking-go');await page.locator('.simple-walk .simple-extra summary').click();await page.getByRole('button',{name:'I’m here'}).click();await page.getByText('You arrived',{exact:true}).waitFor();await shot('07-arrival');await page.locator('.simple-stop').click();console.log('PASS walking & arrival');
await page.locator('.simple-tabs button').nth(2).click();await shot('05-near-me');await page.getByRole('button',{name:'Coffee',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Coffee',exact:true}).getAttribute('aria-pressed'),'true');await page.getByRole('button',{name:'All',exact:true}).click();
await page.locator('.simple-tabs button').nth(3).click();await shot('06-more');await page.getByText('About',{exact:true}).click();assert(await page.getByText('v0.17.0',{exact:true}).isVisible());await page.getByRole('button',{name:'Back',exact:true}).click();
await page.getByRole('button',{name:'Español',exact:true}).click();assert(await page.getByText('Cambiar ciudad',{exact:true}).isVisible());await page.locator('.simple-tabs button').first().click();assert(await page.getByRole('button',{name:'Lista',exact:true}).isVisible());await shot('08-spanish');
await page.locator('.simple-tabs button').nth(3).click();await page.getByText('Configuración',{exact:true}).click();await page.getByText('Modo oscuro',{exact:true}).click();await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByText('Pregúntame',{exact:true}).click();await page.locator('.guide-message.guide').waitFor();await shot('09-dark-chat');
console.log('page errors:',errors);assert.equal(errors.length,0);await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
