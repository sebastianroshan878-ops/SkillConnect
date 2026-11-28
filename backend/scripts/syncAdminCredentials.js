const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');

async function syncAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect');
    console.log('[DB] Connected successfully to MongoDB.');

    // Desired admin credentials from user specification:
    // Username: skillconnect
    // Email: admin@skillconnect.com
    // Initial Password: SkillConnect2026
    const targetEmail = 'admin@skillconnect.com';
    const targetUsername = 'skillconnect';
    const initialPassword = 'SkillConnect2026';

    let admin = await User.findOne({
      $or: [{ email: targetEmail }, { role: 'admin' }]
    }).select('+password');

    if (!admin) {
      console.log('[Admin] No admin found. Creating new admin user...');
      admin = new User({
        name: 'SkillConnect Administrator',
        username: targetUsername,
        email: targetEmail,
        password: initialPassword,
        role: 'admin',
        status: 'active',
        isEmailVerified: true,
        phone: '+91 9876543210',
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockUntil: null
      });
      await admin.save();
      console.log(`[Admin] Created admin account: ${targetUsername} (${targetEmail}) with initial password.`);
    } else {
      console.log(`[Admin] Found existing admin account: ${admin.email} (current username: ${admin.username})`);
      
      const isSkillConnectMatch = await bcrypt.compare(initialPassword, admin.password);
      const isAdminSecureMatch = await bcrypt.compare('AdminSecure2026!', admin.password);

      console.log(`[Admin] Password matches SkillConnect2026? ${isSkillConnectMatch}`);
      console.log(`[Admin] Password matches AdminSecure2026!? ${isAdminSecureMatch}`);

      // Ensure username is 'skillconnect'
      admin.username = targetUsername;
      admin.email = targetEmail;
      admin.role = 'admin';
      admin.status = 'active';

      // Set initial password to SkillConnect2026 as per user specification
      admin.password = initialPassword;
      admin.mustChangePassword = true;
      admin.failedLoginAttempts = 0;
      admin.lockUntil = null;
      await admin.save();
      console.log('[Admin] Admin password explicitly updated to SkillConnect2026.');
    }

    console.log('\n=============================================');
    console.log('ADMINISTRATOR LOGIN CREDENTIALS:');
    console.log('Portal URL : http://localhost:5173/admin/login');
    console.log('Username   : skillconnect');
    console.log('Email      : admin@skillconnect.com');
    console.log('Password   : SkillConnect2026');
    console.log('Role       : admin');
    console.log('=============================================\n');

    process.exit(0);
  } catch (err) {
    console.error('[Error]', err);
    process.exit(1);
  }
}

syncAdmin();
