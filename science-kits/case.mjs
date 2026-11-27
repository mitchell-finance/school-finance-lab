import {budget} from '../model.mjs';

const price = 20000;
export const invoice = Object.freeze({supplier:'LAB-14', number:'INV-208', quantity:12, price});
export function openCase() {
  return {stage:'receipt', received:0, cancelled:0, credit:0, posted:0, invoices:new Map(),
    trail:['PO-SC-18 · Purchasing ordered 12 science kits at £200 each.']};
}
const transitions = {
  receive:['receipt','invoice','DN-81 · School office received ten kits. Two remain on order.'],
  query:['hold','response','Q-208 · Accounts payable queried the two missing kits with the supplier.'],
  deliver:['response','delivery','DES-82 · Supplier dispatched the final two kits.'],
  confirm:['delivery','ready','DN-82 · School office confirmed receipt of the two outstanding kits.'],
  cancel:['response','credit','CAN-18 · Purchasing and supplier agreed to cancel the outstanding two kits.'],
  credit:['credit','ready','CN-208 · Accounts payable matched the £400 credit to INV-208.'],
  post:['ready','closed','AP-208 · Finance posted the matched documents and cleared the remaining commitment.']
};
export function advance(c, action) {
  const step=transitions[action];
  if (!step || step[0]!==c.stage) return false;
  if (action==='receive') c.received=10;
  if (action==='confirm') c.received+=2;
  if (action==='cancel') c.cancelled=2;
  if (action==='credit') c.credit=c.cancelled*price;
  if (action==='post') {
    const original=[...c.invoices.values()][0];
    const net=original.quantity*original.price-c.credit;
    if(c.received+c.cancelled!==12 || net!==c.received*price) return false;
    c.posted=net;
  }
  c.stage=step[1];
  c.trail.push(step[2]);
  return true;
}
export function importInvoice(c, doc=invoice) {
  const key=doc.supplier.trim().toUpperCase()+'/'+doc.number.trim().toUpperCase();
  if(c.invoices.has(key)) return {duplicate:true, original:c.invoices.get(key)};
  if(c.stage!=='invoice' || key!=='LAB-14/INV-208' || doc.quantity!==12 || doc.price!==price) return null;
  c.invoices.set(key,{...doc});
  c.stage='hold';
  c.trail.push('INV-208 · Imported once. Invoice held because 12 billed exceeds 10 received.');
  return {duplicate:false};
}
export function balances(c) {
  const committed=(12-c.cancelled)*price-c.posted;
  return {committed, posted:c.posted, available:budget-committed-c.posted};
}
