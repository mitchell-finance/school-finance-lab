import {newRequest,assess,revise,decide,referral,currentApproval,trustReview,issueOrder,budget} from '../model.mjs';
import {showProgress,money} from '../workflow.mjs';
const el=id=>document.getElementById(id);
let r=newRequest();
function render(){
 const reason=assess(r,el('day').value);
 const approved=currentApproval(r);
 const routed=referral(r);
 const returned=r.history.some(h=>h.revision===r.revision && h.outcome.startsWith('Returned'));
 const issued=Boolean(r.order);
 const review=Boolean(routed && !approved && !returned);
 const stage=issued ? 3 : approved ? 2 : review || returned ? 1 : 0;
 showProgress(stage);
 el('revision').textContent='SC-18 · Revision '+r.revision;
 el('assessment').textContent=approved?'Approval recorded for this revision.':returned?'Quotation returned. Change the request to open a fresh revision.':review?routed.outcome:reason || 'Within cover. Alex may approve this revision.';
 el('decide').disabled=Boolean(approved || review || returned || !el('day').value);
 el('decide').textContent=reason?'Record escalation':'Approve this revision';
 const tasks=issued ? ['Purchasing ledger','Order issued · PO-SC-18','The order commits '+money(r.order.pence)+' for '+r.school+' Science under revision '+r.revision+', approved by '+r.order.approvedBy+'.'] :
 approved ? ['Purchasing officer','Issue the order or revise the quote','You can issue this approved revision. To explore a supplier price change, apply a revised quotation before issuing.'] :
 returned ? ['School office','Obtain a revised quotation','Change the order value above and submit the new revision for review.'] :
 review ? ['Robin Vale · Trust finance lead','Review the referral','TRUST-SCI-5 allows independent approval up to £5,000 for Science at either school. Above this limit, return the quotation.'] :
 ['Alex Reed · Acting budget holder','Review the science order','Check the request against the delegation on file, then record your decision above.'];
 for(const [i,id] of ['owner','task','instruction'].entries()) el(id).textContent=tasks[i];
 for(const id of ['amount','school','requester','day']) el(id).disabled=issued;
 el('quote').hidden=!approved || issued || r.pence>=240000;
 el('lead').hidden=el('sendback').hidden=!review;
 const invalidReviewDay=!el('day').value || (review && el('day').value<routed.day);
 el('lead').disabled=invalidReviewDay || r.pence>500000;
 el('sendback').disabled=invalidReviewDay;
 const follow=el('followOrder');
 follow.hidden=r.order?.pence!==240000;
 if(!follow.hidden){
   const query=new URLSearchParams({order:r.order.id,school:r.order.school,revision:r.order.revision});
   follow.href='../science-kits/?'+query;
 }
 el('issue').hidden=!approved || issued;
 el('commitment').innerHTML=[['Opening science budget',budget],['Committed on purchase order',r.order?.pence || 0],['Available after commitments',budget-(r.order?.pence || 0)]].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+money(value)+'</dd></div>').join('');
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

el('quote').onclick=()=>{
  el('amount').value='240000';
  el('amount').dispatchEvent(new Event('change'));
  el('result').textContent='The supplier revised its quotation. Route the £2,400 revision for a fresh decision.';
};
for(const [id,action] of [['lead','approve'],['sendback','return']]) {
  el(id).onclick=()=>{
    if(trustReview(r,el('day').value,action)){
      render();
      el('result').textContent=action==='approve'?'Trust approval recorded. Purchasing can now issue this revision.':'Quotation returned to the school office.';
    }
  };
}
el('issue').onclick=()=>{
  if(issueOrder(r)){
    render();el('result').textContent='PO-SC-18 issued and the science budget updated.';
  }
};
