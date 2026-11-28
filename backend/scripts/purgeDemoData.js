const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect';

async function purgeAllDemoData() {
  console.log('===============================================================');
  console.log('SKILLCONNECT - PURGE ALL DEMO & REPEATED TEST RECORDS');
  console.log('===============================================================\n');

  try {
    await mongoose.connect(MONGO_URI);
    console.log('[DB] Connected to MongoDB at:', MONGO_URI);

    // List of real emails to protect and preserve
    const keepEmails = [
      'admin@skillconnect.com',
      'sebastianroshan878@gmail.com',
      'sebastianroshan787@gmail.com'
    ];

    // Find all users who are NOT in the keep list
    const testUsers = await mongoose.connection.collection('users').find({
      email: { $nin: keepEmails }
    }).toArray();

    console.log(`Identified ${testUsers.length} test/demo users for removal.`);
    const testUserIds = testUsers.map((u) => u._id);

    if (testUserIds.length > 0) {
      // 1. Delete Services for test users or marked as demo
      const delServices = await mongoose.connection.collection('services').deleteMany({
        $or: [
          { provider: { $in: testUserIds } },
          { isDemo: true }
        ]
      });
      console.log(`✔ Removed ${delServices.deletedCount} demo/test service listings.`);

      // 2. Delete ProviderProfiles for test users or marked as demo
      const delProfiles = await mongoose.connection.collection('providerprofiles').deleteMany({
        $or: [
          { user: { $in: testUserIds } },
          { isDemo: true }
        ]
      });
      console.log(`✔ Removed ${delProfiles.deletedCount} demo/test provider profiles.`);

      // 3. Delete Bookings
      const delBookings = await mongoose.connection.collection('bookings').deleteMany({
        $or: [
          { customer: { $in: testUserIds } },
          { provider: { $in: testUserIds } },
          { isDemo: true }
        ]
      });
      console.log(`✔ Removed ${delBookings.deletedCount} demo/test bookings.`);

      // 4. Delete Reviews
      const delReviews = await mongoose.connection.collection('reviews').deleteMany({
        $or: [
          { customer: { $in: testUserIds } },
          { provider: { $in: testUserIds } },
          { isDemo: true }
        ]
      });
      console.log(`✔ Removed ${delReviews.deletedCount} demo/test reviews.`);

      // 5. Delete Verification Documents & Requests
      await mongoose.connection.collection('verificationdocuments').deleteMany({
        provider: { $in: testUserIds }
      });
      await mongoose.connection.collection('verificationrequests').deleteMany({
        provider: { $in: testUserIds }
      });
      await mongoose.connection.collection('documents').deleteMany({
        owner: { $in: testUserIds }
      });
      await mongoose.connection.collection('messages').deleteMany({
        $or: [{ sender: { $in: testUserIds } }, { receiver: { $in: testUserIds } }]
      });
      console.log(`✔ Cleaned up verification records, documents, and messages for test accounts.`);

      // 6. Delete the test user records
      const delUsers = await mongoose.connection.collection('users').deleteMany({
        _id: { $in: testUserIds }
      });
      console.log(`✔ Removed ${delUsers.deletedCount} test user accounts.`);
    }

    // Also remove any remaining orphaned services (services without an existing user)
    const allUsers = await mongoose.connection.collection('users').find({}).toArray();
    const validUserIds = allUsers.map((u) => u._id);
    const orphanedServices = await mongoose.connection.collection('services').deleteMany({
      provider: { $nin: validUserIds }
    });
    console.log(`✔ Removed ${orphanedServices.deletedCount} orphaned service records.`);

    // Check remaining database state
    console.log('\n--- VERIFICATION OF REAL DATABASE STATE ---');
    const remainingUsers = await mongoose.connection.collection('users').find({}).toArray();
    console.log(`Remaining Users (${remainingUsers.length}):`);
    remainingUsers.forEach((u) => console.log(`  - ${u.name} (${u.email}) [role: ${u.role}]`));

    const remainingProfiles = await mongoose.connection.collection('providerprofiles').find({}).toArray();
    console.log(`\nRemaining Provider Profiles (${remainingProfiles.length}):`);
    remainingProfiles.forEach((p) => console.log(`  - Profile ID: ${p._id}, Category: ${p.serviceCategoryName}, Status: ${p.verificationStatus}`));

    const remainingServices = await mongoose.connection.collection('services').find({}).toArray();
    console.log(`\nRemaining Real Services: ${remainingServices.length}`);

    console.log('\n===============================================================');
    console.log('DEMO DATA PURGE COMPLETED SUCCESSFULLY');
    console.log('===============================================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error during demo data purge:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

purgeAllDemoData();

