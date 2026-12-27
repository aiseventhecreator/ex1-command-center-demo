(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MissionEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const definitions = [
    ['M01','Identify the problem','Discovery',[],false,'Document a fictional user need and acceptance criteria.'],
    ['M02','Map the workflow','Discovery',['M01'],false,'Translate the need into a sequence and define risks.'],
    ['M03','Approve prototype scope','Delivery',['M02'],true,'Review the planned scope before authorizing the simulation.'],
    ['M04','Build the prototype','Delivery',['M03'],false,'Represent implementation work without running code or devices.'],
    ['M05','Run acceptance checks','Quality',['M04'],false,'Simulate checking the prototype against acceptance criteria.'],
    ['M06','Save a checkpoint','Resilience',[],false,'Represent saving a recoverable fictional project checkpoint.'],
    ['M07','Verify recovery','Resilience',['M06'],false,'Represent checking that a checkpoint can be recovered.'],
    ['M08','Approve demo release','Quality',['M05','M07'],true,'Require human review after both quality and recovery checks.'],
    ['M09','Publish demo package','Delivery',['M08'],false,'Mark the simulated package complete; nothing is actually published.']
  ];
  const missions = Object.freeze(definitions.map(([id,title,lane,deps,gated,description])=>Object.freeze({id,title,lane,deps:Object.freeze(deps),gated,description})));
  const maxEvents = 500;
  function initial() { return Object.fromEntries(missions.map(m=>[m.id,{phase:'pending',approved:false,attempts:0}])); }
  function stateOf(state,id) {
    const m = missions.find(m=>m.id===id);
    if (!m) throw Error('Unknown mission');
    const s=state[id];
    if(s.phase!=='pending') return s.phase;
    if(m.deps.some(d=>state[d].phase!=='completed')) return 'waiting';
    if(m.gated&&!s.approved) return 'approval';
    return 'ready';
  }
  function available(state,id) {
    const status=stateOf(state,id);
    return {waiting:[],approval:['approve'],ready:['start'],running:['complete','fail','interrupt'],failed:['retry'],interrupted:['retry'],completed:[]}[status];
  }
  function apply(state,event,seq) {
    if (!event || typeof event !== 'object' || Array.isArray(event) || Object.keys(event).sort().join(',')!=='action,id,seq' || event.seq!==seq ||
      typeof event.id!=='string'||typeof event.action!=='string'||!missions.some(m=>m.id===event.id)) throw Error('Malformed event');
    const {id,action}=event;
    if(!available(state,id).includes(action)) throw Error('Transition rejected: '+id+' '+action);
    const s={...state[id]};
    if(action==='approve') s.approved=true;
    if(action==='start') {s.phase='running';s.attempts++;}
    if(action==='complete') s.phase='completed';
    if(action==='fail'||action==='interrupt') {s.phase=action==='fail'?'failed':'interrupted';s.approved=false;}
    if(action==='retry') {s.phase='pending';s.approved=false;}
    return {...state,[id]:s};
  }
  function replay(events) {
    if(!Array.isArray(events)||events.length>maxEvents) throw Error('Invalid event log');
    return events.reduce((state,e,i)=>apply(state,e,i+1),initial());
  }
  function append(events,id,action) {
    const state=replay(events);
    if(events.length>=maxEvents) throw Error('Event limit reached. Export or reset.');
    const event={seq:events.length+1,id,action};
    apply(state,event,event.seq);
    return [...events,event];
  }
  function checkpoint(events) {
    replay(events);
    return JSON.stringify({version:1,scenario:'ex1-fictional-v1',events},null,2);
  }
  function parseCheckpoint(raw) {
    if(typeof raw!=='string'||raw.length>100000) throw Error('Invalid checkpoint size');
    const data=JSON.parse(raw);
    if(!data||Object.keys(data).sort().join(',')!=='events,scenario,version'||data.version!==1||data.scenario!=='ex1-fictional-v1') throw Error('Unsupported checkpoint');
    replay(data.events);
    return data.events;
  }
  return Object.freeze({missions,initial,stateOf,available,replay,append,checkpoint,parseCheckpoint,maxEvents});
});
