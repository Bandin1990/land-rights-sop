import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync('reference-data.js','utf8'),sandbox,{timeout:1000});
const {REGIMES,WIZARD_NODES}=sandbox.window.REFERENCE_DATA;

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
