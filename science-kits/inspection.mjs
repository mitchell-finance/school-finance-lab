import {newInspection,act,position} from './inspection-case.mjs';
import {money} from '../workflow.mjs';
const el=id=>document.getElementById(id);
const school=new URLSearchParams(location.search).get('school')==='Eastmere'?'Eastmere':'Northfield';
const screens={
  opening:['Science department',el('title').textContent,el('intro').textContent,[['inspect','Review the inspection report']]],
  claim:['School finance officer','Ten kits passed. Two need a remedy.','QC-14 identifies kits 11 and 12 as faulty. The school has a £400 claim. Choose the supplier’s response.',[['replace','Request two replacements'],['credit','Request a £400 credit']]],
  delivery:['School office','The supplier will replace both kits.','The faulty pair has been collected. The replacements are free under the original order. Check the delivery note when they arrive.',[['receive','Receive both replacements']]],
  reinspect:['Science department','Do the replacement kits pass inspection?','The delivery note confirms arrival. QC-15 confirms both replacements passed the functional checks. Record acceptance to close the claim.',[['accept','Accept both tested kits']]],
  replaced:['Budget holder','Twelve usable kits. Spend stays at £2,400.','The new pair passed inspection. The school now has the twelve working kits it paid for and £7,600 available in the science budget.',[['reset','Restart and try the credit route']]],
  creditNote:['Accounts payable','Check the £400 supplier credit.','CN-210 quotes INV-208 and the two returned kits at £200 each. The budget changes when finance posts this credit.',[['post','Post the £400 credit']]],
  credited:['Budget holder','Ten usable kits. Net spend falls to £2,000.','The £400 credit brings the available science budget to £8,000. The original £2,400 invoice and the separate credit are both in the record.',[['retry','Recheck the same credit note'],['reset','Restart and try replacements']]]
};
let c=newInspection();
function render(){
  const [owner,title,intro,buttons]=screens[c.stage];
  el('owner').textContent=school+' · '+owner+' · Fictional records';
  el('title').textContent=title;el('intro').textContent=intro;el('message').textContent='';
  el('actions').replaceChildren(...buttons.map(([action,label],i)=>{
    const button=document.createElement('button');button.textContent=label;
    if(i)button.className='secondary';
    button.onclick=()=>{
      if(action==='retry'){
        if(!act(c,'post'))el('message').textContent='CN-210 is already posted. Net spend is still '+money(position(c).spend)+'.';
        return;
      }
      if(action==='reset'){c=newInspection();el('docs').open=false;}
      else if(!act(c,action))return;
      render();el('title').focus();
    };
    return button;
  }));
  el('work').hidden=c.stage==='opening';
  const {spend,available}=position(c);
  const figures=[['Usable kits',String(c.accepted)],['Open supplier claim',money(c.claim)],['Original posted invoice · INV-208',money(c.originalSpend)],['Posted supplier credit',money(c.postedCredit)],['Net spend',money(spend)],['Budget available',money(available)]];
  el('position').replaceChildren(...figures.map(([name,value])=>{
    const row=document.createElement('div'),term=document.createElement('dt'),amount=document.createElement('dd');
    term.textContent=name;amount.textContent=value;row.append(term,amount);return row;
  }));
  el('trail').replaceChildren(...c.history.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
}
render();
