import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {verifyTeamToken} from './lib/auth.mjs';
import {retrieve,knowledgeStats,discoverDrive,hydrateDrive} from './lib/retrieve.mjs';
import {analyze} from './api/analyze.js';
import {validateFiles,generate} from './lib/providers.mjs';

test('curated Drive-linked index returns traceable precedents',()=>{
  assert.ok(knowledgeStats().count>=40);
  const rows=retrieve('ป่าสงวนทับที่ดินเกษตรกร ส.ป.ก.',{landType:'reserved_forest'});
  assert.ok(rows.some(row=>row.kind==='precedent'&&row.url.startsWith('https://drive.google.com/')));
  assert.ok(rows.every(row=>row.id&&row.title&&row.url));
});

test('connected Drive finds nested case files and reads selected text',async()=>{
  const fetcher=async url=>{
    const address=String(url);
    if(address.includes('/export?'))return {ok:true,text:async()=>'[หน้า 1] ผลการตรวจสอบที่ดินป่าสงวน'};
    const query=new URL(address).searchParams.get('q');
    return {ok:true,json:async()=>({files:query.includes('1KmDvUYYVhKhlbzHAMrN6f1ECRiEoqTO0')?[{id:'child',name:'รายงานตรวจสอบ',mimeType:'application/vnd.google-apps.folder'}]:[{id:'doc-1',name:'รายงานป่าสงวนทับที่ดิน.clean.md',mimeType:'application/vnd.google-apps.document',webViewLink:'https://docs.google.com/document/d/doc-1/edit'}]})};
  };
  const rows=await discoverDrive('test-access-token','ป่าสงวนทับที่ดิน',{landType:'reserved_forest',fetcher});
  assert.equal(rows[0].id,'DRIVE-doc-1');
  const hydrated=await hydrateDrive(rows,'test-access-token',{fetcher});
  assert.equal(hydrated[0].fullTextLoaded,true);
  assert.match(hydrated[0].text,/หน้า 1/);
});

test('Google token must be signed, current, and on the team allowlist',async()=>{
  const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const jwk=publicKey.export({format:'jwk'});jwk.kid='key-1';jwk.kty='RSA';
  const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const header=b64({alg:'RS256',kid:'key-1'});
  const payload=b64({iss:'https://accounts.google.com',aud:'client-123',exp:Math.floor(Date.now()/1000)+600,email_verified:true,email:'team@example.com'});
  const data=`${header}.${payload}`;
  const token=`${data}.${sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url')}`;
  const fetcher=async()=>({ok:true,headers:{get:()=>null},json:async()=>({keys:[jwk]})});
  assert.equal((await verifyTeamToken(token,{clientId:'client-123',allowedEmails:'team@example.com',fetcher})).email,'team@example.com');
  await assert.rejects(()=>verifyTeamToken(token,{clientId:'client-123',allowedEmails:'other@example.com',fetcher}),/สิทธิ์/);
});

test('analysis keeps uploaded facts separate and removes invented citations',async()=>{
  let modelPrompt='';
  const result=await analyze(
    {stage:'plan',caseText:'ชาวบ้านร้องว่าหน่วยงานประกาศเขตป่าสงวนทับที่ทำกินเดิมและจะรื้อถอน',landType:'reserved_forest',files:[],previous:[]},
    {idToken:'mock',auth:async()=>({email:'team@example.com'}),model:async prompt=>{
      modelPrompt=prompt;
      return {title:'แผนตรวจ',summary:'ต้องพิสูจน์แนวเขตและวันครอบครอง',sections:[{heading:'ประเด็น',text:'ให้ขอแผนที่ท้ายกฎหมาย',sourceIds:['FAKE','SOP-reserved_forest']}],missingEvidence:['ผลรังวัด'],nextActions:['ขอเอกสาร']};
    }}
  );
  assert.match(modelPrompt,/ชาวบ้านร้อง/);
  assert.match(modelPrompt,/เอกสารอ้างอิง/);
  assert.deepEqual(result.result.sections[0].sourceIds,['SOP-reserved_forest']);
  assert.equal(result.user.email,'team@example.com');
  await assert.rejects(()=>analyze({stage:'plan',caseText:'สั้น'},{auth:async()=>({email:'team@example.com'})}),/20/);
});

test('provider request carries files server-side without storing response',async()=>{
  const files=validateFiles([{name:'คำร้อง.txt',base64:Buffer.from('ข้อเท็จจริง').toString('base64')}]);
  let sent;
  const fetcher=async(url,options)=>{sent={url,headers:options.headers,body:JSON.parse(options.body)};return {ok:true,json:async()=>({output:[{content:[{type:'output_text',text:JSON.stringify({title:'ผล',summary:'สรุป',sections:[],missingEvidence:[],nextActions:[]})}]}]})};};
  const result=await generate('ทดสอบ',files,{provider:'openai',key:'test-key',fetcher});
  assert.equal(sent.body.store,false);
  assert.equal(sent.body.input[0].content.length,2);
  assert.equal(result.title,'ผล');
});
