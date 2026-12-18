const stages=[
  ['plan','กำหนดประเด็นตรวจสอบ','แยกคำร้องเป็นประเด็นที่พิสูจน์ได้ พร้อมแผนขอข้อมูลและผู้ที่ต้องรับฟัง'],
  ['record','รวบรวมและบันทึกข้อเท็จจริง','จัดสิ่งที่ยืนยันได้ คำกล่าวอ้าง และหลักฐานขัดกันให้ตรวจย้อนกลับได้'],
  ['rights','วิเคราะห์การละเมิดสิทธิ','เชื่อมพฤติการณ์ของรัฐ กฎหมาย กรอบสิทธิ ผลกระทบ และข้อที่ยังต้องตรวจ'],
  ['opinion','ร่างความเห็นและข้อเสนอแนะ','ทำร่างความเห็นเจ้าหน้าที่แยกจากมติ กสม. และระบุข้อเสนอที่ติดตามผลได้'],
  ['investigation_report','ร่างรายงานผลการตรวจสอบ','เรียบเรียงที่มา วิธีตรวจ ข้อเท็จจริง การวิเคราะห์ ผลและข้อเสนอเป็นรายประเด็น'],
  ['law_report','ร่างรายงานข้อเสนอแก้กฎหมาย','แยกปัญหาตัวบทจากการบังคับใช้ เปรียบเทียบทางเลือกและเสนอสาระที่ต้องแก้']
];
const $=selector=>document.querySelector(selector);
const state={stage:0,config:null,idToken:'',driveToken:'',results:{},busy:false};

