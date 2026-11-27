const batch = [
  ['TR-41/collections', 'Provider clearing', 'Trip deposits', 480000],
  ['TR-41/refunds', 'Trip deposits', 'Provider clearing', 18000],
  ['TR-41/fees', 'Processing fees', 'Provider clearing', 9600],
];
export function importBatch(state) {
  for (const [id, debit, credit, pence] of batch)
    if (!state.entries.has(id)) state.entries.set(id, {debit, credit, pence});
}
export function newTrip() {
  const state = {entries: new Map(), statement: null};
  importBatch(state);
  return state;
}
export function balance(state, account) {
  let net = 0;
  for (const {debit, credit, pence} of state.entries.values()) {
    if (account === debit) net += pence;
    if (account === credit) net -= pence;
  }
  return net;
}
export function importStatement(state, pence) {
  if (![452400,450000].includes(pence)) throw Error('Unknown statement scenario');
  if (state.statement && state.statement.pence !== pence) throw Error('Reset before switching evidence');
  state.statement ??= {id:'BANK-07', pence};
}
export function confirmSettlement(state) {
  if (!state.statement) throw Error('Compare a statement first');
  const id = 'TR-41/' + state.statement.id;
  if (state.entries.has(id)) return 'Already posted';
  if (balance(state,'Provider clearing') !== state.statement.pence) return 'Hold';
  state.entries.set(id,{debit:'Bank', credit:'Provider clearing', pence:state.statement.pence});
  return 'Posted';
}

export const policy = {id:'SCI-COVER-2', school:'Northfield', department:'Science', from:'2026-12-07', to:'2026-12-11', limit:200000, delegate:'Alex Reed', principal:'Morgan Ellis'};
export function newRequest() {
  return {revision:1, school:'Northfield', department:'Science', requester:'Sam Hill', pence:180000, history:[]};
}
export function revise(request, changes) {
  const keys = Object.keys(changes);
  if (keys.some(k => !['school','department','requester','pence'].includes(k))) throw Error('Unknown request field');
  if (keys.some(k => request[k] !== changes[k])) {
    Object.assign(request,changes);
    request.revision++;
  }
}
export function assess(r, day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < policy.from || day > policy.to) return 'Outside cover dates. Refer to the trust finance lead.';
  if (r.school !== policy.school || r.department !== policy.department) return 'Outside Northfield Science. Route to the responsible budget holder.';
  if (r.requester === policy.delegate) return 'Self-approval blocked. Refer to an independent approver.';
  if (!Number.isSafeInteger(r.pence) || r.pence <= 0 || r.pence > policy.limit) return 'Outside the delegated limit. Refer to the trust finance lead.';
  return '';
}
export function decide(r,day) {
  const reason = assess(r,day);
  const outcome = reason || 'Approved';
  const event = {revision:r.revision,day,actor:policy.delegate,principal:policy.principal,policy:policy.id,
    school:r.school,department:r.department,pence:r.pence,outcome};
  if (!r.history.some(h => h.revision === r.revision && (h.outcome === 'Approved' || (h.day === day && h.outcome === outcome)))) r.history.push(event);
  return outcome;
}
