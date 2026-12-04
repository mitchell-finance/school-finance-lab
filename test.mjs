import test from 'node:test';
import {newInspection,act,position} from './science-kits/inspection-case.mjs';

test('replacement receipt alone cannot close a post-invoice quality claim',()=>{
  const c=newInspection();act(c,'inspect');act(c,'replace');act(c,'receive');
  assert.equal(c.accepted,10);assert.equal(c.claim,40000);
  assert.equal(act(c,'post'),false);
  assert.ok(act(c,'accept'));assert.equal(act(c,'accept'),false);
  assert.equal(c.claim,0);assert.equal(c.accepted,12);
  assert.deepEqual(position(c),{spend:240000,available:760000});
});

test('post-inspection credit is separate from the invoice and can post only once',()=>{
  const c=newInspection();act(c,'inspect');assert.equal(act(c,'post'),false);
  act(c,'credit');assert.equal(position(c).spend,240000);assert.equal(c.claim,40000);
  assert.ok(act(c,'post'));assert.equal(act(c,'post'),false);
  assert.equal(c.claim,0);assert.equal(c.originalSpend,240000);assert.equal(c.accepted,10);
  assert.deepEqual(position(c),{spend:200000,available:800000});
});
import {applyPriceCredit} from './science-kits/case.mjs';
test('changed copy blocks posting until its price credit is matched, including replay',()=>{
  const c=openCase();advance(c,'receive');importInvoice(c);advance(c,'query');
  advance(c,'deliver');advance(c,'confirm');
  const amended={...invoice,price:21000};
  assert.ok(importInvoice(c,amended).conflict);
  assert.equal(advance(c,'post'),false);
  assert.ok(importInvoice(c).duplicate);
  assert.ok(applyPriceCredit(c));assert.equal(applyPriceCredit(c),false);
  importInvoice(c,amended);assert.ok(advance(c,'post'));
  assert.equal(balances(c).posted,240000);
});
import {openCase,importInvoice,advance,balances,invoice} from './science-kits/case.mjs';

for (const branch of ['deliver','cancel']) {
  test('science invoice resolves via '+branch+' with one posting',()=>{
    const c=openCase();
    assert.equal(importInvoice(c),null);
    assert.ok(advance(c,'receive'));
    assert.equal(importInvoice(c).duplicate,false);
    assert.equal(advance(c,'post'),false);
    assert.ok(advance(c,'query'));
    assert.ok(advance(c,branch));
    assert.equal(advance(c,'post'),false);
    assert.ok(advance(c,branch==='deliver'?'confirm':'credit'));
    assert.ok(advance(c,'post'));
    const net=branch==='deliver'?240000:200000;
    assert.deepEqual(balances(c),{committed:0,posted:net,available:1000000-net});
    const before=structuredClone(c);
    assert.equal(importInvoice(c,{...invoice,number:' inv-208 '}).original.number,'INV-208');
    assert.equal(advance(c,'post'),false);
    assert.deepEqual(c,before);
  });
}
import assert from 'node:assert/strict';
import {newTrip,importBatch,balance,importStatement,confirmSettlement,newRequest,policy,assess,revise,decide,requestAdvice,matchSecondLine,closeTrip,trustReview,issueOrder} from './model.mjs';
test('batch and bank replay keep the journals balanced and post once',()=>{
  const s=newTrip(); importBatch(s);
  assert.equal(s.entries.size,3); assert.equal(balance(s,'Provider clearing'),452400);
  importStatement(s,452400); importStatement(s,452400);
  assert.equal(balance(s,'Bank'),0);
  assert.equal(confirmSettlement(s),'Posted'); assert.equal(confirmSettlement(s),'Already posted');
  assert.deepEqual(['Bank','Processing fees','Trip deposits','Provider clearing'].map(k=>balance(s,k)),[452400,9600,-462000,0]);
  assert.equal(s.entries.size,4);
});
test('short settlement stays open with a £24 difference',()=>{
  const s=newTrip(); importStatement(s,450000); assert.equal(confirmSettlement(s),'Hold');
  assert.equal(balance(s,'Provider clearing')-s.statement.pence,2400);
  assert.equal(s.entries.size,3); assert.equal(balance(s,'Bank'),0);
});
test('inclusive limits, separate duties, school and department scope',()=>{
  for (const day of [policy.from,policy.to]) assert.equal(assess({...newRequest(),pence:200000},day),'');
  for (const changes of [{pence:200001},{pence:240000},{school:'Eastmere'},{department:'Arts'},{requester:policy.delegate}])
    assert.ok(assess({...newRequest(),...changes},'2026-12-09'));
  for (const day of ['2026-12-06','2026-12-12','']) assert.ok(assess(newRequest(),day));
});
test('revision invalidates approval and history survives replays',()=>{
  const r=newRequest(); decide(r,'2026-12-09');decide(r,'2026-12-09');
  assert.equal(r.history.length,1);revise(r,{pence:240000});decide(r,'2026-12-09');
  assert.equal(r.history[0].revision,1);assert.equal(r.history[0].pence,180000);
  assert.equal(r.history[1].revision,2);assert.match(r.history[1].outcome,/limit/);
});

test('split payout requires independent matching evidence before posting and closure',()=>{
  const s=newTrip();
  assert.equal(closeTrip(s),false);
  importStatement(s,450000);
  assert.equal(matchSecondLine(s,'BANK-09'),false);
  assert.ok(requestAdvice(s));
  assert.equal(matchSecondLine(s,'BANK-08'),false);
  assert.equal(confirmSettlement(s),'Hold');
  assert.ok(matchSecondLine(s,'BANK-09'));
  assert.equal(confirmSettlement(s),'Posted');
  assert.equal(confirmSettlement(s),'Already posted');
  assert.equal(s.entries.size,5);
  assert.equal(balance(s,'Bank'),452400);
  assert.equal(balance(s,'Provider clearing'),0);
  assert.ok(closeTrip(s));
  assert.equal(closeTrip(s),false);
});
test('a revised order needs a fresh decision and commits exactly once',()=>{
  const r=newRequest(), day='2026-12-09';
  decide(r,day);revise(r,{pence:240000});
  assert.equal(issueOrder(r),false);
  assert.equal(trustReview(r,day,'approve'),false);
  decide(r,day);
  assert.equal(trustReview(r,'2026-12-08','approve'),false);
  assert.ok(trustReview(r,day,'approve'));
  assert.ok(issueOrder(r));
  assert.deepEqual(r.order,{id:'PO-SC-18',revision:2,pence:240000,approvedBy:'Robin Vale',school:'Northfield'});
  assert.equal(issueOrder(r),false);
  assert.throws(()=>revise(r,{pence:200000}));
});
test('trust mandate enforces independence, ceiling and revision after return',()=>{
  for (const changes of [{pence:520000},{requester:'Robin Vale',pence:240000}]){
    const r=newRequest(),day='2026-12-09';
    revise(r,changes);decide(r,day);
    assert.equal(trustReview(r,day,'approve'),false);
    assert.ok(trustReview(r,day,'return'));
    assert.equal(trustReview(r,day,'approve'),false);
    assert.equal(issueOrder(r),false);
    revise(r,{pence:180000});decide(r,day);
    assert.ok(issueOrder(r));
  }
});
