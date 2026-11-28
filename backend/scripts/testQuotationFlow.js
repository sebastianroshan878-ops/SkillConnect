const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');
const Booking = require('../models/Booking');
const Message = require('../models/Message');

async function testQuotation() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillconnect');
  console.log('[Test] MongoDB connected');

  let customer = await User.findOne({ role: 'customer' });
  if (!customer) {
    customer = await User.create({
      name: 'Quote Test Customer',
      email: `quote_cust_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'customer'
    });
  }

  let provider = await User.findOne({ role: 'provider' });
  if (!provider) {
    provider = await User.create({
      name: 'Quote Test Provider',
      email: `quote_prov_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'provider',
      verification: { status: 'approved' }
    });
  }

  // Create test booking
  const booking = await Booking.create({
    bookingNumber: 'BK-TEST-' + Date.now().toString().slice(-4),
    customer: customer._id,
    provider: provider._id,
    serviceTitle: 'Electrical Wiring Inspection',
    serviceCategory: 'Electrical',
    bookingDate: new Date(),
    timeSlot: '10:00 AM',
    serviceAddress: { street: 'Main Rd', city: 'Ulikkal', district: 'Kannur', state: 'Kerala' },
    status: 'pending',
    totalAmount: 0
  });
  console.log('[Test] Created test booking:', booking.bookingNumber);

  // Provider sends quotation
  const msg = await Message.create({
    sender: provider._id,
    recipient: customer._id,
    booking: booking._id,
    content: 'Quotation for inspection and wiring repair',
    quotation: {
      visitCharge: 200,
      labourCost: 500,
      materialCost: 300,
      totalAmount: 1000,
      notes: 'Includes complete breaker box check',
      status: 'pending'
    }
  });
  console.log('[Test] Created quotation message with total ₹' + msg.quotation.totalAmount);

  // Customer accepts quotation
  msg.quotation.status = 'accepted';
  msg.quotation.respondedAt = new Date();
  await msg.save();

  // Update booking
  booking.totalAmount = msg.quotation.totalAmount;
  booking.notes = 'Agreed quotation of ₹1000';
  await booking.save();

  const verifyBooking = await Booking.findById(booking._id);
  const verifyMsg = await Message.findById(msg._id);

  if (verifyMsg.quotation.status === 'accepted' && verifyBooking.totalAmount === 1000) {
    console.log('[PASS] Quotation workflow successfully tested and verified: Status=accepted, TotalAmount=₹1000');
  } else {
    console.error('[FAIL] Quotation verification mismatch');
  }

  // Cleanup test records
  await Message.deleteOne({ _id: msg._id });
  await Booking.deleteOne({ _id: booking._id });
  console.log('[Test] Cleanup complete');

  await mongoose.disconnect();
}

testQuotation().catch((err) => {
  console.error('[Test Error]:', err);
  process.exit(1);
});
