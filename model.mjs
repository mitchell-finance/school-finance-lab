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
  const state = {entries: new Map(), statement: null, advice: false, secondLine: null, closed: false, trail: ["School office · Imported TR-41 and recorded collections, refunds and fees."]};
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
  if (!state.statement) state.trail.push('Finance officer · Compared BANK-07 with TR-41.');
  state.statement ??= {id:'BANK-07', pence};
}
export function confirmSettlement(state) {
  if (!state.statement) throw Error('Compare a statement first');
  const id = 'TR-41/' + state.statement.id;
  if (state.entries.has(id)) return 'Already posted';
  const lines = [state.statement];
  if (state.secondLine) lines.push(state.secondLine);
  if (balance(state,'Provider clearing') !== lines.reduce((sum,line) => sum + line.pence, 0)) return 'Hold';
  for (const line of lines) {
    state.entries.set('TR-41/' + line.id, {debit:'Bank', credit:'Provider clearing', pence:line.pence});
  }
  state.trail.push('Finance officer · Posted the matched bank evidence to provider clearing.');
  return 'Posted';
}

export const policy = {id:'SCI-COVER-2', school:'Northfield', department:'Science', from:'2026-12-07', to:'2026-12-11', limit:200000, delegate:'Alex Reed', principal:'Morgan Ellis'};
export function newRequest() {
  return {revision:1, school:'Northfield', department:'Science', requester:'Sam Hill', pence:180000, history:[]};
}
export function revise(request, changes) {
  if (request.order) throw Error('Issued orders are locked');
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
  if (r.order || currentApproval(r)) return 'Approved';
  if (r.history.some(h => h.revision === r.revision && h.actor === trustLead)) return 'Returned for revision';
  if (!validDay(day)) throw Error('Choose a valid decision date');
  const reason = assess(r,day);
  const outcome = reason || 'Approved';
  const event = {revision:r.revision,day,actor:policy.delegate,principal:policy.principal,policy:policy.id,
    school:r.school,department:r.department,pence:r.pence,outcome};
  if (!r.history.some(h => h.revision === r.revision && (h.outcome === 'Approved' || (h.day === day && h.outcome === outcome)))) r.history.push(event);
  return outcome;
}

export const bankFeed = [
  {id:'BANK-08', reference:'CLUB-06', pence:2400},
  {id:'BANK-09', reference:'TR-41/B', pence:2400}
];
export function requestAdvice(s) {
  if (s.statement?.pence !== 450000 || s.advice) return false;
  s.advice = true;
  s.trail.push('School office · Requested and received provider advice PA-41 for the split payout.');
  return true;
}
export function matchSecondLine(s,id) {
  if (!s.advice || s.secondLine) return false;
  const line = bankFeed.find(item => item.id === id);
  if (line?.reference !== 'TR-41/B' || line.pence !== 2400) return false;
  s.secondLine = {...line};
  s.trail.push('Treasury · Matched BANK-09 to the second instalment on PA-41.');
  return true;
}
export function closeTrip(s) {
  if (s.closed || balance(s,'Provider clearing') !== 0) return false;
  s.closed = true;
  s.trail.push('Finance manager · Reviewed the bank journals and signed off TR-41.');
  return true;
}

export const budget = 1000000;
const trustLead = 'Robin Vale';
function validDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const time = Date.parse(day + 'T12:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10) === day;
}
export function currentApproval(r) {
  return r.history.find(h => h.revision === r.revision && h.outcome === 'Approved');
}
export function referral(r) {
  return r.history.findLast(h => h.revision === r.revision && h.actor === policy.delegate && h.outcome !== 'Approved');
}
export function trustReview(r, day, action) {
  const referralEvent = referral(r);
  if (!referralEvent || r.order || currentApproval(r) || !validDay(day) || day < referralEvent.day) return false;
  if (r.history.some(h => h.revision === r.revision && h.actor === trustLead)) return false;
  if (!['approve','return'].includes(action)) return false;
  if (action === 'approve' && (r.requester === trustLead || !['Eastmere','Northfield'].includes(r.school) ||
      r.department !== 'Science' || !Number.isSafeInteger(r.pence) || r.pence <= 0 || r.pence > 500000)) return false;
  r.history.push({...referralEvent,day,actor:trustLead,principal:'Trust finance',policy:'TRUST-SCI-5',
    outcome:action === 'approve' ? 'Approved' : 'Returned for a revised quotation'});
  return true;
}
export function issueOrder(r) {
  const approval = currentApproval(r);
  if (r.order || !approval || approval.actor === r.requester || approval.pence !== r.pence || r.pence > budget) return false;
  r.order = {id:'PO-SC-18',revision:r.revision,pence:r.pence,approvedBy:approval.actor,school:r.school};
  return true;
}
