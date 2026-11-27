import {newRequest,assess,revise,decide} from '../model.mjs';
const el=id=>document.getElementById(id);
let r=newRequest();
function render(){
 const reason=assess(r,el('day').value);
 const approved=r.history.some(h=>h.revision===r.revision && h.outcome==='Approved');
 el('revision').textContent='SC-18 · Revision '+r.revision;
 el('assessment').textContent=approved?'Approval recorded for this revision.':reason || 'Within cover. Alex may approve this revision.';
 el('decide').disabled=approved||!el('day').value;
 el('decide').textContent=reason?'Record escalation':'Approve this revision';
 el('history').replaceChildren(...r.history.map(h=>{
   const li=document.createElement('li');const date=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(h.day+'T12:00:00Z'));
   li.textContent=date+' · Rev '+h.revision+' · '+h.school+' '+h.department+' · £'+(h.pence/100).toLocaleString('en-GB')+' · '+h.actor+' for '+h.principal+' under '+h.policy+' · '+h.outcome;return li;
 }));
 if(!r.history.length)el('history').textContent='No decision recorded.';
}
for(const id of ['amount','school','requester','day'])el(id).onchange=()=>{
 revise(r,{pence:Number(el('amount').value),school:el('school').value,requester:el('requester').value});
 render();el('result').textContent=el('assessment').textContent;
};
el('decide').onclick=()=>{const outcome=decide(r,el('day').value);render();el('result').textContent=outcome+' · No purchase order issued.';};
el('reset').onclick=()=>{r=newRequest();el('amount').selectedIndex=0;el('school').selectedIndex=0;el('requester').selectedIndex=0;el('day').value='2026-12-09';render();el('result').textContent='Request restored. Review as Alex Reed.';};
render();
