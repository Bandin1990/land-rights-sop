import {createPublicKey,verify} from 'node:crypto';

let cached={keys:[],until:0};
const b64=value=>Buffer.from(value.replace(/-/g,'+').replace(/_/g,'/'),'base64');

export async function verifyTeamToken(token,{clientId=process.env.GOOGLE_CLIENT_ID,allowedEmails=process.env.TEAM_EMAILS,fetcher=fetch}={}){
  if(!clientId||!allowedEmails)throw new Error('ยังไม่ได้ตั้งค่าบัญชีทีม');
  if(typeof token!=='string'||token.length>12000||token.split('.').length!==3)throw new Error('กรุณาลงชื่อเข้าใช้ใหม่');
  const [headerPart,payloadPart,signaturePart]=token.split('.');
  let header,payload;
  try{header=JSON.parse(b64(headerPart));payload=JSON.parse(b64(payloadPart));}catch{throw new Error('ข้อมูลลงชื่อเข้าใช้ไม่ถูกต้อง');}
  if(header.alg!=='RS256'||!header.kid)throw new Error('วิธียืนยันตัวตนไม่ถูกต้อง');
  if(Date.now()>cached.until){
    const response=await fetcher('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('ตรวจสอบบัญชี Google ไม่สำเร็จ');
    const jwks=await response.json();
    cached={keys:jwks.keys||[],until:Date.now()+Math.min(3600,Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||3600))*1000};
  }
  const key=cached.keys.find(item=>item.kid===header.kid&&item.kty==='RSA');
  if(!key||!verify('RSA-SHA256',Buffer.from(`${headerPart}.${payloadPart}`),createPublicKey({key,format:'jwk'}),b64(signaturePart)))throw new Error('ลายมือชื่อบัญชี Google ไม่ถูกต้อง');
  if(!['accounts.google.com','https://accounts.google.com'].includes(payload.iss)||payload.aud!==clientId||Number(payload.exp)*1000<Date.now()||payload.email_verified!==true)throw new Error('บัญชี Google หมดอายุหรือไม่ตรงกับระบบ');
  const email=String(payload.email||'').toLowerCase();
  const allow=new Set(allowedEmails.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean));
  if(!allow.has(email))throw new Error('บัญชีนี้ยังไม่ได้รับสิทธิ์ใช้งาน');
  return {email,name:payload.name||email};
}
