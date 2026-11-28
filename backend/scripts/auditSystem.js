const mongoose = require('mongoose');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const Document = require('../models/Document');
const VerificationRequest = require('../models/VerificationRequest');
const Message = require('../models/Message');
const AdminActivityLog = require('../models/AdminActivityLog');

async function auditDatabase() {
  console.log('\n======================================================');
  console.log('SKILLCONNECT - DATABASE INTEGRITY & DATA AUDIT');
  console.log('======================================================\n');

  await mongoose.connect('mongodb://127.0.0.1:27017/skillconnect');

  // 1. Collections Count
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log('--- MongoDB Collections ---');
  for (const c of collections) {
    const count = await mongoose.connection.db.collection(c.name).countDocuments();
    console.log(` • ${c.name.padEnd(25)} : ${count} documents`);
  }

  // 2. Demo Data Audit
  console.log('\n--- Demo Data Detection ---');
  const demoUsers = await User.countDocuments({ isDemo: true });
  const demoProfiles = await ProviderProfile.countDocuments({ isDemo: true });
  const demoServices = await Service.countDocuments({ isDemo: true });
  console.log(` • Users with isDemo=true: ${demoUsers}`);
  console.log(` • ProviderProfiles with isDemo=true: ${demoProfiles}`);
  console.log(` • Services with isDemo=true: ${demoServices}`);

  // Check for any hardcoded/sample patterns in user emails
  const sampleUsers = await User.find({
    $or: [
      { email: /sample|dummy|example\.com|fake/i },
      { name: /sample|dummy|fake/i }
    ]
  }).select('name email role isDemo');
  console.log(` • Users with sample/dummy in email/name: ${sampleUsers.length}`);
  sampleUsers.forEach((u) => console.log(`   - ${u.name} (${u.email}) [Role: ${u.role}, isDemo: ${u.isDemo}]`));

  // 3. Duplicate Records Audit
  console.log('\n--- Duplicate Records Audit ---');
  // Check Duplicate Categories by slug or name
  const allCategories = await Category.find();
  const categoryNames = new Map();
  const duplicateCategories = [];
  allCategories.forEach((cat) => {
    const key = cat.name.toLowerCase().trim();
    if (categoryNames.has(key)) {
      duplicateCategories.push({ name: cat.name, id1: categoryNames.get(key), id2: cat._id });
    } else {
      categoryNames.set(key, cat._id);
    }
  });
  console.log(` • Duplicate Categories detected: ${duplicateCategories.length}`);
  duplicateCategories.forEach((d) => console.log(`   - Duplicate category '${d.name}': ${d.id1} vs ${d.id2}`));

  // Check ProviderProfile user 1-to-1 integrity
  const allProfiles = await ProviderProfile.find();
  const userProfileMap = new Map();
  const duplicateProfiles = [];
  allProfiles.forEach((p) => {
    const uid = String(p.user);
    if (userProfileMap.has(uid)) {
      duplicateProfiles.push({ user: uid, id1: userProfileMap.get(uid), id2: p._id });
    } else {
      userProfileMap.set(uid, p._id);
    }
  });
  console.log(` • Duplicate ProviderProfiles for same user: ${duplicateProfiles.length}`);
  duplicateProfiles.forEach((d) => console.log(`   - Duplicate profile for user ${d.user}: ${d.id1} vs ${d.id2}`));

  // 4. Verification Status Distribution
  console.log('\n--- Service Provider Verification Statuses ---');
  const statusCounts = await ProviderProfile.aggregate([
    { $group: { _id: '$verificationStatus', count: { $sum: 1 } } }
  ]);
  statusCounts.forEach((s) => {
    console.log(` • Status '${s._id || 'undefined'}': ${s.count} providers`);
  });

  // 5. Customer Services Discovery Check
  console.log('\n--- Customer Marketplace Discovery Verification ---');
  const verifiedGenuineProviders = await ProviderProfile.countDocuments({
    verificationStatus: 'verified',
    isDemo: { $ne: true }
  });
  const unverifiedProviders = await ProviderProfile.countDocuments({
    verificationStatus: { $ne: 'verified' }
  });
  console.log(` • Verified genuine providers eligible for customer search: ${verifiedGenuineProviders}`);
  console.log(` • Unverified/pending providers blocked from customer search: ${unverifiedProviders}`);

  // 6. Security & Document Isolation Audit
  console.log('\n--- Security & Document Storage Check ---');
  const allDocs = await Document.find();
  const privateDocs = allDocs.filter((d) => d.isPrivate);
  console.log(` • Total Document records: ${allDocs.length}`);
  console.log(` • Private Documents (isolated from public web): ${privateDocs.length}`);
  const rawAadhaarProfiles = await ProviderProfile.find({
    'identityVerification.maskedIdNumber': { $regex: /^\d{12}$/ }
  });
  console.log(` • Raw unmasked 12-digit Aadhaar stored in DB: ${rawAadhaarProfiles.length} (Must be 0)`);

  // 7. Booking & Chat Integrity Check
  console.log('\n--- Booking & Private Chat Integrity ---');
  const totalBookings = await Booking.countDocuments();
  const pendingBookings = await Booking.countDocuments({ status: 'pending' });
  const acceptedBookings = await Booking.countDocuments({ status: 'accepted' });
  const completedBookings = await Booking.countDocuments({ status: 'completed' });
  const cancelledBookings = await Booking.countDocuments({ status: 'cancelled' });
  console.log(` • Total Bookings: ${totalBookings} (Pending: ${pendingBookings}, Accepted: ${acceptedBookings}, Completed: ${completedBookings}, Cancelled: ${cancelledBookings})`);
  const totalMessages = await Message.countDocuments();
  console.log(` • Total Chat Messages: ${totalMessages}`);

  // 8. Admin Accounts
  console.log('\n--- Admin Account Verification ---');
  const adminUsers = await User.find({ role: 'admin' }).select('name email username status');
  console.log(` • Registered Administrators: ${adminUsers.length}`);
  adminUsers.forEach((a) => console.log(`   - ${a.name} (${a.email}) [Username: ${a.username}, Status: ${a.status}]`));

  process.exit(0);
}

auditDatabase().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});

