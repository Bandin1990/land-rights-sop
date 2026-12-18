import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/tongd/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const port=8791;
const server=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),env:{...process.env,PORT:String(port)},stdio:'ignore'});
let browser;
try{
  for(let i=0;i<30;i++){try{const r=await fetch(`http://127.0.0.1:${port}/api/config`);if(r.ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const page=await browser.newPage({viewport:{width:1360,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.google={accounts:{id:{initialize(args){window.__login=args.callback;},renderButton(el){const b=document.createElement('button');b.id='mockLogin';b.textContent='ลงชื่อเข้าใช้ทดสอบ';b.onclick=()=>window.__login({credential:`a.${btoa(JSON.stringify({email:'team@example.com'}))}.b`});el.append(b);}},oauth2:{initTokenClient({callback}){return{requestAccessToken(){callback({access_token:'drive-token'});}}}}}};});
  await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({body:'',contentType:'text/javascript'}));
  await page.route('**/api/config',route=>route.fulfill({json:{googleClientId:'client-123',teamConfigured:true,providerConfigured:true,provider:'openai',knowledge:{count:46}}}));
  await page.route('**/api/analyze',route=>route.fulfill({json:{stage:'plan',user:{email:'team@example.com'},result:{title:'แผนตรวจสอบ',summary:'ควรพิสูจน์แนวเขตและเวลาครอบครอง',sections:[{heading:'ประเด็นที่หนึ่ง',text:'ขอแผนที่ท้ายกฎหมายและผลรังวัดร่วม',sourceIds:['NHRCT-5/2569']}],missingEvidence:['แผนที่ฉบับรับรอง'],nextActions:['ขอข้อมูลจากสำนักงานที่ดิน']},sources:[{id:'NHRCT-5/2569',title:'รายงานผลการตรวจสอบ กสม. ที่ 5/2569',url:'https://drive.google.com/file/d/example/view',kind:'precedent',fullTextLoaded:true}]}}));
  await page.goto(`http://127.0.0.1:${port}/ai.html`);
  await page.locator('#mockLogin').click();
  await page.locator('#driveConnect').click();
  assert.match(await page.locator('#driveStatus').textContent(),/เชื่อม Drive แล้ว/);
  await page.locator('#caseText').fill('ชาวบ้านร้องเรียนว่าประกาศเขตป่าสงวนทับที่ดินทำกินที่ครอบครองมาก่อนและหน่วยงานจะรื้อถอน');
  await page.locator('#runAI').click();
  await page.locator('#aiResult h3').waitFor();
  assert.match(await page.locator('#aiResult').innerText(),/แผนตรวจสอบ/);
  assert.equal(await page.locator('.ai-cites a').count(),1);
  await page.screenshot({path:'ai-desktop.png'});
  await page.locator('#nextStage').click();
  assert.match(await page.locator('#stageTitle').textContent(),/รวบรวม/);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'mobile layout must not overflow');
  await page.screenshot({path:'ai-mobile.png'});
  assert.deepEqual(errors,[]);
  console.log('Passed: Google sign-in, Drive connection, AI result, citations, next stage, and mobile layout');
}finally{if(browser)await browser.close();server.kill();}
