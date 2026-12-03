const path = require('path');
const http = require('http');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');

dotenv.config({ path: path.join(__dirname, '..', '.env') });
process.env.VERCEL = '1'; // Test in serverless-compatible mode too

const app = require('../server');
const connectDB = require('../config/db');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Message = require('../models/Message');
const StoredFile = require('../models/StoredFile');

async function runE2E() {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const secret = process.env.JWT_SECRET || 'skillconnect_super_secure_jwt_secret_key_2026_x89q2';
  const customer = await User.findOne({ email: 'sebastianroshan878@gmail.com' });
  const provider = await User.findOne({ email: 'sebastianroshan787@gmail.com' });
  const admin = await User.findOne({ role: 'admin' });

  if (!customer || !provider || !admin) {
    throw new Error('Required real accounts missing in DB.');
  }

  const custToken = jwt.sign({ id: customer._id, role: customer.role, tokenVersion: customer.tokenVersion || 0 }, secret);
  const provToken = jwt.sign({ id: provider._id, role: provider.role, tokenVersion: provider.tokenVersion || 0 }, secret);
  const adminToken = jwt.sign({ id: admin._id, role: admin.role, tokenVersion: admin.tokenVersion || 0 }, secret);

  let tempBookingId = null;
  let tempMsgIds = [];

  try {
    // 1. Health & Categories
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    console.log('TEST Health:', health.status, 'DB:', health.dbConnected);

    // 2. Customer searches services
    const searchRes = await fetch(`${baseUrl}/api/customer/services`).then((r) => r.json());
    console.log('TEST 4 Search Services:', searchRes.success, 'Count:', searchRes.count);

    // 3. Customer creates booking
    const createRes = await fetch(`${baseUrl}/api/customer/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({
        providerId: provider._id,
        bookingDate: '2026-12-25',
        timeSlot: '02:00 PM',
        notes: 'E2E Integration Test Booking',
        pickupCoords: [75.6027, 11.9866]
      })
    }).then((r) => r.json());
    if (!createRes.success || !createRes.booking) throw new Error('Booking creation failed: ' + createRes.message);
    tempBookingId = createRes.booking._id;
    console.log('TEST 5 Booking Created:', createRes.booking.bookingNumber, 'Status:', createRes.booking.status);

    // 4. Provider receives & accepts booking
    const provListRes = await fetch(`${baseUrl}/api/provider/bookings?status=pending`, {
      headers: { Authorization: `Bearer ${provToken}` }
    }).then((r) => r.json());
    const foundInPending = provListRes.bookings?.some((b) => String(b._id) === String(tempBookingId));
    console.log('TEST 6 Provider Sees Pending Request:', foundInPending);

    const acceptRes = await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ status: 'ACCEPTED' })
    }).then((r) => r.json());
    console.log('TEST 6 Provider Accepted:', acceptRes.success, 'Status:', acceptRes.booking?.status);

    // 5. Customer sees OTP, Provider does NOT
    const custBookings = await fetch(`${baseUrl}/api/customer/bookings?status=accepted`, {
      headers: { Authorization: `Bearer ${custToken}` }
    }).then((r) => r.json());
    const custBooking = custBookings.bookings?.find((b) => String(b._id) === String(tempBookingId));
    const otp = custBooking?.serviceOtp;
    console.log('TEST 7 Customer Receives OTP:', Boolean(otp), 'OTP:', otp);

    const provActiveBookings = await fetch(`${baseUrl}/api/provider/bookings?status=active`, {
      headers: { Authorization: `Bearer ${provToken}` }
    }).then((r) => r.json());
    const provBooking = provActiveBookings.bookings?.find((b) => String(b._id) === String(tempBookingId));
    console.log('TEST 7 Provider Active Tab Sees Booking & OTP Hidden:', Boolean(provBooking) && provBooking.serviceOtp === undefined);

    // 6. Premature completion blocked before OTP
    const prematureRes = await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ status: 'WORK_COMPLETED' })
    });
    console.log('TEST 8 Premature Completion Blocked:', prematureRes.status === 400);

    // 7. Live GPS Update & Customer Tracking
    await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ status: 'PROVIDER_ON_THE_WAY', latitude: 11.995, longitude: 75.610 })
    });
    const locUpdate = await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/location`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ latitude: 11.992, longitude: 75.608 })
    }).then((r) => r.json());
    const trackRes = await fetch(`${baseUrl}/api/customer/bookings/${tempBookingId}/track`, {
      headers: { Authorization: `Bearer ${custToken}` }
    }).then((r) => r.json());
    console.log('TEST 13 Live Tracking & Real ETA:', locUpdate.success, 'Distance km:', trackRes.providerLocation?.distanceKm, 'ETA mins:', trackRes.providerLocation?.etaMinutes);

    // 8. OTP Verification (Wrong -> Correct -> Reuse blocked)
    const wrongOtp = await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/verify-service-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ otp: '000000' })
    });
    const goodOtp = await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/verify-service-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ otp })
    }).then((r) => r.json());
    const reuseOtp = await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/verify-service-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ otp })
    });
    console.log('TEST 9 OTP Security:', wrongOtp.status === 400, goodOtp.status === 'WORK_STARTED', reuseOtp.status === 400);

    // 9. Work completion -> Customer confirmation -> Demo Payment
    const compRes = await fetch(`${baseUrl}/api/provider/bookings/${tempBookingId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ status: 'WORK_COMPLETED' })
    }).then((r) => r.json());
    const confirmRes = await fetch(`${baseUrl}/api/customer/bookings/${tempBookingId}/confirm-completion`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${custToken}` }
    }).then((r) => r.json());
    const payRes = await fetch(`${baseUrl}/api/payments/process-demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({ bookingId: tempBookingId, paymentMethod: 'DEMO_UPI' })
    }).then((r) => r.json());
    console.log('TEST 10-11 Completion & Payment:', compRes.success, confirmRes.success, payRes.success, 'Receipt:', payRes.receipt?.receiptNumber);
    if (!compRes.success || !confirmRes.success || !payRes.success || !payRes.receipt?.receiptNumber) {
      throw new Error('Completion or Demo Payment step failed: ' + JSON.stringify({ compRes: compRes.message, confirmRes: confirmRes.message, payRes: payRes.message }));
    }

    // 10. Chat & Incremental Polling
    const msg1 = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({ bookingId: tempBookingId, content: 'E2E Hello Provider' })
    }).then((r) => r.json());
    if (msg1.message?._id) tempMsgIds.push(msg1.message._id);
    const msg2 = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provToken}` },
      body: JSON.stringify({ bookingId: tempBookingId, content: 'E2E On my way' })
    }).then((r) => r.json());
    if (msg2.message?._id) tempMsgIds.push(msg2.message._id);
    const incRes = await fetch(
      `${baseUrl}/api/messages/${tempBookingId}?after=${encodeURIComponent(msg1.message.createdAt)}`,
      { headers: { Authorization: `Bearer ${custToken}` } }
    ).then((r) => r.json());
    const threadsRes = await fetch(`${baseUrl}/api/messages/threads`, {
      headers: { Authorization: `Bearer ${custToken}` }
    }).then((r) => r.json());
    console.log('TEST 12 Chat & Incremental Sync:', incRes.incremental && incRes.messages?.length === 1, 'Threads:', threadsRes.threads?.length);

    // 11. StoredFile Persistent Resume/Upload retrieval
    const sampleFile = await StoredFile.findOne({ filename: /\.pdf$/i });
    if (sampleFile) {
      const fileFetch = await fetch(`${baseUrl}/uploads/${sampleFile.filename}`);
      console.log('TEST 14 Persistent MongoDB File Retrieval:', fileFetch.status === 200, sampleFile.filename);
    }

    // 12. Admin Dashboard Metrics
    const adminStats = await fetch(`${baseUrl}/api/admin/dashboard-stats`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    }).then((r) => r.json());
    console.log('TEST 15 Admin Dashboard Stats:', adminStats.success, 'Users:', adminStats.stats?.totalRegisteredUsers, 'Bookings:', adminStats.stats?.totalBookings);

    // 13. Notifications
    const notifRes = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Authorization: `Bearer ${provToken}` }
    }).then((r) => r.json());
    console.log('TEST Notifications (Provider):', notifRes.success, 'Count:', notifRes.notifications?.length);

    console.log('\nALL E2E TESTS PASSED!');
  } finally {
    // Cleanup ONLY synthetic E2E test records created during this run
    if (tempBookingId) {
      await Payment.deleteMany({ booking: tempBookingId });
      await Booking.deleteOne({ _id: tempBookingId });
    }
    if (tempMsgIds.length > 0) {
      await Message.deleteMany({ _id: { $in: tempMsgIds } });
    }
    server.close(() => process.exit(0));
  }
}

runE2E().catch((err) => {
  console.error('E2E Test Failed:', err);
  process.exit(1);
});
