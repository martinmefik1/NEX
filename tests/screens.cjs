const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 const page=await b.newPage({viewport:{width:414,height:810}});
 await page.route('**/*',r=>r.abort());
 await page.setContent('<h1>NEX</h1>');
 console.log('Chrome ready',b.version());
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
