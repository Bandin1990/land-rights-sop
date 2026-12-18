import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import config from './api/config.js';
import analyze from './api/analyze.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.ttf':'font/ttf','.md':'text/markdown; charset=utf-8'};
const port=Number(process.env.PORT||8787);
const host=process.env.HOST||'127.0.0.1';
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const response={setHeader:(key,value)=>res.setHeader(key,value),status(code){res.statusCode=code;return this;},json(value){res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(value));}};
  if(url.pathname==='/api/config')return config(req,response);
  if(url.pathname==='/api/analyze'){
    let body='';
    try{
      for await(const chunk of req){body+=chunk;if(body.length>24*1024*1024)throw new Error('คำขอใหญ่เกินกำหนด');}
      req.body=JSON.parse(body);
      return await analyze(req,response);
    }catch(error){return response.status(error.message==='คำขอใหญ่เกินกำหนด'?413:400).json({error:error.message});}
  }
  let pathname;
  try{pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);}catch{res.statusCode=400;res.end('Bad request');return;}
  const full=path.resolve(root,`.${pathname}`);
  if(!full.startsWith(root+path.sep)||!types[path.extname(full)]||/\\(?:lib|scripts|api)\\/.test(full)||path.basename(full)==='knowledge-index.json'){
    res.statusCode=404;res.end('Not found');return;
  }
  try{const data=await fs.readFile(full);res.setHeader('Content-Type',types[path.extname(full)]);res.end(data);}catch{res.statusCode=404;res.end('Not found');}
});
server.listen(port,host,()=>console.log(`SOP AI: http://${host}:${port}/ai.html`));
