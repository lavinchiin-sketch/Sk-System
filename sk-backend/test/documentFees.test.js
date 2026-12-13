const { test } = require('node:test');
const assert = require('node:assert/strict');
const { INDIGENCY, validateRequest, validatePolicy, filingStatus, reviewStatus } = require('../src/utils/documentFees');
const { pickupMessage } = require('../src/utils/pickup');

const indigency = { request_id:42, document_type:INDIGENCY, fee_status:'free' };
const other = { document_type:'Other' };

test('filing does not accept fees, receipts or a self-declared exemption', () => {
  for (const key of ['fee_status','payment','amount','confirm_free','barangay_received']) {
    assert.throws(() => validateRequest({document_type:INDIGENCY,[key]:true}), {status:400});
  }
  assert.throws(() => validateRequest({...other,purpose:'   '}), {status:400});
  assert.throws(() => validateRequest({...other,purpose:'x'.repeat(256)}), {status:400});
  assert.equal(validateRequest({...other,purpose:'  Youth referral for enrollment  '}), 'Youth referral for enrollment');
});

test('indigency is always free and Other is reviewed per request', () => {
  assert.throws(() => validatePolicy({...indigency,is_free:false,revision:0,request_id:undefined}), {status:400});
  assert.throws(() => validatePolicy({document_type:INDIGENCY,is_free:false,revision:0}), {status:403});
  assert.throws(() => validatePolicy({...other,is_free:true,revision:0}), {status:400});
  assert.equal(reviewStatus({document_type:INDIGENCY},{status:'processing'}), 'free');
});

test('stale filing terms cannot silently change a fee shown to the member', () => {
  const policy = {is_free:false,revision:4};
  assert.throws(() => filingStatus(policy,3), {status:409});
  assert.equal(filingStatus(policy,4), 'unconfirmed');
  assert.equal(filingStatus({...policy,is_free:true},4), 'free');
});

test('a confirmed exemption survives rescheduling and cannot be revoked or priced', () => {
  assert.equal(reviewStatus(other,{status:'processing',confirm_free:true}), 'free');
  const exempt = {...other,fee_status:'free'};
  assert.equal(reviewStatus(exempt,{status:'ready'}), 'free');
  for (const change of [{confirm_free:false},{fee_status:'unconfirmed'},{amount:100}]) {
    assert.throws(() => reviewStatus(exempt,{status:'ready',...change}), {status:400});
  }
});

test('barangay receipt is mandatory before ready or legacy handover and cannot be re-recorded', () => {
  for (const status of ['ready','released']) {
    for (const value of [undefined, false, 'true', 1]) {
      assert.throws(() => reviewStatus(indigency,{status,barangay_received:value}), {status:400});
    }
    assert.equal(reviewStatus(indigency,{status,barangay_received:true}), 'free');
  }
  assert.throws(() => reviewStatus(indigency,{status:'processing',barangay_received:true}), {status:400});
  const received = {...indigency,barangay_received_at:'2026-12-13 10:00'};
  assert.equal(reviewStatus(received,{status:'released'}), 'free');
  assert.throws(() => reviewStatus(received,{status:'released',barangay_received:true}), {status:400});
});

test('long remarks preserve the free notice, issuer and pickup details within the notification limit', () => {
  const plan = { at:'2026-12-15T14:00', place:'Hall ' + 'x'.repeat(155), remarks:'y'.repeat(500) };
  const notice = pickupMessage(indigency, 'ready', plan);
  assert.ok(notice.message.length <= 500);
  assert.match(notice.message, /barangay-issued.*₱0.00.*PHT.*Hall.*full office note/);
  assert.equal(notice.link, '/documents?request=42');
});
