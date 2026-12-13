const { HttpError } = require('./http');

const external = ['lydc', 'lgoo', 'budget_review', 'kk', 'posting', 'sk', 'barangay_offline'];
function clean(input, limit) {
  const value = input == null ? '' : input;
  if (typeof value !== 'string' || value.trim().length > limit) throw new HttpError(400, 'Check the length of your note or reference.');
  return value.trim() || null;
}
function delivery(body, now = Date.now()) {
  if (!Number.isSafeInteger(body.record_id) || body.record_id < 1 || body.authorized !== true) {
    throw new HttpError(400, 'Select a record and confirm that this copy is authorized for distribution.');
  }
  const note = clean(body.note, 500);
  if (body.destination === 'barangay') {
    if (!Number.isSafeInteger(body.recipient_id) || body.recipient_id < 1) throw new HttpError(400, 'Choose a barangay recipient.');
    return { status:'sent', recipient:body.recipient_id, note, date:null, reference:null };
  }
  if (!external.includes(body.destination) || body.recipient_id != null) throw new HttpError(400, 'Select a valid action.');
  const date = body.activity_date;
  const today = new Date(now + 8*3600000).toISOString().slice(0,10);
  const reference = clean(body.reference_text, 180);
  if (!reference || !/^\d{4}-\d\d-\d\d$/.test(date) || date > today || date < '1900-01-01' ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) {
    throw new HttpError(400, 'Enter the actual date in Philippine time and a reference or posting location.');
  }
  return { status:'logged', recipient:null, note, date, reference };
}
function response(body) {
  const reply = clean(body.reply, 500);
  if (!['received','returned'].includes(body.status) || (body.status === 'returned' && !reply)) {
    throw new HttpError(400, 'Acknowledge receipt or explain what needs to be corrected.');
  }
  return reply;
}
module.exports = { delivery, response };
