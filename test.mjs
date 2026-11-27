import test from 'node:test';
import assert from 'node:assert/strict';
import {newTrip,importBatch,balance,importStatement,confirmSettlement,newRequest,policy,assess,revise,decide} from './model.mjs';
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
