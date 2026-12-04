import {invoice, applyPriceCredit, openCase, importInvoice, advance, balances} from './case.mjs?v=price-review';
import {money, showProgress} from '../workflow.mjs';
import {budget} from '../model.mjs';

const el=id=>document.getElementById(id);
const steps={
  receipt:[0,'School office','Check in the delivery','Packing note DN-81 lists ten kits. Count them against the twelve on order.'],
  invoice:[1,'Accounts payable','Import the supplier invoice','Lab Supply sent INV-208 for twelve kits at £200 each. Compare it with the order and receipt.'],
  hold:[1,'Accounts payable','Investigate the £400 discrepancy','The price agrees. Two billed kits have no receipt. Raise a supplier query before posting.'],
  response:[2,'Supplier liaison','Choose the supplier response','The supplier can send the remaining kits or agree a cancellation and issue a credit.'],
  delivery:[2,'School office','Verify the second delivery','The supplier dispatched two kits. Check the goods against delivery note DN-82.'],
  credit:[2,'Accounts payable','Match the credit note','Credit CN-208 names INV-208 and covers two cancelled kits at £200 each.'],
  ready:[3,'Finance officer','Post the matched documents','Compare the net invoice with the accepted goods. Posting moves the matched value from committed to spent.'],
  closed:[4,'Budget holder','Review the completed order','Inspect the budget and its supporting documents, or restart to try the other supplier response.']
};
const actions={
  receipt:[['receive','Receive ten kits']], invoice:[['import','Import invoice INV-208']],
  hold:[['query','Raise supplier query']], response:[['deliver','Supplier sends two kits'],['cancel','Agree cancellation of two kits']],
  delivery:[['confirm','Confirm receipt of two kits']],credit:[['credit','Match £400 credit note']],
  ready:[['post','Post to science budget']],closed:[]
};
const query=new URLSearchParams(location.search);
const linked=query.get('order')==='PO-SC-18' && ['Eastmere','Northfield'].includes(query.get('school')) && /^[1-9]\d{0,8}$/.test(query.get('revision'));
el('order').textContent=linked ? 'Issued order PO-SC-18 · '+query.get('school')+' Science · Revision '+query.get('revision') :
  'Worked order PO-SC-18 · Northfield Science · £2,400 approved and committed';
let state=openCase();
function rows(id, pairs){
  el(id).replaceChildren(...pairs.map(([label,value])=>{
    const row=document.createElement('div'), term=document.createElement('dt'), amount=document.createElement('dd');
    term.textContent=label;amount.textContent=value;row.append(term,amount);return row;
  }));
}
function render(message){
  const [stage,owner,task,instruction]=steps[state.stage];
  showProgress(stage);
  el('owner').textContent=owner;el('task').textContent=task;el('instruction').textContent=instruction;
  el('actions').replaceChildren(...actions[state.stage].map(([action,label])=>{
    const button=document.createElement('button');button.textContent=label;
    button.onclick=()=>{
      if(action==='import') importInvoice(state);
      else advance(state,action);
      render(state.trail.at(-1));el('task').focus();
    };
    return button;
  }));
  rows('match',[['Purchase order','12 × £200'],['Kits received',state.received+' of 12'],['Supplier invoice',state.invoices.size?'INV-208 · £2,400':'Awaiting import'],['Replacement invoice',state.priceHold || state.resolvedVersion?'£2,520':'—'],['Price credit CN-209',state.resolvedVersion?'£120':'—'],['Undelivered kits credit',money(state.credit)]]);
  const b=balances(state);
  rows('budget',[['Opening allocation',money(budget)],['Open commitment',money(b.committed)],['Posted spend',money(b.posted)],['Available',money(b.available)]]);
  el('explanation').textContent='Available equals the opening allocation less open commitments and posted spend. '+(state.cancelled?'CAN-18 releases £400 of the order. ':'')+(state.posted?'AP-208 converts the remaining order value into spend.':'PO-SC-18 reserves the outstanding order value.');
  el('trail').replaceChildren(...state.trail.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
  el('amended').hidden=!state.invoices.size || Boolean(state.priceHold || state.resolvedVersion) || state.stage==='closed';
  if(state.priceHold){
    el('owner').textContent='Accounts payable';
    el('task').textContent='Resolve the changed invoice';
    el('instruction').textContent='INV-208 was £2,400. The supplier’s replacement bills twelve kits at £210 each (£2,520). The approved price is £200. Credit CN-209 covers the £120 uplift.';
    const button=document.createElement('button');
    button.textContent='Match supplier price credit CN-209';
    button.onclick=()=>{applyPriceCredit(state);render(state.trail.at(-1));};
    el('actions').replaceChildren(button);
  }
  el('repeat').hidden=!state.invoices.size;
  const inspection=el('inspection');
  inspection.hidden=state.stage!=='closed' || state.received!==12;
  if(!inspection.hidden && linked) inspection.href='inspection.html?school='+encodeURIComponent(query.get('school'));
  el('result').textContent=message;
}
el('amended').onclick=()=>{
  importInvoice(state,{...invoice,price:21000});
  render('Changed invoice held for review. The original commitment is preserved.');
};
el('task').tabIndex=-1;
el('repeat').onclick=()=>{
  const {original}=importInvoice(state);
  render('Duplicate blocked. Original '+original.number+' from supplier '+original.supplier+' is already on file for '+money(original.quantity*original.price)+'. Budget figures are unchanged.');
};
el('reset').onclick=()=>{state=openCase();render(state.trail[0]);el('task').focus();};
render(state.trail[0]);
