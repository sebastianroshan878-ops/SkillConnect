const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Complaint = require('../models/Complaint');
const Payment = require('../models/Payment');
const VerificationDocument = require('../models/VerificationDocument');
const AdminActivityLog = require('../models/AdminActivityLog');

const seedAdminAndDefaults = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect');
    console.log('[Seed] Connected to MongoDB');

    // 1. Seed or Update Administrator Account
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@skillconnect.com').toLowerCase();
    const adminUsername = (process.env.ADMIN_USERNAME || 'skillconnect').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || process.env.ADMIN_INITIAL_PASSWORD || 'SkillConnect2026';
    const adminName = process.env.ADMIN_NAME || 'SkillConnect Administrator';

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: adminName,
        username: adminUsername,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        phone: '+1 (800) 555-0199',
        status: 'active',
        address: {
          street: '100 Security Boulevard',
          city: 'Metropolis',
          district: 'Central',
          state: 'State',
          postalCode: '10001'
        }
      });
      console.log(`[Seed] Initial Administrator created: ${adminEmail} (username: ${adminUsername})`);

      await AdminActivityLog.create({
        admin: admin._id,
        adminEmail: admin.email,
        action: 'SYSTEM_INITIALIZED',
        details: 'Initial administrator account setup via backend seed script.',
        ipAddress: '127.0.0.1'
      });
    } else {
      if (!admin.username) {
        admin.username = adminUsername;
        await admin.save({ validateBeforeSave: false });
        console.log(`[Seed] Administrator username updated to: ${adminUsername}`);
      }
      console.log(`[Seed] Administrator account exists: ${adminEmail} (username: ${admin.username})`);
    }

    // 2. Seed Default Categories if empty
    const categoryCount = await Category.countDocuments();
    let electricalCat, plumbingCat, cleaningCat, paintingCat;

    if (categoryCount === 0) {
      console.log('[Seed] Seeding service categories...');
      electricalCat = await Category.create({
        name: 'Electrical Services',
        description: 'Wiring, circuit installations, lighting fixture setup, and emergency electrical troubleshooting.',
        icon: 'Zap',
        sortOrder: 1,
        subcategories: [
          { name: 'Wiring & Rewiring' },
          { name: 'Appliance Installation' },
          { name: 'Lighting & Fan Setup' }
        ]
      });

      plumbingCat = await Category.create({
        name: 'Plumbing & Pipe Repair',
        description: 'Leak detection, pipe repairs, faucet fixtures, drain clearing, and water heater servicing.',
        icon: 'Droplet',
        sortOrder: 2,
        subcategories: [
          { name: 'Leak Repairs' },
          { name: 'Drain Cleaning' },
          { name: 'Pipe Fitting' }
        ]
      });

      cleaningCat = await Category.create({
        name: 'Deep Cleaning & Sanitization',
        description: 'Full home deep cleaning, kitchen sanitization, sofa shampooing, and post-construction cleaning.',
        icon: 'Sparkles',
        sortOrder: 3,
        subcategories: [
          { name: 'Full Home Deep Clean' },
          { name: 'Kitchen & Bathroom Sanitization' },
          { name: 'Sofa & Carpet Wash' }
        ]
      });

      paintingCat = await Category.create({
        name: 'Painting & Wall Styling',
        description: 'Interior and exterior house painting, wall texture art, and waterproofing coats.',
        icon: 'Paintbrush',
        sortOrder: 4,
        subcategories: [
          { name: 'Interior Painting' },
          { name: 'Exterior Waterproofing' },
          { name: 'Texture Designs' }
        ]
      });

      await Category.create({
        name: 'Carpentry & Woodwork',
        description: 'Custom furniture building, cabinet repairs, door latch fitting, and wood polishing.',
        icon: 'Hammer',
        sortOrder: 5,
        subcategories: [
          { name: 'Furniture Assembly' },
          { name: 'Door & Lock Repairs' }
        ]
      });

      console.log('[Seed] Categories seeded successfully.');
    }

    console.log('[Seed] Admin and categories initialized successfully. Zero demo data injected.');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]:', error);
    process.exit(1);
  }
};

seedAdminAndDefaults();

