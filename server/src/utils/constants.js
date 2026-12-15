const STATUSES = ['Wishlist', 'Applied', 'Online Assessment', 'Interview', 'Offer', 'Rejected'];

// Statuses where a deadline still matters (used for "upcoming" / "overdue").
const ACTIVE_STATUSES = ['Wishlist', 'Applied', 'Online Assessment', 'Interview'];

module.exports = { STATUSES, ACTIVE_STATUSES };
