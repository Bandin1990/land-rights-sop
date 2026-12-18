import {verifyTeamToken} from '../lib/auth.mjs';
import {retrieve,hydrateDrive,discoverDrive} from '../lib/retrieve.mjs';
import {order,makePrompt,validateResult} from '../lib/workflow.mjs';
import {validateFiles,generate} from '../lib/providers.mjs';

export async function analyze(body,{idToken,driveToken,fetcher=fetch,auth=verifyTeamToken,model=generate}={}){
  const user=await auth(idToken);
  if(!body||typeof body!=='object')throw new Error('ไม่พบข้อมูลคำร้อง');
  const stage=String(body.stage||'');
  if(!order.includes(stage))throw new Error('ขั้นตอนที่เลือกไม่ถูกต้อง');
  const caseText=String(body.caseText||'').trim();
  if(caseText.length<20||caseText.length>30000)throw new Error('กรุณาใส่ข้อความเรื่องร้องเรียน 20–30,000 ตัวอักษร');
  const files=validateFiles(body.files||[]);
  const previous=Array.isArray(body.previous)?body.previous.slice(-5).map(item=>({stage:String(item.stage||''),summary:String(item.summary||'').slice(0,3000)})):[];
  const landType=String(body.landType||'');
  const relevant=retrieve(`${caseText.slice(0,2500)} ${landType}`,{landType,limit:driveToken?4:8});
  if(driveToken){
    const discovered=await discoverDrive(driveToken,`${caseText.slice(0,1200)} ${landType}`,{landType,fetcher,limit:4});
    relevant.push(...discovered);
  }
  const sources=await hydrateDrive(relevant,driveToken,{fetcher});
  const prompt=makePrompt({stage,caseText,previous,sources});
  const raw=await model(prompt,files);
  const result=validateResult(raw,sources.map(s=>s.id));
  return {stage,user:{email:user.email},result,sources:sources.map(({id,title,url,transcriptUrl,kind,fullTextLoaded})=>({id,title,url,transcriptUrl,kind,fullTextLoaded})),driveConnected:Boolean(driveToken)};
}

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST')return res.status(405).json({error:'ใช้ POST เท่านั้น'});
  try{
    const idToken=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
    const driveToken=String(req.headers['x-drive-token']||'');
    const result=await analyze(req.body,{idToken,driveToken});
    return res.status(200).json(result);
  }catch(error){
    const message=String(error.message||'เกิดข้อผิดพลาด');
    const status=/ลงชื่อ|บัญชี|สิทธิ์|ตัวตน|ลายมือชื่อ/.test(message)?401:/ยังไม่ได้ตั้งค่า|ยังไม่ได้เลือก/.test(message)?503:400;
    return res.status(status).json({error:message});
  }
}
