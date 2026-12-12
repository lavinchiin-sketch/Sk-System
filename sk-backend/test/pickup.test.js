const { test } = require('node:test');
const assert = require('node:assert/strict');
const { planUpdate, pickupMessage } = require('../src/utils/pickup');

const now = Date.parse('2026-01-01T00:30:00Z');
const row = { request_id: 5, document_type: 'SK Clearance', status: 'pending' };
const body = { status: 'processing', pickup_at: '2026-01-01T09:00', pickup_location: '  Window 4 ' };

test('approval gives an estimate and links to the request', () => {
  const plan = planUpdate(row, body, now);
  const notice = pickupMessage(row, body.status, plan);
  assert.equal(plan.place, 'Window 4');
  assert.equal(notice.link, '/documents?request=5');
  assert.match(notice.message, /Estimated pickup.*9:00.*PHT.*Window 4.*Wait/);
});

test('pickup must be a real Philippine date and include a location', () => {
  for (const change of [{pickup_at:'2026-01-01T08:00'}, {pickup_at:'2026-02-30T10:00'},
    {pickup_at:''}, {pickup_location:'  '}, {pickup_location:'a'.repeat(161)}]) {
    assert.throws(() => planUpdate(row, {...body,...change}, now), {status:400});
  }
});

test('ready and rescheduled notices give confirmed time and place', () => {
  for (const status of ['processing','ready']) {
    const plan = planUpdate({...row,status}, {...body,status:'ready'}, now);
    const notice = pickupMessage(row, 'ready', plan);
    assert.match(notice.message, /Collect from.*Window 4/);
    assert.doesNotMatch(notice.message, /Estimated/);
  }
});

test('release preserves the last confirmed pickup and instructions', () => {
  const record = {...row,...body,status:'ready',remarks:'Bring ID'};
  assert.deepEqual(planUpdate(record,{status:'released'},now),
    {at:record.pickup_at,place:record.pickup_location,remarks:'Bring ID'});
});

test('skip, reversal, stale approval and edits of closed cases fail', () => {
  for (const [before, after] of [['pending','ready'],['processing','released'],['ready','processing'],
    ['released','ready'],['rejected','processing']]) {
    assert.throws(() => planUpdate({...row,status:before},{...body,status:after},now),{status:409});
  }
  assert.throws(() => planUpdate({...row,status:'processing'},{...body,previous:'pending'},now),{status:409});
  assert.throws(() => planUpdate(row,{status:'rejected',remarks:' '},now),{status:400});
});
