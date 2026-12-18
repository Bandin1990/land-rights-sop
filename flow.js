(() => {
  'use strict';
  const example = window.REFERENCE_DATA;
  const sop = window.SOP_DATA;
  if (!example || !sop) { document.querySelector('main').textContent = 'ไม่พบข้อมูลแผนผัง กรุณาเปิด index.html พร้อมไฟล์ reference-data.js และ knowledge.js'; return; }
  const {REGIMES,WIZARD_NODES}=example;
  const {knowledge,commonSources,commonLaws,parallelTexts}=sop;
  const guides=window.CASE_GUIDES||{};
  const $=selector=>document.querySelector(selector);
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const readable=value=>String(value??'').replace(/^(?:ELSE IF|ELSE|IF)\s*/i,'').trim();
  const safeLink=(label,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>`;
  const supportType={private:'private',conservation_forest:'forest',reserved_forest:'forest',mangrove:'forest',alro:'alro',settlement:'alro',public_domain:'public',treasury:'treasury',infrastructure:'project',expropriation:'project'};
  const extraLaws={
    mangrove:[['พ.ร.บ.ทรัพยากรทางทะเลและชายฝั่ง พ.ศ. 2558 (กรม ทช.)','https://newweb.dmcr.go.th/detailAll/32590/nws/255']],
    settlement:[['พ.ร.บ.จัดที่ดินเพื่อการครองชีพ (คลังกฎหมายกรมส่งเสริมสหกรณ์)','https://cpd.go.th/images/Law_books.pdf#page=297']],
    infrastructure:[['พ.ร.บ.ทางหลวงและกฎหมายเกี่ยวข้อง (กรมทางหลวง)','https://www.doh.go.th/content/290'],['พ.ร.บ.การชลประทานหลวง พ.ศ. 2485 (กรมชลประทาน)','https://water.rid.go.th/hwm/imp/RidAreaUsing/info/Rule/prb2485.pdf']]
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
    $('#rightsInline').textContent=k?.rights?`กรอบสิทธิที่ต้องพิจารณา: ${k.rights}`:'';
  }
  function renderGuide(reg){
    const guide=guides[reg.id];
    if(!guide){$('.case-guide').hidden=true;return;}
    $('.case-guide').hidden=false;
    $('#guideFrame').textContent=guide.frame;
    $('#guideChecks').innerHTML=guide.checks.map(item=>`<li>${esc(item)}</li>`).join('');
    $('#guideEvidence').innerHTML=guide.evidence.map(item=>`<li>${esc(item)}</li>`).join('');
    $('#guideDecisionList').innerHTML=guide.decision.map((item,i)=>`<div class="guide-decision guide-decision-${i}">${esc(item)}</div>`).join('');
    $('#guideCases').innerHTML=guide.cases.map(([number,status,summary,id])=>{
      const kind=status.startsWith('ละเมิด')?'violation':status.startsWith('ยัง')?'unproven':status.startsWith('เสี่ยง')?'risk':'closed';
      return `<article class="guide-case"><div><span class="guide-status ${kind}">${esc(status)}</span><strong>รายงานที่ ${esc(number)}</strong></div><p>${esc(summary)}</p><a href="https://docs.google.com/document/d/${esc(id)}/edit" target="_blank" rel="noopener noreferrer">อ่านฉบับถอดข้อความ <span aria-hidden="true">↗</span></a></article>`;
    }).join('');
  }
  function renderInspector(reg){
    const n=reg.nodes[activeSlot]||reg.nodes[1];
    $('#inspectLabel').textContent=`${reg.num} / ${activeSlot<2?'จุดตรวจ':'ทางเลือก '+(activeSlot-1)}`;
    $('#inspectTitle').textContent=n.title;
    $('#inspectSub').textContent=n.sub;
    $('#inspectDesc').textContent=n.desc;
    $('#inspectEvidence').textContent=n.evidence;
    $('#inspectAction').textContent=n.action;
    $('#inspectLaw').textContent=n.law;
    $('#inspectAgency').textContent=n.agency;
    $('#inspectDeadline').textContent=n.deadline;
    $('#inspectNextWrap').hidden=!n.next;
    $('#inspectNext').textContent=readable(n.next);
  }
  function renderFlow(){
    const reg=REGIMES.find(r=>r.id===activeRegime)||REGIMES[0];
    $('#heroGroup').textContent=reg.group;
    $('#heroTitle').textContent=reg.name;
    $('#heroSub').textContent=reg.sub;
    $('#heroLaw').textContent=reg.law;
    $('#heroAgency').textContent=reg.agency;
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
