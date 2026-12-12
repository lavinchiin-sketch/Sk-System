const { test } = require('node:test');
const assert = require('node:assert/strict');
const { eventSchedule, validateTerm } = require('../src/utils/schedule');

test('events allow unspecified times and preserve pesos and centavos', () => {
  assert.deepEqual(eventSchedule({ event_date:'2028-02-29', budget_allocated:'230.50' }),
    { start:null, end:null, budget:230.5 });
});

test('editing a time compares hours and minutes with existing SQL times', () => {
  assert.deepEqual(eventSchedule({ start_time:'09:05', end_time:'09:30:00' }),
    { start:'09:05:00', end:'09:30:00', budget:0 });
  for (const end_time of ['09:05:00', '08:50', '24:00', '09:61']) {
    assert.throws(() => eventSchedule({ start_time:'09:05', end_time }), { status:400 });
  }
});

test('invalid event dates and budgets fail validation', () => {
  for (const budget_allocated of [-1, 'abc', Infinity]) {
    assert.throws(() => eventSchedule({ budget_allocated }), { status:400 });
  }
  assert.throws(() => eventSchedule({ event_date:'2027-02-29' }), { status:400 });
});

test('term dates can be optional but cannot be invalid or reversed', () => {
  validateTerm({ start_date:'2026-01-01' });
  assert.throws(() => validateTerm({ start_date:'2026-02-30' }), { status:400 });
  assert.throws(() => validateTerm({ start_date:'2026-03-01', end_date:'2026-02-28' }), { status:400 });
});
