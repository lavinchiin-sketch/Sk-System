const { HttpError, blankToNull } = require('./http');

const INDIGENCY = 'Certificate of Indigency';
const NAMED_TYPES = [INDIGENCY, 'Certificate of Residency', 'Good Moral Certificate', 'SK Clearance', 'Barangay ID Endorsement'];
const DOC_TYPES = [...NAMED_TYPES, 'Other'];

function onlyFields(body, allowed) {
  if (Object.keys(body).some(key => !allowed.includes(key))) {
    throw new HttpError(400, 'Unexpected document fields. Payments are not accepted here.');
  }
}

function validateRequest(body) {
  onlyFields(body, ['document_type', 'purpose', 'policy_revision']);
  if (!DOC_TYPES.includes(body.document_type)) throw new HttpError(400, 'Invalid document type.');
  if (body.purpose != null && typeof body.purpose !== 'string') throw new HttpError(400, 'Enter a valid purpose.');
  const purpose = blankToNull(body.purpose);
  if (purpose?.length > 255) throw new HttpError(400, 'Limit the purpose to 255 characters.');
  if (body.document_type === 'Other' && !purpose) throw new HttpError(400, 'Specify the document and purpose.');
  return purpose;
}

function validatePolicy(body) {
  onlyFields(body, ['document_type', 'is_free', 'revision']);
  if (body.document_type === INDIGENCY) throw new HttpError(403, 'Certificate of Indigency is always free.');
  if (!NAMED_TYPES.includes(body.document_type) || typeof body.is_free !== 'boolean' ||
      !Number.isSafeInteger(body.revision) || body.revision < 0) {
    throw new HttpError(400, 'Select a listed document and a valid fee policy.');
  }
}

function filingStatus(policy, revision) {
  if (!policy || (revision !== undefined && policy.revision !== revision)) {
    throw new HttpError(409, 'The document policy changed. Review the fee and submit again.');
  }
  return policy.is_free ? 'free' : 'unconfirmed';
}

function reviewStatus(row, body) {
  onlyFields(body, ['status','previous','remarks','pickup_at','pickup_location','confirm_free','barangay_received']);
  if (body.confirm_free !== undefined &&
      (body.confirm_free !== true || !['processing', 'ready', 'released'].includes(body.status))) {
    throw new HttpError(400, 'Only a no-fee confirmation is allowed.');
  }
  const needsReceipt = row.document_type === INDIGENCY && !row.barangay_received_at &&
    ['ready', 'released'].includes(body.status);
  if (needsReceipt && body.barangay_received !== true) {
    throw new HttpError(400, 'Confirm that SK received the certificate issued by the barangay.');
  }
  if (!needsReceipt && body.barangay_received !== undefined) {
    throw new HttpError(400, 'A barangay receipt cannot be recorded at this step.');
  }
  return row.document_type === INDIGENCY || row.fee_status === 'free' || body.confirm_free ? 'free' : 'unconfirmed';
}

module.exports = { INDIGENCY, DOC_TYPES, validateRequest, validatePolicy, filingStatus, reviewStatus };
