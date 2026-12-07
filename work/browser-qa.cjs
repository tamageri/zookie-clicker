const {chromium}=require('/tmp/zookie-qa/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch();
try{
for(const width of [1440,1024,811,810,390,320]){
 const page=await browser.newPage({viewport:{width,height:width<811?844:900},isMobile:width<811,hasTouch:width<811,deviceScaleFactor:.5});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8000/',{waitUntil:'networkidle'});
 const dims=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,assets:[...document.images].every(i=>i.complete&&i.naturalWidth>0),font:document.fonts.check('16px "Press Start 2P"')}));
 assert.equal(dims.width,width);
 assert.equal(dims.scroll,width);
 assert(dims.assets);
 if(width===1440||width===390){
 const jpeg=await page.screenshot({path:'/tmp/zookie-shots/'+width+'.jpg',fullPage:true,type:'jpeg',quality:65});
 console.log('REVIEW_START_'+width);
 console.log(jpeg.toString('base64').match(/.{1,120}/g).join('\n'));
 console.log('REVIEW_END_'+width);
 }
 for(let i=0;i<15;i++)await page.locator('#portrait').click();
 await page.getByRole('button',{name:'Buy Turbo Zookie for 15 Z'}).click();
 await page.locator('#portrait').click();
 assert.equal(await page.locator('#balance').innerText(),'000,002');
 await page.getByRole('button',{name:'Equip Turbo Zookie'}).click();
 await page.reload();
 assert.equal(await page.locator('#balance').innerText(),'000,002');
 assert.equal(await page.locator('#zookie').getAttribute('src'),'assets/turbo.png');
 assert.deepEqual(errors,[]);
 console.log(width, dims);
 await page.close();
}
} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});