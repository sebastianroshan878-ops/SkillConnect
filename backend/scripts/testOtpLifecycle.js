const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

async function run() {
  await mongoose.connect('mongodb://127.0.0.1:27017/skillconnect');
  const User = mongoose.model('User', new mongoose.Schema({ email: String, role: String, tokenVersion: Number }));
  const Booking = mongoose.model('Booking', new mongoose.Schema({}, { strict: false }));

  const cust = await User.findOne({ email: 'sebastianroshan878@gmail.com' });
  const prov = await User.findOne({ email: 'sebastianroshan787@gmail.com' });

  if (!cust || !prov) {
    console.error('Customer or Provider not found in DB!');
    process.exit(1);
  }

  const secret = 'skillconnect_super_secure_jwt_secret_key_2026_x89q2';
  const custToken = jwt.sign({ id: cust._id, role: cust.role, tokenVersion: cust.tokenVersion || 0 }, secret, { expiresIn: '1d' });
  const provToken = jwt.sign({ id: prov._id, role: prov.role, tokenVersion: prov.tokenVersion || 0 }, secret, { expiresIn: '1d' });

  console.log('--- 1. Customer Retrieves Bookings ---');
  const custRes = await fetch('http://localhost:5000/api/customer/bookings', {
    headers: { Authorization: 'Bearer ' + custToken }
  });
  const custData = await custRes.json();
  const activeBooking = custData.bookings?.find(b => b.status === 'ACCEPTED');
  console.log('Active Booking Number:', activeBooking?.bookingNumber);
  console.log('Customer Arrival OTP:', activeBooking?.serviceOtp);

  console.log('--- 2. Provider Retrieves Bookings (Checking Security) ---');
  const provRes = await fetch('http://localhost:5000/api/provider/bookings', {
    headers: { Authorization: 'Bearer ' + provToken }
  });
  const provData = await provRes.json();
  const provActiveBooking = provData.bookings?.find(b => String(b._id) === String(activeBooking._id));
  console.log('Provider Can See Secret OTP in payload?:', provActiveBooking?.serviceOtp !== undefined);

  console.log('--- 3. Provider Enters WRONG OTP ---');
  const wrongRes = await fetch('http://localhost:5000/api/provider/bookings/' + activeBooking._id + '/verify-service-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + provToken },
    body: JSON.stringify({ otp: '000000' })
  });
  const wrongData = await wrongRes.json();
  console.log('Wrong OTP Status:', wrongRes.status, 'Message:', wrongData.message, 'Remaining:', wrongData.attemptsRemaining);

  console.log('--- 4. Provider Enters CORRECT OTP ---');
  const correctRes = await fetch('http://localhost:5000/api/provider/bookings/' + activeBooking._id + '/verify-service-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + provToken },
    body: JSON.stringify({ otp: activeBooking.serviceOtp })
  });
  const correctData = await correctRes.json();
  console.log('Correct OTP Status:', correctRes.status, 'Message:', correctData.message, 'New Status:', correctData.status);

  console.log('--- 5. Provider Attempts Code REUSE ---');
  const reuseRes = await fetch('http://localhost:5000/api/provider/bookings/' + activeBooking._id + '/verify-service-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + provToken },
    body: JSON.stringify({ otp: activeBooking.serviceOtp })
  });
  const reuseData = await reuseRes.json();
  console.log('Reuse Status:', reuseRes.status, 'Message:', reuseData.message);

  // Restore booking status back to ACCEPTED and reset isServiceOtpVerified for ongoing real-world demo
  await Booking.updateOne(
    { _id: activeBooking._id },
    {
      $set: {
        status: 'ACCEPTED',
        isServiceOtpVerified: false,
        serviceOtpVerifiedAt: null,
        'startOtp.attempts': 0,
        'startOtp.isVerified': false
      }
    }
  );
  console.log('--- 6. Restored Test Booking to ACCEPTED for Live User Testing ---');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
