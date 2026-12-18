import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sandbox={window:{}};
for(const file of ['reference-data.js','case-data.js','guide-detail.js','knowledge.js','process-data.js']){
  vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox,{filename:file,timeout:2000});
}
const {REGIMES}=sandbox.window.REFERENCE_DATA;
const guides=sandbox.window.CASE_GUIDES;
const details=sandbox.window.DETAILED_GUIDES;
const pdfs=sandbox.window.CASE_PDFS;
const sop=sandbox.window.SOP_DATA;
const process=sandbox.window.PROCESS_GUIDE;
const rows=[];
const supportType={private:'private',conservation_forest:'forest',reserved_forest:'forest',mangrove:'forest',alro:'alro',settlement:'alro',public_domain:'public',treasury:'treasury',infrastructure:'project',expropriation:'project'};
for(const regime of REGIMES){
  const g=guides[regime.id],d=details[regime.id];
  rows.push({id:`SOP-${regime.id}`,kind:'sop',landType:regime.id,title:`แนวตรวจสอบ ${regime.name}`,url:'https://bandin1990.github.io/land-rights-sop/',text:[d.focus,g.frame,...d.steps,...d.evidence,...d.outcomes.map(o=>`${o.label}: ${o.text}`)].join('\n')});
  for(const [number,status,summary,docId] of g.cases){
    if(rows.some(x=>x.id===`NHRCT-${number}`))continue;
    rows.push({id:`NHRCT-${number}`,kind:'precedent',landType:regime.id,title:`รายงานผลการตรวจสอบ กสม. ที่ ${number}`,url:`https://drive.google.com/file/d/${pdfs[number]}/view`,transcriptUrl:`https://docs.google.com/document/d/${docId}/edit`,text:`${status} — ${summary}. ใช้เทียบแนววินิจฉัยในข้อเท็จจริงเฉพาะเรื่อง ตรวจ PDF ต้นฉบับก่อนอ้างเลขหน้า.`});
  }
  for(const [name,url] of sop.parallelTexts[supportType[regime.id]]||[]){
    if(rows.some(x=>x.url===url))continue;
    rows.push({id:`RIGHT-${rows.length+1}`,kind:'human_rights',landType:regime.id,title:name,url,text:`เอกสารสิทธิมนุษยชนแปลคู่ขนาน: ${name}. ข้อความฉบับเต็มอยู่ที่ลิงก์ต้นทาง; ดัชนีนี้มีเฉพาะชื่อและหัวข้อ ห้ามอ้างข้อบทหรือย่อหน้าจากดัชนีนี้.`});
  }
}
for(const [name,url] of sop.commonLaws){
  rows.push({id:`LAW-${rows.length+1}`,kind:'law',title:name,url,text:`กฎหมายไทย: ${name}. ตรวจมาตราและฉบับที่ใช้ในวันเกิดเหตุจากต้นฉบับ.`});
}
for(const stage of process.stages){
  rows.push({id:`WORK-${stage.id}`,kind:'workflow',title:stage.title,url:'https://bandin1990.github.io/land-rights-sop/#processTitle',text:[stage.goal,...stage.actions,stage.gate,stage.output].join('\n')});
}
fs.writeFileSync(path.join(root,'knowledge-index.json'),JSON.stringify({generatedAt:new Date().toISOString(),scope:'ดัชนีคัดสรรจากคู่มือและรายงานที่ตรวจอ่านแล้ว ไม่ใช่เนื้อหาเต็มทุกไฟล์ใน Drive',documents:rows},null,2)+'\n');
console.log(`Wrote ${rows.length} cited knowledge records`);