function status(message,error=false){$('#aiStatus').textContent=message;$('#aiStatus').classList.toggle('error',error);}
function refresh(){
  const [id,title,hint]=stages[state.stage];
  $('#stageTitle').textContent=title;$('#stageHint').textContent=hint;$('#stageCount').textContent=`${String(state.stage+1).padStart(2,'0')} / 06`;
  $('#aiStages').innerHTML='';
  stages.forEach(([key,label],i)=>{const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.stage=key;button.setAttribute('aria-current',i===state.stage?'step':'false');button.classList.toggle('done',Boolean(state.results[key]));const num=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');button.prepend(num);button.onclick=()=>{state.stage=i;refresh();};$('#aiStages').append(button);});
  $('#runAI').disabled=state.busy||!state.config?.teamConfigured||!state.config?.providerConfigured||!state.idToken;
  $('#nextStage').disabled=state.stage===stages.length-1||!state.results[id];
  $('#downloadDraft').disabled=!state.results[id];
  renderResult(state.results[id]);
}
function addText(parent,tag,text,className){const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;parent.append(node);return node;}
function renderResult(payload){
  const area=$('#aiResult');area.replaceChildren();area.hidden=!payload;if(!payload)return;
  const {result,sources}=payload;
  addText(area,'h3',result.title);addText(area,'p',result.summary,'summary');
  const map=new Map(sources.map(source=>[source.id,source]));
  for(const section of result.sections){const article=document.createElement('article');addText(article,'h4',section.heading);addText(article,'p',section.text);if(section.sourceIds.length){const cites=addText(article,'div','','ai-cites');for(const id of section.sourceIds){const source=map.get(id);if(!source)continue;const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=`${id} ↗`;link.title=source.title;cites.append(link);}}area.append(article);}
  const checks=addText(area,'div','','ai-checks');for(const [title,items] of [['หลักฐานหรือข้อมูลที่ยังขาด',result.missingEvidence],['ขั้นต่อไปที่เสนอ',result.nextActions]]){const box=document.createElement('div');addText(box,'h4',title);const list=addText(box,'ul','');for(const item of items)addText(list,'li',item);checks.append(box);}
  const sourceBox=addText(area,'div','','ai-sources');addText(sourceBox,'h4','แหล่งความรู้ที่ AI ได้รับ');for(const source of sources){const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=`${source.id} · ${source.title} ↗`;sourceBox.append(link);addText(sourceBox,'small',source.fullTextLoaded?'อ่านเนื้อหาจาก Drive แล้ว':'ใช้ข้อมูลดัชนีเท่านั้น');}
}
function setupNotice(){
  const missing=[];if(!state.config?.teamConfigured)missing.push('ยังไม่ได้ตั้งค่า Google OAuth Client ID และรายชื่อสมาชิกทีม');if(!state.config?.providerConfigured)missing.push('ยังไม่ได้ตั้งค่าผู้ให้บริการ AI');
  $('#setupNotice').textContent=missing.length?`ระบบ AI ยังไม่พร้อมใช้งานจริง: ${missing.join(' · ')}. เปิดอ่านหน้าเว็บและเตรียมสำนวนได้ แต่ยังวิเคราะห์ไม่ได้`:`ระบบพร้อมใช้งาน · คลังความรู้คัดสรร ${state.config.knowledge.count} รายการ · เอกสารเต็มใน Drive จะใช้ได้เมื่อเชื่อม Drive`;
  $('#setupNotice').classList.toggle('warn',Boolean(missing.length));
}
async function initialize(){
  try{const response=await fetch('/api/config',{cache:'no-store'});if(!response.ok)throw new Error('ไม่พบบริการ AI');state.config=await response.json();}catch{state.config={teamConfigured:false,providerConfigured:false,knowledge:{count:0}};}
  if(state.config.provider==='gemini'){$('#caseFiles').accept='.pdf,.txt,.md';$('.ai-field-help').textContent='PDF, TXT หรือ Markdown สูงสุด 5 ไฟล์ ไฟล์ละ 8 MB รวม 16 MB ถ้ามี Word กรุณาแปลงเป็น PDF ก่อนแนบ';}
  setupNotice();refresh();
  if(!state.config.googleClientId)return;
  const wait=setInterval(()=>{
    if(!window.google?.accounts?.id)return;
    clearInterval(wait);
    google.accounts.id.initialize({client_id:state.config.googleClientId,callback:response=>{
      state.idToken=response.credential||'';
      try{const claims=JSON.parse(atob(state.idToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));$('#accountName').textContent=claims.email||'ลงชื่อเข้าใช้แล้ว';}catch{$('#accountName').textContent='ลงชื่อเข้าใช้แล้ว';}
      $('#driveConnect').disabled=!state.idToken;status('ลงชื่อเข้าใช้แล้ว เชื่อม Drive เพื่อให้ AI อ่านเอกสารต้นทาง');refresh();
    }});
    google.accounts.id.renderButton($('#googleButton'),{theme:'outline',size:'large',text:'signin_with',width:260});
  },200);
  setTimeout(()=>clearInterval(wait),15000);
}
$('#driveConnect').addEventListener('click',()=>{
  if(!state.config?.googleClientId||!window.google?.accounts?.oauth2)return;
  const client=google.accounts.oauth2.initTokenClient({client_id:state.config.googleClientId,scope:'https://www.googleapis.com/auth/drive.readonly',callback:response=>{
    if(response.error){status('เชื่อม Drive ไม่สำเร็จ กรุณาลองใหม่',true);return;}
    state.driveToken=response.access_token||'';$('#driveStatus').textContent=state.driveToken?'เชื่อม Drive แล้ว · ระบบจะอ่านข้อความที่บัญชีนี้มีสิทธิ์เข้าถึง':'ยังไม่เชื่อม Drive';
  }});client.requestAccessToken({prompt:'consent'});
});
$('#caseFiles').addEventListener('change',()=>{const list=$('#fileList');list.replaceChildren();for(const file of $('#caseFiles').files)addText(list,'span',`${file.name} · ${(file.size/1024/1024).toFixed(1)} MB`);});
async function encodedFiles(){const files=[...$('#caseFiles').files];if(files.length>5)throw new Error('แนบได้ไม่เกิน 5 ไฟล์');if(files.reduce((sum,file)=>sum+file.size,0)>16*1024*1024)throw new Error('ไฟล์รวมเกิน 16 MB');return Promise.all(files.map(async file=>{if(file.size>8*1024*1024)throw new Error(`${file.name} เกิน 8 MB`);const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return {name:file.name,base64:btoa(binary)};}));}
$('#runAI').addEventListener('click',async()=>{
  const caseText=$('#caseText').value.trim();if(caseText.length<20){status('กรุณาใส่เรื่องร้องเรียนอย่างน้อย 20 ตัวอักษร',true);$('#caseText').focus();return;}
  state.busy=true;refresh();status('กำลังอ่านข้อมูลและจัดทำร่าง กรุณารอสักครู่...');
  try{
    const files=await encodedFiles();const stage=stages[state.stage][0];const previous=Object.entries(state.results).map(([key,value])=>({stage:key,summary:value.result.summary}));
    const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${state.idToken}`,...(state.driveToken?{'X-Drive-Token':state.driveToken}:{})},body:JSON.stringify({stage,caseText,landType:$('#landType').value,files,previous})});
    const payload=await response.json();if(!response.ok)throw new Error(payload.error||`เซิร์ฟเวอร์ตอบ ${response.status}`);
    state.results[stage]=payload;status(payload.sources.some(x=>x.fullTextLoaded)?'ร่างเสร็จแล้ว · ตรวจลิงก์ต้นทางและหลักฐานก่อนนำไปใช้':'ร่างเสร็จแล้ว · ระบบใช้เฉพาะดัชนี กรุณาเชื่อม Drive และวิเคราะห์ใหม่เพื่ออ่านต้นฉบับ');refresh();
  }catch(error){status(error.message||'วิเคราะห์ไม่สำเร็จ',true);}finally{state.busy=false;refresh();}
});
$('#nextStage').addEventListener('click',()=>{if(state.stage<stages.length-1){state.stage++;refresh();$('#stageTitle').scrollIntoView({behavior:'smooth'});}});
$('#downloadDraft').addEventListener('click',()=>{const payload=state.results[stages[state.stage][0]];if(!payload)return;const {result,sources}=payload;const sourceMap=new Map(sources.map(x=>[x.id,x]));const markdown=[`# ${result.title}`,result.summary,...result.sections.map(s=>`## ${s.heading}\n\n${s.text}\n\n${s.sourceIds.map(id=>`[${id}] ${sourceMap.get(id)?.url||''}`).join('\n')}`),'## หลักฐานที่ยังขาด',...result.missingEvidence.map(x=>`- ${x}`),'## ขั้นต่อไป',...result.nextActions.map(x=>`- ${x}`),'\nร่างเพื่อการตรวจทานของเจ้าหน้าที่ ยังไม่ใช่มติ กสม.'].join('\n\n');const blob=new Blob([markdown],{type:'text/markdown;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=`ร่าง-${stages[state.stage][0]}.md`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
initialize();
