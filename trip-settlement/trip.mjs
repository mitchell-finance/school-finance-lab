import {newTrip,importBatch,balance,importStatement,confirmSettlement} from '../model.mjs';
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
  el('post').disabled=!state.statement || balance(state,'Provider clearing')!==state.statement.pence;
  el('result').textContent=message;
}
el('compare').onclick=()=>{
  importStatement(state,Number(el('line').value));
  const expected=state.entries.get('TR-41/collections').pence-state.entries.get('TR-41/refunds').pence-state.entries.get('TR-41/fees').pence;
  const short=expected-state.statement.pence;
  render(short?'Hold · '+gbp(short)+' remains unexplained. Inspect the evidence below.':balance(state,'Bank')?'Statement already reconciled. No further posting.':'Exact match. Finance can now confirm settlement.');
};
el('post').onclick=()=>{confirmSettlement(state);render('Settlement confirmed. Provider clearing is zero.');};
el('batch').onclick=()=>{importBatch(state);render('Batch TR-41 already imported. Journal balances are unchanged.');};
el('reset').onclick=()=>{state=newTrip();el('line').value='452400';el('evidence').open=false;render('Batch imported. Choose a bank line to compare.');};
render(el('result').textContent);
