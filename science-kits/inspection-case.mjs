import {budget} from '../model.mjs';
import {invoice} from './case.mjs';

export function newInspection() {
  return {
    stage:'opening', originalSpend:invoice.quantity*invoice.price,
    accepted:invoice.quantity, claim:0, postedCredit:0,
    history:['AP-208 · Finance posted INV-208 for twelve accepted kits at £200 each against PO-SC-18.']
  };
}
const steps={
  inspect:['opening','claim','QC-14 · Science rejected kits 11 and 12 on reinspection. Finance opened claim CL-14 for £400.'],
  replace:['claim','delivery','RMA-14 · The supplier collected the failed pair and agreed to send two replacements free of charge.'],
  receive:['delivery','reinspect','DN-83 · Stores received both replacements. Their inspection is pending.'],
  accept:['reinspect','replaced','QC-15 · Science accepted both replacements. Finance closed CL-14 against the inspection record.'],
  credit:['claim','creditNote','RMA-14 · The supplier collected the failed pair and issued credit note CN-210 against INV-208.'],
  post:['creditNote','credited','AP-210 · Finance posted CN-210 for £400 against INV-208 and closed CL-14.']
};
export function act(c,action) {
  const step=steps[action];
  if(!step || c.stage!==step[0]) return false;
  if(action==='inspect'){c.accepted-=2;c.claim=2*invoice.price;}
  if(action==='accept'){c.accepted+=2;c.claim=0;}
  if(action==='post'){c.postedCredit=c.claim;c.claim=0;}
  c.stage=step[1];c.history.push(step[2]);
  return true;
}
export function position(c) {
  const spend=c.originalSpend-c.postedCredit;
  return {spend,available:budget-spend};
}
