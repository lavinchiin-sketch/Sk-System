const { test } = require('node:test');
const assert = require('node:assert/strict');
const { delivery, response } = require('../src/utils/delivery');

const file = { record_id:1, authorized:true };
const copy = { ...file, destination:'barangay', recipient_id:5, note:'  Council minutes  ' };
const external = { ...file, destination:'posting', activity_date:'2026-12-13', reference_text:'Barangay bulletin board' };
const now = Date.parse('2026-12-12T16:01:00Z');

test('sending a file requires authorization and an individual recipient', () => {
  assert.deepEqual(delivery(copy), { status:'sent', recipient:5, note:'Council minutes', date:null, reference:null });
  for (const change of [{authorized:false},{authorized:'true'},{recipient_id:0},{recipient_id:null},{record_id:-1},{note:'x'.repeat(501)}]) {
    assert.throws(() => delivery({...copy,...change}), {status:400});
  }
});

test('outside filing records evidence without sending to an account', () => {
  const log = delivery(external, now);
  assert.equal(log.status, 'logged');
  assert.equal(log.recipient,null);
  for (const change of [{destination:'unknown'},{reference_text:'  '},{recipient_id:1},{activity_date:'2026-02-29'},{activity_date:'2026-12-14'}]) {
    assert.throws(() => delivery({...external,...change}, now), {status:400});
  }
});

test('receipt never implies approval and correction requests require a reason', () => {
  assert.equal(response({status:'received'}),null);
  assert.equal(response({status:'returned',reply:'  Missing page 2  '}),'Missing page 2');
  for (const status of ['approved','rejected','returned','sent']) {
    assert.throws(() => response({status,reply:'  '}), {status:400});
  }
});
