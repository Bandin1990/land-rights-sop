(() => {
  'use strict';
  const example = window.REFERENCE_DATA;
  const sop = window.SOP_DATA;
  if (!example || !sop) { document.querySelector('main').textContent = 'ไม่พบข้อมูลแผนผัง กรุณาเปิด index.html พร้อมไฟล์ reference-data.js และ knowledge.js'; return; }
  const {REGIMES,WIZARD_NODES}=example;
  const {knowledge,commonSources,commonLaws,parallelTexts}=sop;
  const guides=window.CASE_GUIDES||{};
  const casePdfs=window.CASE_PDFS||{};
  const $=selector=>document.querySelector(selector);
  const lawNames=[
    [/พ\.ร\.ป\.\s*กสม\.|พ\.ร\.บ\.ประกอบรัฐธรรมนูญว่าด้วย\s*กสม\./g,'พระราชบัญญัติประกอบรัฐธรรมนูญว่าด้วยคณะกรรมการสิทธิมนุษยชนแห่งชาติ พ.ศ. 2560'],
    [/พ\.ร\.บ\.\s*จัดตั้งศาลปกครองฯ/g,'พระราชบัญญัติจัดตั้งศาลปกครองและวิธีพิจารณาคดีปกครอง พ.ศ. 2542'],
    [/พ\.ร\.บ\.\s*(?:คณะกรรมการนโยบายที่ดินแห่งชาติ|คทช\.)\s*(?:พ\.ศ\.)?\s*2562/g,'พระราชบัญญัติคณะกรรมการนโยบายที่ดินแห่งชาติ พ.ศ. 2562'],
    [/พ\.ร\.บ\.\s*อุทยาน(?:แห่งชาติ|ฯ)?(?:\s*(?:พ\.ศ\.)?\s*2562)?/g,'พระราชบัญญัติอุทยานแห่งชาติ พ.ศ. 2562'],
    [/พ\.ร\.บ\.\s*สงวน(?:และคุ้มครองสัตว์ป่า|ฯ)?(?:\s*(?:พ\.ศ\.)?\s*2562)?/g,'พระราชบัญญัติสงวนและคุ้มครองสัตว์ป่า พ.ศ. 2562'],
    [/พ\.ร\.บ\.\s*ป่าสงวน(?:แห่งชาติ|ฯ)?(?:\s*(?:พ\.ศ\.)?\s*2507)?/g,'พระราชบัญญัติป่าสงวนแห่งชาติ พ.ศ. 2507'],
    [/พ\.ร\.บ\.\s*ป่าไม้\s*(?:พ\.ศ\.)?\s*2484/g,'พระราชบัญญัติป่าไม้ พุทธศักราช 2484'],
    [/พ\.ร\.บ\.\s*(?:การ)?ปฏิรูปที่ดิน(?:เพื่อเกษตรกรรม|ฯ)?(?:\s*(?:พ\.ศ\.)?\s*2518)?/g,'พระราชบัญญัติการปฏิรูปที่ดินเพื่อเกษตรกรรม พ.ศ. 2518'],
    [/พ\.ร\.บ\.\s*จัดที่ดินเพื่อการครองชีพ\s*(?:พ\.ศ\.)?\s*2511/g,'พระราชบัญญัติจัดที่ดินเพื่อการครองชีพ พ.ศ. 2511'],
    [/พ\.ร\.บ\.\s*ที่ราชพัสดุ\s*(?:พ\.ศ\.)?\s*2562/g,'พระราชบัญญัติที่ราชพัสดุ พ.ศ. 2562'],
    [/พ\.ร\.บ\.\s*(?:ส่งเสริมการบริหารจัดการ)?ทรัพยากรทางทะเล(?:และชายฝั่ง|ฯ)?\s*(?:พ\.ศ\.)?\s*2558/g,'พระราชบัญญัติส่งเสริมการบริหารจัดการทรัพยากรทางทะเลและชายฝั่ง พ.ศ. 2558'],
    [/พ\.ร\.บ\.\s*ทางหลวง(?:\s*(?:พ\.ศ\.)?\s*2535)?/g,'พระราชบัญญัติทางหลวง พ.ศ. 2535'],
    [/พ\.ร\.บ\.\s*(?:การ)?ชลประทาน(?:หลวง|ฯ)?\s*(?:พ\.ศ\.)?\s*2485/g,'พระราชบัญญัติการชลประทานหลวง พุทธศักราช 2485'],
    [/พ\.ร\.บ\.\s*จัดวางการรถไฟ(?:และทางหลวง|ฯ)?\s*(?:พ\.ศ\.)?\s*2464/g,'พระราชบัญญัติจัดวางการรถไฟและทางหลวง พระพุทธศักราช 2464'],
    [/พ\.ร\.บ\.\s*รถไฟฯ\s*2464/g,'พระราชบัญญัติจัดวางการรถไฟและทางหลวง พระพุทธศักราช 2464'],
    [/พ\.ร\.บ\.\s*(?:ว่าด้วยการ)?เวนคืน(?:และการได้มาซึ่งอสังหาริมทรัพย์|ฯ)?(?:\s*(?:พ\.ศ\.)?\s*2562)?/g,'พระราชบัญญัติว่าด้วยการเวนคืนและการได้มาซึ่งอสังหาริมทรัพย์ พ.ศ. 2562'],
    [/พ\.ร\.บ\.\s*ลักษณะปกครองท้องที่\s*2457/g,'พระราชบัญญัติลักษณะปกครองท้องที่ พระพุทธศักราช 2457'],
    [/พ\.ร\.บ\.\s*วิธีปฏิบัติราชการทางปกครอง\s*พ\.ศ\.\s*2539/g,'พระราชบัญญัติวิธีปฏิบัติราชการทางปกครอง พ.ศ. 2539']
  ];
  function clearWording(value){
    let result=String(value??'');
    for(const [pattern,name] of lawNames)result=result.replace(pattern,name);
    return result
      .replace(/พ\.ร\.บ\./g,'พระราชบัญญัติ')
      .replace(/ป\.พ\.พ\./g,'ประมวลกฎหมายแพ่งและพาณิชย์')
      .replace(/ป\.ที่ดิน/g,'ประมวลกฎหมายที่ดิน')
      .replace(/พ\.ร\.ฎ\./g,'พระราชกฤษฎีกา')
      .replace(/มติ\s*ครม\./g,'มติคณะรัฐมนตรี')
      .replace(/ม\.\s*(?=\d)/g,'มาตรา ')
      .replace(/(^|[\s;·])รัฐธรรมนูญ(?=\s|$)/g,'$1รัฐธรรมนูญแห่งราชอาณาจักรไทย พุทธศักราช 2560')
      .replace(/([\s·])ทางหลวง\s*2535/g,'$1พระราชบัญญัติทางหลวง พ.ศ. 2535')
      .replace(/([\s·])ชลประทานหลวง\s*2485/g,'$1พระราชบัญญัติการชลประทานหลวง พุทธศักราช 2485')
      .replace(/\bICESCR\b/g,'กติการะหว่างประเทศว่าด้วยสิทธิทางเศรษฐกิจ สังคม และวัฒนธรรม')
      .replace(/\bCESCR GC\s*(\d+)\b/g,'ความเห็นทั่วไปฉบับที่ $1 ของคณะกรรมการว่าด้วยสิทธิทางเศรษฐกิจ สังคม และวัฒนธรรม')
      .replace(/\bGC\s*(\d+)\b/g,'ความเห็นทั่วไปฉบับที่ $1')
      .replace(/ฉบับหลวง/g,'หลักฐานทะเบียนที่ดินที่สำนักงานที่ดินเก็บไว้');
  }
  const escRaw=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const esc=value=>escRaw(clearWording(value));
  const readable=value=>String(value??'').replace(/^(?:ELSE IF|ELSE|IF)\s*/i,'').trim();
  const safeLink=(label,url)=>`<a href="${escRaw(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>`;
  const supportType={private:'private',conservation_forest:'forest',reserved_forest:'forest',mangrove:'forest',alro:'alro',settlement:'alro',public_domain:'public',treasury:'treasury',infrastructure:'project',expropriation:'project'};
  const extraLaws={
    mangrove:[['พระราชบัญญัติส่งเสริมการบริหารจัดการทรัพยากรทางทะเลและชายฝั่ง พ.ศ. 2558','https://ratchakitcha.soc.go.th/documents/2036560.pdf']],
    settlement:[['พระราชบัญญัติจัดที่ดินเพื่อการครองชีพ พ.ศ. 2511 (คลังกฎหมายกรมส่งเสริมสหกรณ์)','https://cpd.go.th/images/Law_books.pdf#page=297']],
    infrastructure:[['พระราชบัญญัติทางหลวง พ.ศ. 2535 และกฎหมายที่เกี่ยวข้อง (กรมทางหลวง)','https://www.doh.go.th/content/290'],['พระราชบัญญัติการชลประทานหลวง พุทธศักราช 2485 (กรมชลประทาน)','https://water.rid.go.th/hwm/imp/RidAreaUsing/info/Rule/prb2485.pdf']]
  };
  const extraSources={
    mangrove:[['ระบบข้อมูลทรัพยากรทางทะเลและชายฝั่ง','https://bigdata.dmcr.go.th/','ค้นพื้นที่ชายฝั่งและข้อมูลประกอบ','ขอประกาศเขตและแผนที่ท้ายกฎหมายจากกรม ทช.']],
    settlement:[['กรมส่งเสริมสหกรณ์','https://www.cpd.go.th/','ค้นข้อมูลนิคมสหกรณ์และหน่วยงานในพื้นที่','ขอทะเบียนสมาชิกและเอกสารจัดที่ดินรายแปลงจากนิคม']],
    infrastructure:[['กรมทางหลวง','https://www.doh.go.th/','ค้นโครงการและหน่วยงานเจ้าของทาง','ขอแผนที่เขตทางและผลรังวัดรับรอง'],['กรมชลประทาน','https://www.rid.go.th/','ค้นโครงการชลประทานและหน่วยงานเจ้าของพื้นที่','ขอแผนที่แนวคลองและเอกสารการได้ที่ดิน']]
  };
  let activeRegime='private';
  let activeSlot=1;
  let mode='flow';
  let wizStack=[{id:'start',label:'เริ่มต้น'}];
  let fontScale=Number(localStorage.getItem('landSopFontScale'))||1;
  fontScale=Math.min(1.3,Math.max(1,Math.round(fontScale*10)/10));
  let theme=localStorage.getItem('landSopTheme')==='dark'?'dark':'light';
  let wasMobile=innerWidth<=960;
  function applyDisplay(){
    document.documentElement.style.fontSize=`${16*fontScale}px`;
    document.documentElement.dataset.theme=theme;
    $('#fontScale').textContent=`${Math.round(fontScale*100)}%`;
    $('#fontDecrease').disabled=fontScale<=1;
    $('#fontIncrease').disabled=fontScale>=1.3;
    $('#themeToggle').querySelector('span').textContent=theme==='light'?'โหมดสว่าง':'โหมดมืด';
    $('#themeToggle').setAttribute('aria-label',theme==='light'?'เปลี่ยนเป็นโหมดมืด':'เปลี่ยนเป็นโหมดสว่าง');
    $('#themeToggle').setAttribute('aria-pressed',String(theme==='dark'));
    document.documentElement.style.setProperty('--header-height',`${$('.app-header').getBoundingClientRect().height}px`);
  }

  function setSidebar(open){
    $('#shell').classList.toggle('sidebar-closed',!open);
    $('#menuToggle').setAttribute('aria-expanded',String(open));
    $('#sidebarScrim').hidden=!open || innerWidth>960;
  }
  function renderNav(){
    const q=$('#search').value.trim().toLocaleLowerCase('th');
    const matches=REGIMES.filter(r=>[r.name,r.sub,r.group,r.law,r.agency,...r.pills,...r.nodes.map(n=>n.title)].join(' ').toLocaleLowerCase('th').includes(q));
    let last='';
    $('#typeNav').innerHTML=matches.length?matches.map(r=>{
      const group=r.group!==last?`<div class="nav-group">${esc(r.group)}</div>`:'';last=r.group;
      return `${group}<button type="button" class="nav-item ${activeRegime===r.id&&mode==='flow'?'active':''}" data-regime="${r.id}"><span class="nav-num">${esc(r.num)}</span><span><strong>${esc(r.name)}</strong><small>${esc(r.sub)}</small></span></button>`;
    }).join(''):'<p class="nav-empty">ไม่พบประเภทที่ดิน ลองคำค้นอื่น</p>';
  }
  function flowCard(node,slot,kind,pill=''){
    return `<button type="button" class="flow-card ${kind} ${activeSlot===slot?'active':''}" data-slot="${slot}" aria-pressed="${activeSlot===slot}"><span class="flow-card-index">${slot===0?'เริ่มต้น':slot===1?'ประเด็นที่ต้องแยก':`ทางเลือก ${slot-1} · ${esc(readable(pill))}`}</span><strong>${esc(node.title)}</strong><small>${esc(node.sub)}</small>${node.next?`<span class="flow-next">${esc(readable(node.next))}</span>`:''}<span class="flow-open">อ่านรายละเอียด <span aria-hidden="true">→</span></span></button>`;
  }
  function renderResources(reg){
    const id=supportType[reg.id], k=knowledge[id];
    let specificLaws=k?.laws||[];
    let specificSources=k?.sources||[];
    if(reg.id==='conservation_forest'){specificLaws=specificLaws.slice(1);specificSources=specificSources.filter(x=>x[0].includes('อนุรักษ์'));}
    if(reg.id==='reserved_forest'){specificLaws=specificLaws.slice(0,1);specificSources=specificSources.filter(x=>!x[0].includes('อนุรักษ์'));}
    if(['mangrove','settlement','infrastructure'].includes(reg.id)){specificLaws=[];specificSources=[];}
    const laws=[...commonLaws,...specificLaws,...(extraLaws[reg.id]||[])];
    const uniqueLaws=[...new Map(laws.map(x=>[x[1],x])).values()];
    $('#lawLinks').innerHTML=uniqueLaws.map(([name,url])=>`<div class="resource-row">${safeLink(name,url)}</div>`).join('');
    $('#parallelLinks').innerHTML=[...(parallelTexts[id]||[]),...(sop.originalRightsTexts||[])].map(([name,url])=>`<div class="resource-row">${safeLink(name,url)}</div>`).join('');
    const sources=[...commonSources.map(x=>[x.name,x.url,x.use,x.request]),...specificSources,...(extraSources[reg.id]||[])];
    $('#sourceLinks').innerHTML=[...new Map(sources.map(x=>[x[1],x])).values()].map(([name,url,use,request])=>`<div class="source-row">${safeLink(name,url)}<p>${esc(use)}</p><small>${esc(request)}</small></div>`).join('');
    $('#rightsInline').textContent=k?.rights?clearWording(`กรอบสิทธิที่ต้องพิจารณา: ${k.rights}`):'';
  }
  function renderGuide(reg){
    const guide=guides[reg.id];
    const detail=window.DETAILED_GUIDES?.[reg.id];
    if(!guide){$('.case-guide').hidden=true;return;}
    $('.case-guide').hidden=false;
    $('.guide-focus').hidden=!detail;
    $('#guideFocus').textContent=detail?clearWording(detail.focus):'';
    $('#guideFrame').textContent=clearWording(guide.frame).replace(/;\s*/g,'\n');
    $('#guideChecks').innerHTML=(detail?.steps||guide.checks).map(item=>`<li>${esc(item)}</li>`).join('');
    $('#guideEvidence').innerHTML=(detail?.evidence||guide.evidence).map(item=>`<li>${esc(item)}</li>`).join('');
    $('#guideDecisionList').innerHTML=detail?detail.outcomes.map(item=>`<article class="guide-decision guide-decision-${escRaw(item.kind)}"><strong>${esc(item.label)}</strong><p>${esc(item.text)}</p></article>`).join(''):guide.decision.map((item,i)=>`<div class="guide-decision guide-decision-${i}">${esc(item)}</div>`).join('');
    $('#guideCases').innerHTML=guide.cases.map(([number,status,summary,id])=>{
      const kind=status.startsWith('ละเมิด')?'violation':status.startsWith('ยัง')?'unproven':status.startsWith('เสี่ยง')?'risk':'closed';
      const pdfId=casePdfs[number];
      const pdfLink=pdfId?`<a class="guide-pdf-link" href="https://drive.google.com/file/d/${escRaw(pdfId)}/view" target="_blank" rel="noopener noreferrer" aria-label="เปิด PDF ต้นฉบับรายงานที่ ${esc(number)}">PDF ต้นฉบับ <span aria-hidden="true">↗</span></a>`:'';
      return `<article class="guide-case"><div><span class="guide-status ${kind}">${esc(status)}</span><strong>รายงานที่ ${esc(number)}</strong></div><p>${esc(summary)}</p><div class="guide-case-links">${pdfLink}<a href="https://docs.google.com/document/d/${escRaw(id)}/edit" target="_blank" rel="noopener noreferrer">ฉบับถอดข้อความ <span aria-hidden="true">↗</span></a></div></article>`;
    }).join('');
  }
  function renderInspector(reg){
    const n=reg.nodes[activeSlot]||reg.nodes[1];
    $('#inspectLabel').textContent=`${reg.num} / ${activeSlot<2?'จุดตรวจ':'ทางเลือก '+(activeSlot-1)}`;
    $('#inspectTitle').textContent=clearWording(n.title);
    $('#inspectSub').textContent=clearWording(n.sub);
    $('#inspectDesc').textContent=clearWording(n.desc);
    $('#inspectEvidence').textContent=clearWording(n.evidence);
    $('#inspectAction').textContent=clearWording(n.action);
    $('#inspectLaw').textContent=clearWording(n.law);
    $('#inspectAgency').textContent=clearWording(n.agency);
    $('#inspectDeadline').textContent=clearWording(n.deadline);
    $('#inspectNextWrap').hidden=!n.next;
    $('#inspectNext').textContent=clearWording(readable(n.next));
  }
  function renderFlow(){
    const reg=REGIMES.find(r=>r.id===activeRegime)||REGIMES[0];
    $('#heroGroup').textContent=clearWording(reg.group);
    $('#heroTitle').textContent=clearWording(reg.name);
    $('#heroSub').textContent=clearWording(reg.sub);
    $('#heroLaw').textContent=clearWording(reg.law);
    $('#heroAgency').textContent=clearWording(reg.agency);
    $('#heroNum').textContent=reg.num;
    $('#flowStart').innerHTML=flowCard(reg.nodes[0],0,'start')+flowCard(reg.nodes[1],1,'decision');
    $('#branchGrid').innerHTML=[2,3,4].map((slot,i)=>flowCard(reg.nodes[slot],slot,`branch branch-${i}`,reg.pills[i])).join('');
    renderInspector(reg);
    renderGuide(reg);
    renderResources(reg);
    renderNav();
  }
  function renderWizard(){
    const current=wizStack.at(-1),node=WIZARD_NODES[current.id];
    $('#wizardCrumbs').innerHTML=wizStack.map((step,i)=>`<span>${i?'<i>›</i>':''}${esc(step.label)}</span>`).join('');
    $('#wizardProgress').textContent=node.verdict?'ปลายทาง':`คำถามที่ ${wizStack.length}`;
    $('#wizardBack').disabled=wizStack.length<=1;
    $('#wizardOpenFlow').hidden=!node.verdict;
    if(node.verdict){
      $('#wizardBody').innerHTML=`<div class="wizard-result ${node.risk?'risk':''}"><span class="eyebrow">พบสายตรวจสอบที่เกี่ยวข้อง</span><h2>${esc(node.title)}</h2><p>${esc(node.desc)}</p><div class="result-meta"><div><small>กฎหมายจากไฟล์ตัวอย่าง</small><span>${esc(node.law)}</span></div><div><small>หน่วยงาน</small><span>${esc(node.agency)}</span></div><div><small>ระยะเวลาจากไฟล์ตัวอย่าง</small><span>${esc(node.deadline)}</span></div></div><p class="result-note">ตรวจเอกสารและกฎหมายที่มีผลในวันเกิดเหตุ ก่อนใช้กับสำนวนจริง</p></div>`;
      $('#wizardOpenFlow').dataset.regime=node.regimeId;
    } else {
      $('#wizardBody').innerHTML=`<div class="wizard-question"><h2>${esc(node.q)}</h2><p>${esc(node.hint)}</p></div><div class="wizard-options">${node.options.map((opt,i)=>`<button type="button" class="wizard-option" data-next="${esc(opt.next)}" data-label="${esc(opt.label)}"><span>ทางเลือก ${i+1}</span><strong>${esc(opt.label)}</strong><small>${esc(opt.desc)}</small><b>เลือกทางนี้ <span aria-hidden="true">→</span></b></button>`).join('')}</div>`;
    }
  }
  function setMode(next){
    mode=next;
    const isFlow=next==='flow';
    $('#flowView').hidden=!isFlow;$('#wizardView').hidden=isFlow;
    $('#flowTab').classList.toggle('active',isFlow);$('#wizardTab').classList.toggle('active',!isFlow);
    $('#flowTab').setAttribute('aria-selected',String(isFlow));$('#wizardTab').setAttribute('aria-selected',String(!isFlow));
    if(isFlow)renderFlow();else{renderWizard();renderNav();}
    window.scrollTo({top:0,behavior:'smooth'});
  }
  document.addEventListener('click',e=>{
    const regime=e.target.closest('[data-regime]');
    if(regime){activeRegime=regime.dataset.regime;activeSlot=1;setMode('flow');if(innerWidth<=960)setSidebar(false);return;}
    const slot=e.target.closest('[data-slot]');
    if(slot){activeSlot=Number(slot.dataset.slot);renderFlow();$('#inspector').scrollIntoView({behavior:'smooth',block:'start'});return;}
    const answer=e.target.closest('[data-next]');
    if(answer){wizStack.push({id:answer.dataset.next,label:answer.dataset.label});renderWizard();$('#wizardView').scrollIntoView({behavior:'smooth',block:'start'});return;}
  });
  $('#flowTab').addEventListener('click',()=>setMode('flow'));
  $('#wizardTab').addEventListener('click',()=>setMode('wizard'));
  $('#wizardBack').addEventListener('click',()=>{if(wizStack.length>1){wizStack.pop();renderWizard();}});
  $('#wizardReset').addEventListener('click',()=>{wizStack=[{id:'start',label:'เริ่มต้น'}];renderWizard();});
  $('#wizardOpenFlow').addEventListener('click',e=>{activeRegime=e.currentTarget.dataset.regime;activeSlot=1;setMode('flow');});
  $('#menuToggle').addEventListener('click',()=>setSidebar($('#shell').classList.contains('sidebar-closed')));
  $('#sidebarScrim').addEventListener('click',()=>setSidebar(false));
  $('#search').addEventListener('input',()=>{renderNav();if($('#search').value.trim())setSidebar(true);});
  $('#fontDecrease').addEventListener('click',()=>{fontScale=Math.max(1,Math.round((fontScale-.1)*10)/10);localStorage.setItem('landSopFontScale',fontScale);applyDisplay();});
  $('#fontIncrease').addEventListener('click',()=>{fontScale=Math.min(1.3,Math.round((fontScale+.1)*10)/10);localStorage.setItem('landSopFontScale',fontScale);applyDisplay();});
  $('#themeToggle').addEventListener('click',()=>{theme=theme==='light'?'dark':'light';localStorage.setItem('landSopTheme',theme);applyDisplay();});
  window.addEventListener('resize',()=>{const mobile=innerWidth<=960;if(mobile!==wasMobile){setSidebar(!mobile);wasMobile=mobile;}$('#sidebarScrim').hidden=!mobile||$('#shell').classList.contains('sidebar-closed');document.documentElement.style.setProperty('--header-height',`${$('.app-header').getBoundingClientRect().height}px`);});
  if(innerWidth<=960)setSidebar(false);
  applyDisplay();
  renderFlow();
})();
