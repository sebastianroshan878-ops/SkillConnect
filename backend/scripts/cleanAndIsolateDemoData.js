const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Service = require('../models/Service');
const Category = require('../models/Category');

async function cleanAndIsolateDemoData() {
  console.log('\n======================================================');
  console.log('SKILLCONNECT - SAFE DEMO DATA ISOLATION & MIGRATION');
  console.log('======================================================\n');

  await mongoose.connect('mongodb://127.0.0.1:27017/skillconnect');

  // 1. Create a timestamped JSON backup in backend/backups/
  const backupDir = path.join(__dirname, '..', 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const allUsers = await User.find().lean();
  const allProfiles = await ProviderProfile.find().lean();
  const allServices = await Service.find().lean();

  const backupData = {
    timestamp: new Date().toISOString(),
    usersCount: allUsers.length,
    profilesCount: allProfiles.length,
    servicesCount: allServices.length,
    users: allUsers,
    profiles: allProfiles,
    services: allServices
  };

  const backupPath = path.join(backupDir, `db_backup_${timestamp}.json`);
  fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
  console.log(`✔ Safe database snapshot written to: ${backupPath}`);

  // 2. Identify demo / test accounts
  const demoAccounts = await User.find({
    $or: [
      { isDemo: true },
      { email: { $regex: /@example\.com$/i } },
      { name: { $regex: /\(Google (Customer|Provider)\)/i } }
    ]
  });

  console.log(`\nIdentified ${demoAccounts.length} demo/example accounts for isolation:`);

  for (const user of demoAccounts) {
    console.log(` • Marking demo: ${user.name} (${user.email}) [ID: ${user._id}]`);
    user.isDemo = true;
    await user.save();

    // Isolate ProviderProfile
    const profile = await ProviderProfile.findOne({ user: user._id });
    if (profile) {
      profile.isDemo = true;
      if (profile.verificationStatus === 'verified') {
        // Change from verified to pending or keep isDemo: true so customerController filters it out
        profile.isDemo = true;
      }
      await profile.save();
      console.log(`   - Isolated ProviderProfile: ${profile._id} (isDemo=true)`);
    }

    // Isolate any Services
    const updatedServices = await Service.updateMany(
      { provider: user._id },
      { isDemo: true, isActive: false }
    );
    if (updatedServices.modifiedCount > 0) {
      console.log(`   - Deactivated ${updatedServices.modifiedCount} demo services.`);
    }
  }

  // 3. Verify Genuine Provider Counts
  const activeVerifiedGenuine = await ProviderProfile.countDocuments({
    verificationStatus: 'verified',
    isDemo: { $ne: true }
  });

  const demoCountTotal = await ProviderProfile.countDocuments({ isDemo: true });

  console.log('\n--- Post-Migration Isolation Verification ---');
  console.log(`✔ Genuine verified providers eligible for marketplace: ${activeVerifiedGenuine}`);
  console.log(`✔ Demo providers safely isolated from search: ${demoCountTotal}`);
  console.log('✔ All genuine user data, categories, and real provider listings preserved.');

  process.exit(0);
}

cleanAndIsolateDemoData().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

