import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync('reference-data.js','utf8'),sandbox,{timeout:1000});
const {REGIMES,WIZARD_NODES}=sandbox.window.REFERENCE_DATA;
vm.runInNewContext(fs.readFileSync('case-data.js','utf8'),sandbox,{timeout:1000});
vm.runInNewContext(fs.readFileSync('guide-detail.js','utf8'),sandbox,{timeout:1000});
vm.runInNewContext(fs.readFileSync('process-data.js','utf8'),sandbox,{timeout:1000});
const guides=sandbox.window.CASE_GUIDES;
const details=sandbox.window.DETAILED_GUIDES;
const process=sandbox.window.PROCESS_GUIDE;
const pdfs=sandbox.window.CASE_PDFS;

test('all ten types retain the five decision nodes and three branches',()=>{
  assert.equal(REGIMES.length,10);
  for(const r of REGIMES){assert.equal(r.nodes.length,5,r.id);assert.equal(r.pills.length,3,r.id);}
});

test('wizard choices lead to defined nodes and every type is reachable',()=>{
  const pending=['start'],seen=new Set(),reached=new Set();
  while(pending.length){
    const id=pending.shift();if(seen.has(id))continue;seen.add(id);
    const node=WIZARD_NODES[id];assert.ok(node,`missing ${id}`);
    if(node.verdict){reached.add(node.regimeId);continue;}
    assert.ok(node.options.length>0,id);
    for(const option of node.options){assert.ok(WIZARD_NODES[option.next],`${id} -> ${option.next}`);pending.push(option.next);}
  }
  assert.deepEqual([...reached].sort(),Array.from(REGIMES,r=>r.id).sort());
});

test('each land type has sourced fact finding and decision guidance',()=>{
  assert.deepEqual(Object.keys(guides).sort(),Array.from(REGIMES,r=>r.id).sort());
  for(const r of REGIMES){
    const guide=guides[r.id];
    assert.ok(guide.frame.length>50,r.id);
    assert.ok(guide.checks.length>=4,r.id);
    assert.ok(guide.evidence.length>=4,r.id);
    assert.ok(guide.decision.length>=3,r.id);
    assert.ok(guide.cases.length>=1,r.id);
    for(const [number,status,summary,id] of guide.cases){
      assert.ok(number&&status&&summary,r.id);
      assert.match(id,/^[\w-]{25,}$/);
      assert.match(pdfs[number],/^[\w-]{25,}$/,`missing source PDF for ${number}`);
    }
  }
});

test('detailed guidance covers every land type and each distinct outcome',()=>{
  assert.deepEqual(Object.keys(details).sort(),Array.from(REGIMES,r=>r.id).sort());
  const kinds=new Set(['violation','unproven','pending','closed','remedy']);
  for(const r of REGIMES){
    const detail=details[r.id];
    assert.ok(detail.focus.length>70,r.id);
    assert.ok(detail.steps.length>=6,r.id);
    assert.ok(detail.evidence.length>=5,r.id);
    assert.ok(detail.outcomes.length>=4,r.id);
    for(const outcome of detail.outcomes){
      assert.ok(kinds.has(outcome.kind),r.id);
      assert.ok(outcome.label.length>5&&outcome.text.length>70,r.id);
    }
  }
});

test('six common SOP stages cover both report tracks and source documents',()=>{
  assert.deepEqual(Array.from(process.stages,s=>s.id),['plan','record','rights','opinion','investigation_report','law_report']);
  for(const stage of process.stages){
    assert.ok(stage.actions.length>=6,stage.id);
    assert.ok(stage.record.length>=3,stage.id);
    assert.ok(stage.gate.length>80,stage.id);
    assert.ok(stage.output.length>20,stage.id);
  }
  assert.equal(process.stages[4].outline.length,6);
  assert.equal(process.stages[5].outline.length,6);
  assert.ok(process.sources.length>=4);
});
