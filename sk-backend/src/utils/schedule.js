const { HttpError } = require('./http');

function checkDate(value) {
  if (!value) return;
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, 'Enter a valid calendar date.');
  }
}

function validateTerm({ start_date, end_date }) {
  checkDate(start_date);
  checkDate(end_date);
  if (start_date && end_date && end_date < start_date) throw new HttpError(400, 'Term end must be on or after its start.');
}

function eventSchedule(b) {
  checkDate(b.event_date);
  const time = (value) => {
    if (!value) return null;
    if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value)) throw new HttpError(400, 'Enter a valid event time.');
    return value.length === 5 ? value + ':00' : value;
  };
  const start = time(b.start_time), end = time(b.end_time);
  if (start && end && end <= start) throw new HttpError(400, 'End time must be after the start time.');
  const budget = Number(b.budget_allocated || 0);
  if (!Number.isFinite(budget) || budget < 0) throw new HttpError(400, 'Enter a non-negative event budget.');
  return { start, end, budget };
}

module.exports = { validateTerm, eventSchedule };
