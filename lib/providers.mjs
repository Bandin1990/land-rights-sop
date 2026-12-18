import {systemPrompt} from './workflow.mjs';

const MIMES={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',txt:'text/plain',md:'text/markdown'};
export function validateFiles(files){
  if(!Array.isArray(files)||files.length>5)throw new Error('แนบเอกสารได้ไม่เกิน 5 ไฟล์ต่อครั้ง');
  let total=0;
  return files.map(file=>{
    const name=String(file.name||'').slice(0,180);
    const ext=name.split('.').pop()?.toLowerCase();
    if(!MIMES[ext])throw new Error(`ชนิดไฟล์ ${name} ยังไม่รองรับ`);
    if(typeof file.base64!=='string'||!file.base64.match(/^[A-Za-z0-9+/=]+$/))throw new Error(`ข้อมูลไฟล์ ${name} ไม่ถูกต้อง`);
    const size=Math.floor(file.base64.length*3/4);
    if(size>8*1024*1024)throw new Error(`ไฟล์ ${name} เกิน 8 MB`);
    total+=size;
    return {name,mime:MIMES[ext],base64:file.base64};
  }).filter(Boolean).map(file=>{if(total>16*1024*1024)throw new Error('ไฟล์รวมเกิน 16 MB');return file;});
}
function parseJson(text){
  try{return JSON.parse(text);}catch{throw new Error('AI ส่งข้อมูลที่อ่านเป็น JSON ไม่ได้ กรุณาลองอีกครั้ง');}
}
async function requestOpenAI(prompt,files,{fetcher=fetch,key=process.env.OPENAI_API_KEY,model=process.env.OPENAI_MODEL||'gpt-6.1-terra'}={}){
  if(!key)throw new Error('ยังไม่ได้ตั้งค่า OpenAI API key บนเซิร์ฟเวอร์');
  const content=[{type:'input_text',text:prompt}];
  for(const file of files){
    if(file.mime==='text/plain'||file.mime==='text/markdown')content.push({type:'input_text',text:`ไฟล์ ${file.name}:\n${Buffer.from(file.base64,'base64').toString('utf8').slice(0,100000)}`});
    else content.push({type:'input_file',filename:file.name,file_data:`data:${file.mime};base64,${file.base64}`,...(file.mime==='application/pdf'?{detail:'low'}:{})});
  }
  const response=await fetcher('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,store:false,instructions:systemPrompt,input:[{role:'user',content}],text:{format:{type:'json_object'}},max_output_tokens:7000}),signal:AbortSignal.timeout(120000)});
  const body=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(`OpenAI ตอบกลับ ${response.status}: ${String(body.error?.message||'ตรวจสอบการตั้งค่าและลองใหม่').slice(0,300)}`);
  const output=body.output?.flatMap(item=>item.content||[]).find(part=>part.type==='output_text')?.text||body.output_text;
  if(!output)throw new Error('OpenAI ไม่ส่งข้อความผลลัพธ์');
  return parseJson(output);
}
async function requestGemini(prompt,files,{fetcher=fetch,key=process.env.GEMINI_API_KEY,model=process.env.GEMINI_MODEL||'gemini-3.8-flash'}={}){
  if(!key)throw new Error('ยังไม่ได้ตั้งค่า Gemini API key บนเซิร์ฟเวอร์');
  const parts=[{text:prompt}];
  for(const file of files){
    if(file.mime==='application/vnd.openxmlformats-officedocument.wordprocessingml.document')throw new Error('เมื่อใช้ Gemini กรุณาแปลงไฟล์ Word เป็น PDF ก่อนแนบ');
    if(file.mime==='text/plain'||file.mime==='text/markdown')parts.push({text:`ไฟล์ ${file.name}:\n${Buffer.from(file.base64,'base64').toString('utf8').slice(0,100000)}`});
    else parts.push({inline_data:{mime_type:file.mime,data:file.base64}});
  }
  const response=await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:systemPrompt}]},contents:[{role:'user',parts}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:7000}}),signal:AbortSignal.timeout(120000)});
  const body=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(`Gemini ตอบกลับ ${response.status}: ${String(body.error?.message||'ตรวจสอบการตั้งค่าและลองใหม่').slice(0,300)}`);
  const output=body.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join('');
  if(!output)throw new Error('Gemini ไม่ส่งข้อความผลลัพธ์');
  return parseJson(output);
}
export async function generate(prompt,files,options={}){
  const provider=options.provider||process.env.AI_PROVIDER;
  if(provider==='openai')return requestOpenAI(prompt,files,options);
  if(provider==='gemini')return requestGemini(prompt,files,options);
  throw new Error('ยังไม่ได้เลือกผู้ให้บริการ AI บนเซิร์ฟเวอร์');
}
