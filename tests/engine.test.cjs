const test=require('node:test'), assert=require('node:assert/strict'), E=require('../engine.js');
const add=(events,id,...actions)=>actions.reduce((x,a)=>E.append(x,id,a),events);
const finish=(events,id)=>add(events,id,...(E.available(E.replay(events),id).includes('approve')?['approve','start','complete']:['start','complete']));
const stage=()=>finish(finish([],'M01'),'M02');
test('initial two ready, seven blocked',()=>{let s=E.initial();assert.equal(E.missions.filter(m=>E.stateOf(s,m.id)==='ready').length,2);assert.equal(E.missions.length,9)});
test('mission graph dependencies ordered earlier or independent',()=>{const ids=E.missions.map(m=>m.id);for(const m of E.missions)for(const d of m.deps)assert.ok(ids.indexOf(d)<ids.indexOf(m.id)&&ids.includes(d))});
for(const [name,id,action] of [['blocked start','M02','start'],['premature approval','M03','approve'],['complete before start','M01','complete'],['failure before start','M01','fail'],['interrupt before start','M01','interrupt'],['retry pending','M01','retry'],['ungated approval','M01','approve'],['unknown mission','BAD','start'],['unknown action','M01','run']]){
  test(name,()=>assert.throws(()=>E.append([],id,action)));
}
test('start increments only attempts',()=>{const s=E.replay(add([],'M01','start'));assert.deepEqual(s.M01,{phase:'running',approved:false,attempts:1})});
test('failure blocks dependents',()=>{const s=E.replay(add([],'M01','start','fail'));assert.equal(E.stateOf(s,'M02'),'waiting');assert.equal(E.stateOf(s,'M01'),'failed')});
test('interruption is not completion',()=>{const s=E.replay(add([],'M01','start','interrupt'));assert.equal(E.stateOf(s,'M01'),'interrupted');assert.equal(E.stateOf(s,'M02'),'waiting')});
test('retry preserves attempts and requires restart',()=>{const x=add([],'M01','start','interrupt','retry');assert.equal(E.stateOf(E.replay(x),'M01'),'ready');assert.throws(()=>E.append(x,'M01','complete'));assert.equal(E.replay(add(x,'M01','start')).M01.attempts,2)});
test('dependency unlocks approval only',()=>{const x=stage();assert.equal(E.stateOf(E.replay(x),'M03'),'approval');assert.throws(()=>E.append(x,'M03','start'))});
test('approval is not completion',()=>{const s=E.replay(add(stage(),'M03','approve'));assert.equal(E.stateOf(s,'M03'),'ready');assert.equal(E.stateOf(s,'M04'),'waiting')});
test('gated failure revokes approval and retry requires new approval',()=>{const x=add(stage(),'M03','approve','start','fail','retry');assert.equal(E.stateOf(E.replay(x),'M03'),'approval');assert.throws(()=>E.append(x,'M03','start'))});
test('gated interruption revokes approval',()=>{const x=add(stage(),'M03','approve','start','interrupt','retry');assert.equal(E.stateOf(E.replay(x),'M03'),'approval')});
test('double start or complete rejected',()=>{const x=add([],'M01','start'), y=add(x,'M01','complete');assert.throws(()=>E.append(x,'M01','start'));assert.throws(()=>E.append(y,'M01','complete'))});
test('completed missions cannot retry',()=>assert.throws(()=>E.append(finish([],'M01'),'M01','retry')));
test('release requires both arms',()=>{let x=stage();for(const id of ['M03','M04','M05'])x=finish(x,id);assert.equal(E.stateOf(E.replay(x),'M08'),'waiting');assert.throws(()=>E.append(x,'M08','approve'));for(const id of ['M06','M07'])x=finish(x,id);assert.equal(E.stateOf(E.replay(x),'M08'),'approval')});
test('full simulated release and replay',()=>{let x=[];for(const m of E.missions)x=finish(x,m.id);assert.equal(E.missions.filter(m=>E.replay(x)[m.id].phase==='completed').length,9);assert.deepEqual(E.parseCheckpoint(E.checkpoint(x)),x)});
test('prior event array immutable',()=>{const x=add([],'M01','start');const y=add(x,'M01','complete');assert.equal(x.length,1);assert.equal(y.length,2)});
test('duplicate sequence rejected',()=>assert.throws(()=>E.replay([{seq:1,id:'M01',action:'start'},{seq:1,id:'M01',action:'complete'}])));
test('malformed event and extra fields rejected',()=>{for(const v of [null,{}, {seq:1,id:'M01',action:'start',extra:true},{seq:'1',id:'M01',action:'start'}])assert.throws(()=>E.replay([v]))});
test('wrong version and malformed checkpoint rejected',()=>{for(const raw of ['{}','not-json','{"version":2,"scenario":"ex1-fictional-v1","events":[]}', 'x'.repeat(100001)])assert.throws(()=>E.parseCheckpoint(raw))});
test('illegal log rejected on import',()=>assert.throws(()=>E.parseCheckpoint(JSON.stringify({version:1,scenario:'ex1-fictional-v1',events:[{seq:1,id:'M09',action:'complete'}]}))));
test('event limit enforced',()=>{assert.throws(()=>E.replay(Array(501).fill({})));let x=[];for(let i=0;i<166;i++)x=add(x,'M01','start','fail','retry');x=add(x,'M01','start','fail');assert.equal(x.length,500);assert.throws(()=>E.append(x,'M01','retry'))});
