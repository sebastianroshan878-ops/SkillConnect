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
    const adminPassword = process.env.ADMIN_PASSWORD || 'AdminSecure2026!';
    const adminName = process.env.ADMIN_NAME || 'Platform Administrator';

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: adminName,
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
      console.log(`[Seed] Initial Administrator created: ${adminEmail}`);

      await AdminActivityLog.create({
        admin: admin._id,
        adminEmail: admin.email,
        action: 'SYSTEM_INITIALIZED',
        details: 'Initial administrator account setup via backend seed script.',
        ipAddress: '127.0.0.1'
      });
    } else {
      console.log(`[Seed] Administrator account exists: ${adminEmail}`);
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
    } else {
      electricalCat = await Category.findOne({ name: 'Electrical Services' });
      plumbingCat = await Category.findOne({ name: 'Plumbing & Pipe Repair' });
      cleaningCat = await Category.findOne({ name: 'Deep Cleaning & Sanitization' });
    }

    // 3. Seed Sample Customer if none exists
    const customerCount = await User.countDocuments({ role: 'customer' });
    let customer;
    if (customerCount === 0) {
      customer = await User.create({
        name: 'Emily Davis',
        email: 'customer@skillconnect.com',
        password: 'CustomerPass123!',
        role: 'customer',
        phone: '+1 (555) 234-5678',
        status: 'active',
        address: {
          street: '42 Elm Street',
          city: 'Springfield',
          district: 'Oakridge',
          state: 'IL',
          postalCode: '62701'
        }
      });
      console.log('[Seed] Seeded sample customer: customer@skillconnect.com / CustomerPass123!');
    } else {
      customer = await User.findOne({ role: 'customer' });
    }

    // 4. Seed Sample Verified Provider
    let verifiedProviderUser = await User.findOne({ email: 'provider.verified@skillconnect.com' });
    if (!verifiedProviderUser) {
      verifiedProviderUser = await User.create({
        name: 'David Miller',
        email: 'provider.verified@skillconnect.com',
        password: 'ProviderPass123!',
        role: 'provider',
        phone: '+1 (555) 987-6543',
        status: 'active',
        address: {
          street: '78 Industrial Park',
          city: 'Springfield',
          district: 'Northside',
          state: 'IL',
          postalCode: '62702'
        }
      });

      const providerProfile = await ProviderProfile.create({
        user: verifiedProviderUser._id,
        category: electricalCat ? electricalCat._id : null,
        serviceCategoryName: 'Electrical Services',
        skills: ['Master Electrician', 'Circuit Breakers', 'Smart Home Wiring', 'Safety Inspections'],
        experienceYears: 8,
        bio: 'Licensed master electrician with over 8 years experience in residential and commercial electrical installation.',
        hourlyRate: 65,
        startingPrice: 50,
        serviceCharges: '$65 / hour base rate',
        verificationStatus: 'verified',
        verifiedAt: new Date(),
        verifiedBy: admin._id,
        isAvailable: true,
        ratings: { average: 4.9, count: 18 },
        serviceLocation: {
          address: '78 Industrial Park',
          city: 'Springfield',
          district: 'Northside',
          state: 'IL',
          postalCode: '62702'
        },
        portfolio: [
          {
            title: 'Modern LED Recessed Lighting',
            description: 'Installed 12 dimmable LED ceiling fixtures in a living room remodel.',
            imageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop'
          },
          {
            title: '200A Electrical Panel Upgrade',
            description: 'Complete breaker box panel replacement and surge protector install.',
            imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop'
          }
        ]
      });

      // Sample verified provider service
      if (electricalCat) {
        await Service.create({
          provider: verifiedProviderUser._id,
          category: electricalCat._id,
          title: 'Complete Electrical Diagnostic & Repair',
          description: 'Full inspection of circuit breaker box, switches, and troubleshooting power outages.',
          price: 65,
          priceUnit: 'hourly',
          durationHours: 2,
          city: 'Springfield',
          district: 'Northside',
          isActive: true
        });
      }

      console.log('[Seed] Seeded verified provider: provider.verified@skillconnect.com / ProviderPass123!');
    }

    // 5. Seed Sample Pending Provider (to test verification pending flow)
    let pendingProviderUser = await User.findOne({ email: 'provider.pending@skillconnect.com' });
    if (!pendingProviderUser) {
      pendingProviderUser = await User.create({
        name: 'Marcus Vance',
        email: 'provider.pending@skillconnect.com',
        password: 'ProviderPass123!',
        role: 'provider',
        phone: '+1 (555) 345-6789',
        status: 'active',
        address: {
          street: '15 Riverdale Lane',
          city: 'Springfield',
          district: 'Riverdale',
          state: 'IL',
          postalCode: '62704'
        }
      });

      await ProviderProfile.create({
        user: pendingProviderUser._id,
        category: plumbingCat ? plumbingCat._id : null,
        serviceCategoryName: 'Plumbing & Pipe Repair',
        skills: ['Pipe Fitting', 'Water Heater Repair', 'Drain Augering'],
        experienceYears: 4,
        bio: 'Professional plumber specializing in pipe maintenance and fast emergency leak interventions.',
        hourlyRate: 55,
        startingPrice: 45,
        serviceCharges: '$55 / hour',
        verificationStatus: 'pending',
        serviceLocation: {
          address: '15 Riverdale Lane',
          city: 'Springfield',
          district: 'Riverdale',
          state: 'IL',
          postalCode: '62704'
        }
      });

      await VerificationDocument.create({
        provider: pendingProviderUser._id,
        documentType: 'trade_license',
        documentName: 'Springfield_Trade_License_2026.pdf',
        documentUrl: '/uploads/sample_license.pdf',
        status: 'pending'
      });

      console.log('[Seed] Seeded pending provider: provider.pending@skillconnect.com / ProviderPass123!');
    }

    // 6. Seed Sample Bookings if none
    const bookingCount = await Booking.countDocuments();
    if (bookingCount === 0 && customer && verifiedProviderUser) {
      const b1 = await Booking.create({
        customer: customer._id,
        provider: verifiedProviderUser._id,
        serviceTitle: 'Complete Electrical Diagnostic & Repair',
        categoryName: 'Electrical Services',
        category: electricalCat ? electricalCat._id : null,
        bookingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        timeSlot: '02:00 PM',
        serviceAddress: customer.address,
        notes: 'Main floor sockets in kitchen have tripped and will not reset.',
        status: 'pending',
        totalAmount: 130
      });

      const b2 = await Booking.create({
        customer: customer._id,
        provider: verifiedProviderUser._id,
        serviceTitle: 'Living Room Light Fixture Assembly',
        categoryName: 'Electrical Services',
        category: electricalCat ? electricalCat._id : null,
        bookingDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        timeSlot: '11:00 AM',
        serviceAddress: customer.address,
        notes: 'Chandelier hanging and wall dimmer switch installation.',
        status: 'completed',
        totalAmount: 180,
        completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        paymentStatus: 'paid'
      });

      // Sample review
      await Review.create({
        booking: b2._id,
        customer: customer._id,
        provider: verifiedProviderUser._id,
        rating: 5,
        comment: 'Outstanding professionalism! David arrived on time, was extremely courteous, and completed the job cleanly.',
        moderationStatus: 'approved'
      });

      // Sample payment
      await Payment.create({
        booking: b2._id,
        customer: customer._id,
        provider: verifiedProviderUser._id,
        amount: 180,
        platformFee: 18,
        providerPayout: 162,
        status: 'successful',
        paymentMethod: 'card'
      });

      console.log('[Seed] Sample bookings, reviews, and payments seeded.');
    }

    console.log('[Seed] Database initialization and seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]:', error);
    process.exit(1);
  }
};

seedAdminAndDefaults();
