export const STATUSES = ['Wishlist', 'Applied', 'Online Assessment', 'Interview', 'Offer', 'Rejected'];

// { details: [{field, message}] } from the API -> { field: message }
export function fieldErrors(err) {
  const out = {};
  (err.details || []).forEach((d) => {
    if (d.field && !out[d.field]) out[d.field] = d.message;
  });
  return out;
}

// ISO string -> "YYYY-MM-DD" for <input type="date">
export const toDateInput = (iso) => (iso ? iso.slice(0, 10) : '');

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    : '—';

export function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Whole calendar days from the browser's local today to the UTC date-only deadline.
export function daysUntil(iso) {
  if (!iso) return null;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(iso);
  const target = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((target - today) / 86400000);
}

export const ACTIVE = ['Wishlist', 'Applied', 'Online Assessment', 'Interview'];
