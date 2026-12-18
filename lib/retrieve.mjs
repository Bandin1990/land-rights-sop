import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const index=JSON.parse(fs.readFileSync(path.join(root,'knowledge-index.json'),'utf8'));
const driveRoot='1KmDvUYYVhKhlbzHAMrN6f1ECRiEoqTO0';
const driveCache=new Map();
const stop=new Set(['การ','ที่','และ','ของ','ใน','ได้','ให้','โดย','จาก','หรือ','กับ','เพื่อ','ตาม','กรณี','สิทธิ','ที่ดิน']);
const tokens=text=>[...new Set((String(text).toLowerCase().match(/[ก-๙a-z0-9]{2,}/g)||[]).filter(x=>!stop.has(x)))];
const landWords={private:/เอกชน|โฉนด|รังวัด|แนวเขต/,conservation_forest:/อุทยาน|อนุรักษ์|เขตรักษาพันธุ์|ทวงคืนผืนป่า/,reserved_forest:/ป่าสงวน|ป่าไม้ถาวร|ทวงคืนผืนป่า/,mangrove:/ป่าชายเลน|ชายฝั่ง/,alro:/สปก|ส\.ป\.ก|ปฏิรูปที่ดิน/,settlement:/นิคม|สหกรณ์/,public_domain:/ที่สาธารณะ|นสล|น\.ส\.ล|สาธารณประโยชน์/,treasury:/ราชพัสดุ|ธนารักษ์/,infrastructure:/ทางหลวง|รถไฟ|ชลประทาน|คลอง|เขตทาง/,expropriation:/เวนคืน|ค่าทดแทน/};
const domainWords=['ป่าสงวน','อุทยาน','เวนคืน','ราชพัสดุ','ปฏิรูปที่ดิน','ส.ป.ก.','ป่าชายเลน','นิคม','สาธารณประโยชน์','ทางหลวง','รถไฟ','ชลประทาน','รื้อถอน','ค่าทดแทน','เอกสารสิทธิ','แนวเขต','ทำกิน'];
const score=(doc,terms,landType)=>{
  const hay=`${doc.title} ${doc.text}`.toLowerCase();
  let n=doc.landType===landType?9:0;
  for(const term of terms)if(hay.includes(term))n+=term.length>5?3:1;
  if(doc.kind==='precedent')n+=2;
  return n;
};
export function retrieve(query,{landType,limit=8}={}){
  const terms=tokens(query).slice(0,35);
  return index.documents.map(doc=>({doc,rank:score(doc,terms,landType)})).filter(x=>x.rank>0).sort((a,b)=>b.rank-a.rank).slice(0,limit).map(x=>x.doc);
}
export function knowledgeStats(){return {count:index.documents.length,scope:index.scope,generatedAt:index.generatedAt};}

export async function discoverDrive(accessToken,query,{landType,fetcher=fetch,limit=4}={}){
  if(!accessToken)return [];
  const cacheKey=createHash('sha256').update(accessToken).digest('hex');
  let cached=driveCache.get(cacheKey);
  if(!cached||cached.until<Date.now()){
    const files=[],queue=[driveRoot],seen=new Set();
    while(queue.length&&seen.size<100){
      const folder=queue.shift();if(seen.has(folder))continue;seen.add(folder);
      let pageToken='';
      do{
        const q=`'${folder}' in parents and trashed = false`;
        const url=new URL('https://www.googleapis.com/drive/v3/files');
        url.searchParams.set('q',q);url.searchParams.set('pageSize','1000');url.searchParams.set('fields','nextPageToken,files(id,name,mimeType,webViewLink)');
        if(pageToken)url.searchParams.set('pageToken',pageToken);
        const response=await fetcher(url.toString(),{headers:{Authorization:`Bearer ${accessToken}`},signal:AbortSignal.timeout(15000)});
        if(!response.ok)throw new Error(response.status===401?'สิทธิ์เชื่อม Google Drive หมดอายุ กรุณาเชื่อมใหม่':'อ่านรายการเอกสารใน Drive ไม่สำเร็จ โปรดตรวจสิทธิ์เข้าถึงโฟลเดอร์');
        const body=await response.json();
        for(const file of body.files||[]){
          if(file.mimeType==='application/vnd.google-apps.folder'){
            if(!file.name?.startsWith('_ไฟล์สำรอง'))queue.push(file.id);
          }else if(file.mimeType==='application/vnd.google-apps.document'||file.mimeType==='text/plain'||file.mimeType==='text/markdown')files.push(file);
        }
        pageToken=body.nextPageToken||'';
      }while(pageToken);
    }
    cached={files,until:Date.now()+10*60*1000};driveCache.set(cacheKey,cached);
  }
  const terms=[...tokens(query).slice(0,25),...domainWords.filter(word=>query.includes(word))];
  const ranked=cached.files.map(file=>{
    const name=file.name.toLowerCase();let rank=0;
    for(const term of terms)if(name.includes(term))rank+=term.length>5?4:2;
    if(name.includes('clean.md'))rank+=2;
    if(landWords[landType]?.test(name))rank+=7;
    return {file,rank};
  }).filter(row=>row.rank>2).sort((a,b)=>b.rank-a.rank).slice(0,limit);
  return ranked.map(({file})=>({id:`DRIVE-${file.id}`,kind:'drive',title:file.name,url:file.webViewLink||`https://drive.google.com/file/d/${file.id}/view`,fileId:file.id,mimeType:file.mimeType,text:`รายการจากคลัง Drive: ${file.name}. ยังต้องอ่านเนื้อหาเต็มก่อนใช้เป็นหลักฐานอ้างอิง.`}));
}

const driveId=url=>String(url||'').match(/\/d\/([\w-]+)/)?.[1];
export async function hydrateDrive(documents,accessToken,{fetcher=fetch,maxDocuments=4}={}){
  if(!accessToken)return documents.map(doc=>({...doc,fullTextLoaded:false}));
  const direct=documents.filter(doc=>doc.fileId);
  const indexed=documents.filter(doc=>!doc.fileId&&driveId(doc.transcriptUrl||doc.url));
  const selected=[...direct.slice(0,Math.min(2,maxDocuments)),...indexed.slice(0,maxDocuments-Math.min(2,direct.length))];
  const loaded=new Map();
  for(const doc of selected){
    const id=doc.fileId||driveId(doc.transcriptUrl||doc.url);
    const operation=doc.mimeType?.startsWith('text/')?'?alt=media':'/export?mimeType=text%2Fplain';
    const url=`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}${operation}`;
    try{
      const response=await fetcher(url,{headers:{Authorization:`Bearer ${accessToken}`},signal:AbortSignal.timeout(12000)});
      if(!response.ok)continue;
      const text=(await response.text()).slice(0,24000);
      if(text.trim())loaded.set(doc.id,{...doc,text,fullTextLoaded:true});
    }catch{}
  }
  return documents.map(doc=>loaded.get(doc.id)||{...doc,fullTextLoaded:false});
}
