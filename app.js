'use strict';
const E=MissionEngine, $=id=>document.getElementById(id), key='ex1-command-center-demo-v1';
const labels={ready:'Ready',waiting:'Waiting',approval:'Approval required',running:'Running',completed:'Completed',failed:'Failed',interrupted:'Interrupted'};
const actions={approve:'Approve',start:'Start',complete:'Complete',fail:'Simulate failure',interrupt:'Simulate interruption',retry:'Retry'};
let events=[],storageOkay=true;
function report(message){$('feedback').textContent=message;}
try{
  const raw=localStorage.getItem(key);
  if(raw!==null) events=E.parseCheckpoint(raw);
}catch(err){storageOkay=false;report('Saved checkpoint unavailable or invalid. Starting with a new in-memory simulation.');}
function persist(){
  try{localStorage.setItem(key,E.checkpoint(events));storageOkay=true;}catch(err){storageOkay=false;}
}
function node(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
function run(id,action){
  try{events=E.append(events,id,action);persist();render();report(id+' • '+actions[action]+' accepted.');}
  catch(err){report(err.message);}
}
function render(){
  const state=E.replay(events),count=(...types)=>E.missions.filter(m=>types.includes(E.stateOf(state,m.id))).length;
  $('done').textContent=count('completed')+' / '+E.missions.length;$('progress').value=count('completed');$('ready').textContent=count('ready');$('approve').textContent=count('approval');$('recover').textContent=count('failed','interrupted');
  const filter=$('filter').value,queue=$('queue');queue.replaceChildren();
  for(const m of E.missions){
    const status=E.stateOf(state,m.id);
    if(filter!=='all'&&filter!==status&&!(filter==='recovery'&&['failed','interrupted'].includes(status)))continue;
    const card=node('article',undefined,'mission');card.setAttribute('aria-label',m.id+' '+m.title);
    const meta=node('div',undefined,'meta');meta.append(node('span',m.id+' / '+m.lane),node('span',labels[status],'status status-'+status));
    card.append(meta,node('h3',m.title),node('p',m.description));
    if(m.gated)card.append(node('div',state[m.id].approved?'Approval recorded for this attempt':'Human approval required','gate'));
    card.append(node('div','Depends on: '+(m.deps.length?m.deps.map(id=>id+' '+labels[E.stateOf(state,id)]).join(' · '):'None')+' | Attempts: '+state[m.id].attempts,'deps'));
    const controls=node('div',undefined,'actions');
    for(const action of E.available(state,m.id)){
      const b=node('button',actions[action],['fail','interrupt'].includes(action)?'secondary':'');
      b.setAttribute('aria-label',actions[action]+' '+m.id);b.addEventListener('click',()=>run(m.id,action));controls.append(b);
    }
    card.append(controls);queue.append(card);
  }
  if(!queue.children.length)queue.append(node('p','No missions match this filter.'));
  $('logcount').textContent=events.length+' / '+E.maxEvents+' EVENTS';
  const log=$('log'); log.replaceChildren();
  if(!events.length)log.append(node('li','No events yet. Start a ready mission.'));
  else for(const e of [...events].reverse()){
    const item=node('li');item.append(node('strong','#'+String(e.seq).padStart(3,'0')+' · '+e.id+' '),document.createTextNode(actions[e.action]));log.append(item);
  }
  $('storage').textContent=storageOkay?'Checkpoint stored in this browser when actions are accepted.':'Local storage unavailable or invalid; export to preserve progress.';
}
$('filter').addEventListener('change',render);
$('download').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([E.checkpoint(events)],{type:'application/json'}));
  const a=node('a');a.href=url;a.download='ex1-demo-checkpoint.json';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);report('Checkpoint export initiated.');
});
$('restore').addEventListener('click',()=>{
  try{const candidate=E.parseCheckpoint($('checkpoint').value);
    if(!confirm('Replace this simulation with '+candidate.length+' validated events?'))return;
    events=candidate;persist();render();report('Checkpoint restored: '+events.length+' events replayed.');
  }catch(err){report('Restore rejected: '+err.message);}
});
$('reset').addEventListener('click',()=>{if(confirm('Reset this fictional simulation and its local event history?')){events=[];persist();render();report('Simulation reset.');}});
render();
