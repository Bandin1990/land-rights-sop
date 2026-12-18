(() => {
  'use strict';
  const data=window.PROCESS_GUIDE;
  if(!data)return;
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const list=items=>`<ul>${items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>`;
  const nav=document.querySelector('#processNav');
  const container=document.querySelector('#processStages');
  nav.innerHTML=data.stages.map(stage=>`<a href="#process-${esc(stage.id)}"><span>${esc(stage.number)}</span>${esc(stage.title)}</a>`).join('');
  container.innerHTML=data.stages.map((stage,index)=>`<details class="process-stage" id="process-${esc(stage.id)}" ${index===0?'open':''}><summary><span class="process-number">${esc(stage.number)}</span><span class="process-summary"><small>${esc(stage.tag)}</small><strong>${esc(stage.title)}</strong></span><span class="process-chevron" aria-hidden="true">⌄</span></summary><div class="process-body"><p class="process-goal">${esc(stage.goal)}</p><div class="process-columns"><div><h3>แนวปฏิบัติ</h3><ol>${stage.actions.map(item=>`<li>${esc(item)}</li>`).join('')}</ol></div><div><h3>สิ่งที่ต้องบันทึกหรือแสดงในสำนวน</h3>${list(stage.record)}<div class="process-gate"><strong>จุดตรวจ ก่อนเดินต่อ</strong><p>${esc(stage.gate)}</p></div><div class="process-output"><strong>ผลผลิตของขั้นนี้</strong><p>${esc(stage.output)}</p></div></div></div>${stage.outline?`<div class="process-outline"><h3>โครงรายงานที่ควรอ่านครบก่อนส่ง</h3><div>${stage.outline.map(([title,description])=>`<article><strong>${esc(title)}</strong><p>${esc(description)}</p></article>`).join('')}</div></div>`:''}</div></details>`).join('');
  document.querySelector('#processSources').innerHTML=data.sources.map(([title,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} <span aria-hidden="true">↗</span></a>`).join('');
  nav.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if(!link)return;
    const target=document.querySelector(link.getAttribute('href'));
    if(target)target.open=true;
  });
})();
