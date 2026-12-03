/**
 * Shared canonical booking status groups supporting both Uber-style
 * uppercase lifecycle states and legacy lowercase states.
 */
const PENDING_STATUSES = ['REQUESTED', 'pending'];

const PRE_OTP_STATUSES = ['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'accepted'];

const WORK_IN_PROGRESS_STATUSES = ['OTP_VERIFIED', 'WORK_STARTED', 'in_progress'];

const POST_WORK_PENDING_PAYMENT_STATUSES = ['WORK_COMPLETED', 'CUSTOMER_CONFIRMED', 'PAYMENT_PENDING'];

const ACTIVE_STATUSES = [
  'ACCEPTED',
  'PROVIDER_ON_THE_WAY',
  'ARRIVED',
  'OTP_VERIFIED',
  'WORK_STARTED',
  'WORK_COMPLETED',
  'CUSTOMER_CONFIRMED',
  'PAYMENT_PENDING',
  'accepted',
  'in_progress',
  'confirmed'
];

const COMPLETED_STATUSES = ['COMPLETED', 'PAYMENT_SUCCESSFUL', 'completed'];

const CANCELLED_STATUSES = ['CANCELLED', 'REJECTED', 'cancelled', 'rejected'];

function buildBookingStatusQuery(filterStatus) {
  if (!filterStatus || filterStatus === 'all') return null;
  const norm = String(filterStatus).toLowerCase();
  if (norm === 'pending' || norm === 'requested') return { $in: PENDING_STATUSES };
  if (norm === 'active' || norm === 'accepted' || norm === 'in_progress') return { $in: ACTIVE_STATUSES };
  if (norm === 'completed' || norm === 'paid') return { $in: COMPLETED_STATUSES };
  if (norm === 'cancelled' || norm === 'rejected') return { $in: CANCELLED_STATUSES };
  return filterStatus;
}

module.exports = {
  PENDING_STATUSES,
  PRE_OTP_STATUSES,
  WORK_IN_PROGRESS_STATUSES,
  POST_WORK_PENDING_PAYMENT_STATUSES,
  ACTIVE_STATUSES,
  COMPLETED_STATUSES,
  CANCELLED_STATUSES,
  buildBookingStatusQuery
};
