const { INDIGENCY } = require('./documentFees');
const { HttpError } = require('./http');

const transitions = {
  pending: ['processing', 'rejected'],
  processing: ['processing', 'ready', 'rejected'],
  ready: ['ready', 'released'],
};

function planUpdate(row, body, now = Date.now()) {
  const { status } = body;
  if (!transitions[row.status]?.includes(status) || (body.previous && body.previous !== row.status)) {
    throw new HttpError(409, 'This request has changed or the action is unavailable. Refresh the list.');
  }
  const remarks = String(body.remarks ?? '').trim();
  if (remarks.length > 500) throw new HttpError(400, 'Limit the note to 500 characters.');
  if (status === 'rejected' && !remarks) throw new HttpError(400, 'Explain why the request was rejected.');
  if (status === 'released') return { at: row.pickup_at, place: row.pickup_location, remarks: remarks || row.remarks };
  if (status === 'rejected') return { at: null, place: null, remarks };
  const at = String(body.pickup_at || '');
  const place = String(body.pickup_location || '').trim();
  const time = Date.parse(at + '+08:00');
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at) || !Number.isFinite(time) ||
      new Date(time + 8 * 3600000).toISOString().slice(0,16) !== at || time < now - 60000) {
    throw new HttpError(400, 'Enter a current or future pickup time in Philippine time.');
  }
  if (!place || place.length > 160) throw new HttpError(400, 'Enter the pickup location (up to 160 characters).');
  return { at, place, remarks: body.remarks === undefined ? row.remarks : remarks };
}

function pickupMessage(row, status, { at, place, remarks }) {
  const barangay = row.document_type === INDIGENCY;
  const label = { processing: barangay ? 'SK coordinating with barangay' : 'Approved · Preparing', ready: 'Ready for pickup', released: 'Released', rejected: 'Rejected' }[status];
  const when = status === 'processing' || status === 'ready'
    ? new Date(at + '+08:00').toLocaleString('en-PH', { timeZone:'Asia/Manila', dateStyle:'medium', timeStyle:'short' }) : '';
  const schedule = when ? (status === 'ready' ? 'Collect from ' : 'Estimated pickup · ') + when + ' PHT at ' + place + '.' : '';
  const fee = row.fee_status === 'free' ? 'Libre · ₱0.00. No payment required.'
    : status === 'released' ? 'Fee not confirmed.' : 'Document fee unconfirmed. Check with the SK office.';
  const summary = [row.document_type, barangay && status === 'ready' && 'SK received the barangay-issued certificate.', status !== 'rejected' && fee, schedule,
    status === 'processing' && 'Wait for the ready notification before visiting.'].filter(Boolean).join(' · ');
  const message = remarks ? summary + ' · ' + remarks : summary;
  return {
    title: 'Request #' + row.request_id + ' · ' + label,
    message: message.length <= 500 ? message : summary + ' · Open the request for the full office note.',
    type: 'document', link: '/documents?request=' + row.request_id,
  };
}
module.exports = { planUpdate, pickupMessage };
