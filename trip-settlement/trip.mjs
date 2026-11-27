import {newTrip,importBatch,balance,importStatement,confirmSettlement,requestAdvice,matchSecondLine,closeTrip} from '../model.mjs';
import {showProgress} from '../workflow.mjs';
const el=id=>document.getElementById(id);
const gbp=p=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0,minimumFractionDigits:0}).format(p/100);
let state=newTrip();
function render(message){
  const entries=[...state.entries.values()];
  const [gross,refund,fee]=entries;
  const rows=[['Gross collections',gross.pence],['Refunds',-refund.pence],['Processing fees',-fee.pence],
    ['Expected settlement',gross.pence-refund.pence-fee.pence],['Clearing outstanding',balance(state,'Provider clearing')],
    ['Trip deposits held',-balance(state,'Trip deposits')],['Bank posted',balance(state,'Bank')]];
  el('bridge').innerHTML=rows.map(([name,p])=>'<div><dt>'+name+'</dt><dd>'+gbp(p)+'</dd></div>').join('');
  el('journal').replaceChildren(...[...state.entries].map(([id,e])=>{
    const p=document.createElement('p');p.textContent=id+' · Debit '+e.debit+' / Credit '+e.credit+' · '+gbp(e.pence);return p;
  }));
  el('line').disabled=Boolean(state.statement);
  const posted = balance(state,'Provider clearing') === 0;
  const short = state.statement?.pence === 450000;
  const ready = state.statement && (!short || state.secondLine);
  const tasks = [
    ['Finance officer','Compare the first receipt','Choose a bank line above and compare it with the provider remittance.'],
    ['School office','Investigate the £24 difference','Ask the provider how it split batch TR-41 before authorising a posting.'],
    ['Treasury','Identify the second receipt','Two receipts have the same value. Compare the payment reference on the advice with the bank feed.'],
    ['Finance officer','Post the matched settlement',short ? 'Both bank references now support the £4,524 settlement. Post the two receipts to clearing.' : 'BANK-07 supports the full £4,524 settlement. Post the receipt to clearing.'],
    ['Finance manager','Review and sign off','Review the journals below. Bank receipts total £4,524 and provider clearing is zero.'],
    ['Closed · TR-41','Reconciliation signed off','£4,524 is in the bank. £4,620 in trip deposits remains held for the visit after refunds. Processing fees account for the £96 difference.']
  ];
  const stage = state.closed ? 5 : posted ? 4 : ready ? 3 : state.advice ? 2 : short ? 1 : 0;
  const [owner,task,instruction] = tasks[stage];
  el('owner').textContent=owner;
  el('task').textContent=task;
  el('instruction').textContent=instruction;
  showProgress([0,1,1,2,3,4][stage]);
  el('compare').disabled=Boolean(state.statement);
  for (const [i,id] of ['investigate','match','post','close'].entries()) {
    el(id).hidden=stage!==i+1;
    el(id).disabled=el(id).hidden;
  }
  el('advice').hidden=!state.advice;
  el('candidate').disabled=Boolean(state.secondLine);
  el('trail').replaceChildren(...state.trail.map(text=>{
    const li=document.createElement('li');li.textContent=text;return li;
  }));
  el('result').textContent=message;
}
el('compare').onclick=()=>{
  importStatement(state,Number(el('line').value));
  const expected=state.entries.get('TR-41/collections').pence-state.entries.get('TR-41/refunds').pence-state.entries.get('TR-41/fees').pence;
  const short=expected-state.statement.pence;
  render(short?'Hold · '+gbp(short)+' remains unexplained. Inspect the evidence below.':balance(state,'Bank')?'Statement already reconciled. No further posting.':'Exact match. Finance can now confirm settlement.');
};
el('post').onclick=()=>{confirmSettlement(state);render('Settlement confirmed. Provider clearing is zero.');};
el('investigate').onclick=()=>{requestAdvice(state);render('PA-41 received. Treasury can now check the following day’s bank feed.');};
el('match').onclick=()=>{
  const matched=matchSecondLine(state,el('candidate').value);
  render(matched?'BANK-09 agrees to TR-41/B. Both receipts are ready to post.':'Reference mismatch. CLUB-06 belongs to another collection. The £24 remains on hold.');
};
el('close').onclick=()=>{closeTrip(state);render('Finance manager signed off the reconciliation.');};
el('batch').onclick=()=>{importBatch(state);render('Batch TR-41 already imported. Journal balances are unchanged.');};
el('reset').onclick=()=>{state=newTrip();el('line').selectedIndex=0;el('candidate').selectedIndex=0;el('evidence').open=false;render('Batch imported. Choose a bank line to compare.');};
render(el('result').textContent);
